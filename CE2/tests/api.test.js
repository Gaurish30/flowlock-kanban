const assert = require('node:assert/strict');
const { randomUUID } = require('node:crypto');
const { once } = require('node:events');
const test = require('node:test');
const mongoose = require('mongoose');
const jwt = require('jsonwebtoken');
const { createApp } = require('../server');
const Project = require('../models/Project');
const Column = require('../models/Column');
const Task = require('../models/Task');

const origin = 'http://localhost:5173';

async function start(t) {
  const server = createApp([origin]).listen(0, '127.0.0.1');
  t.after(() => new Promise((resolve) => server.close(resolve)));
  await once(server, 'listening');

  return async (method, path, status, { token, body, headers } = {}) => {
    const response = await fetch(`http://127.0.0.1:${server.address().port}/api${path}`, {
      method,
      headers: {
        ...(token && { Authorization: `Bearer ${token}` }),
        ...(body !== undefined && { 'Content-Type': 'application/json' }),
        ...headers,
      },
      body: body === undefined ? undefined : JSON.stringify(body),
    });
    assert([status].flat().includes(response.status), `${method} ${path} returned ${response.status}; expected ${status}`);
    return { data: await response.json(), headers: response.headers, status: response.status };
  };
}

test('HTTP contract rejects unauthenticated requests and unapproved origins', async (t) => {
  const call = await start(t);
  const { headers } = await call('GET', '/projects', 401, { headers: { Origin: origin } });
  assert.equal(headers.get('access-control-allow-origin'), origin);
  await call('GET', '/tasks/project/invalid', 401);
  await call('GET', '/protected-test', 403, { token: 'invalid' });
  await call('GET', '/projects', 403, { headers: { Origin: 'https://unapproved.invalid' } });
  await call('POST', '/auth/register', 400, { body: {} });
  await call('POST', '/auth/login', 400, { body: [] });
  await call('GET', '/health', 404);
});

test('authenticated outsiders cannot update or delete a task', async (t) => {
  const previousSecret = process.env.JWT_SECRET;
  process.env.JWT_SECRET ||= randomUUID();
  t.after(() => { if (!previousSecret) delete process.env.JWT_SECRET; });
  const actor = new mongoose.Types.ObjectId().toString();
  const projectId = new mongoose.Types.ObjectId().toString();
  const taskId = new mongoose.Types.ObjectId().toString();
  const session = {};
  t.mock.method(mongoose.connection, 'transaction', (callback) => callback(session));
  t.mock.method(Task, 'findById', (id) => {
    assert.equal(id, taskId);
    return { session: async () => ({ projectId, __v: 0 }) };
  });
  const access = t.mock.method(Project, 'findOneAndUpdate', async (filter, _update, options) => {
    assert.deepEqual(filter, { _id: projectId, $or: [{ owner: actor }, { members: actor }] });
    assert.equal(options.session, session);
    return null;
  });
  const call = await start(t);
  const token = jwt.sign({ userId: actor }, process.env.JWT_SECRET, { expiresIn: '1m' });
  await call('PUT', `/tasks/${taskId}`, 404, { token, body: { title: 'Rejected' } });
  await call('DELETE', `/tasks/${taskId}`, 404, { token });
  assert.equal(access.mock.callCount(), 2);
});

test('live API contract and graph invariants in an isolated MongoDB database', {
  skip: process.env.FLOWLOCK_LIVE_TEST !== '1',
  timeout: 120_000,
}, async (t) => {
  if (!process.env.MONGODB_URI || !process.env.JWT_SECRET) {
    throw new Error('MONGODB_URI and JWT_SECRET are required for live tests.');
  }
  const suffix = randomUUID().replaceAll('-', '').slice(0, 16);
  try {
    await mongoose.connect(process.env.MONGODB_URI, {
      dbName: `flowlock_test_${suffix}`,
      serverSelectionTimeoutMS: 8000,
    });
  } catch (error) {
    const code = typeof error.code === 'number' || /^[A-Z_]+$/.test(error.code ?? '') ? error.code : null;
    throw new Error(`Isolated MongoDB connection failed (${code || error.name}).`);
  }
  t.after(() => mongoose.disconnect());
  const hello = await mongoose.connection.db.admin().command({ hello: 1 });
  assert(hello.setName || hello.msg === 'isdbgrid', 'Transactions require a replica set or Atlas');
  const call = await start(t);
  const password = randomUUID();
  async function account(name) {
    const credentials = { email: `${name}.${suffix}@example.invalid`, password };
    await call('POST', '/auth/register', 201, { body: { name, ...credentials } });
    await call('POST', '/auth/register', 409, { body: { name, ...credentials } });
    await call('POST', '/auth/login', 401, { body: { ...credentials, password: 'wrong' } });
    const { data } = await call('POST', '/auth/login', 200, { body: credentials });
    assert.equal(data.user.email, credentials.email);
    return data;
  }

  const owner = await account('owner');
  const other = await account('other');
  const auth = { token: owner.token };
  const outside = { token: other.token };
  const request = (method, path, status, body) => call(method, path, status, { ...auth, body });
  const { data: identity } = await request('GET', '/protected-test', 200);
  assert.equal(identity.userId, owner.user.id);
  const expired = jwt.sign({ userId: owner.user.id }, process.env.JWT_SECRET, { expiresIn: -1 });
  await call('GET', '/protected-test', 403, { token: expired });

  const { data: { project } } = await request('POST', '/projects', 201, { title: 'Evaluation fixture' });
  const id = project._id;
  assert.equal(project.owner._id, owner.user.id);
  const { data: mine } = await request('GET', '/projects', 200);
  assert(mine.some((item) => item._id === id));
  assert.deepEqual((await call('GET', '/projects', 200, outside)).data, []);
  const { data: columns } = await request('GET', `/columns/project/${id}`, 200);
  assert.deepEqual(columns.map((column) => column.title), ['To Do', 'In Progress', 'Under Review', 'Finished']);
  const [todo, progress, review, done] = columns.map((column) => column._id);
  const list = `/tasks/project/${id}`;
  await call('GET', list, 404, outside);
  await call('GET', `/columns/project/${id}`, 404, outside);
  await call('DELETE', `/projects/${id}`, 404, outside);

  const create = async (title) => (await request('POST', '/tasks', 201, { projectId: id, columnId: todo, title })).data.task;
  const a = await create('A');
  const b = await create('B');
  const c = await create('C');
  const d = await create('D');
  assert.equal(a.columnId._id, todo);
  assert.equal(a.createdBy._id, owner.user.id);
  assert.deepEqual(a.dependencies, []);
  const item = (task) => `/tasks/${task._id}`;
  const update = (task, body, status = 200) => request('PUT', item(task), status, body);
  await call('PUT', item(a), 404, { ...outside, body: { title: 'Forbidden' } });
  await call('DELETE', item(a), 404, outside);
  await Project.updateOne({ _id: id }, { $addToSet: { members: other.user.id } });
  await call('GET', list, 200, outside);
  await call('PUT', item(a), 200, { ...outside, body: { description: 'Member edit' } });
  await call('DELETE', `/projects/${id}`, 404, outside);
  await update(a, { title: 'Edited', description: 'Persisted' });
  await update(a, { title: 'Stale', version: a.__v }, 409);
  await update(a, { dependencies: [a._id] }, 400);
  await update(b, { dependencies: [a._id, a._id] }, 400);
  await update(b, { dependencies: [a._id, d._id] });
  await update(c, { dependencies: [b._id] });
  await update(a, { dependencies: [c._id] }, 400);
  await update(c, { columnId: progress }, 409);
  await update(a, { columnId: review });
  await update(b, { columnId: progress }, 409);
  await update(a, { columnId: done });
  await update(b, { columnId: progress }, 409);
  await update(b, { dependencies: [a._id], columnId: progress });
  await update(a, { columnId: todo }, 409);
  await update(b, { dependencies: [d._id] }, 409);
  await update(b, { columnId: review });
  await update(b, { columnId: done });
  await update(c, { columnId: progress });
  await update(c, { columnId: todo });
  await update(b, { columnId: review });
  await update(c, { columnId: progress }, 409);
  const { data: tasks } = await request('GET', list, 200);
  assert.equal(tasks.find((task) => task._id === a._id).description, 'Persisted');
  assert.equal(tasks.find((task) => task._id === c._id).dependencies[0]._id, b._id);

  const { data: { project: separate } } = await call('POST', '/projects', 201, { ...outside, body: { title: 'Other fixture' } });
  const { data: [separateTodo] } = await call('GET', `/columns/project/${separate._id}`, 200, outside);
  const { data: { task: separateTask } } = await call('POST', '/tasks', 201, {
    ...outside, body: { projectId: separate._id, columnId: separateTodo._id, title: 'Separate' },
  });
  await update(c, { dependencies: [separateTask._id] }, 400);
  await update(c, { columnId: separateTodo._id }, 400);

  const x = await create('X');
  const y = await create('Y');
  await Promise.all([
    update(x, { dependencies: [y._id] }, [200, 400]),
    update(y, { dependencies: [x._id] }, [200, 400]),
  ]).then((outcomes) => assert.deepEqual(outcomes.map(({ status }) => status).sort(), [200, 400]));
  const { data: afterRace } = await request('GET', list, 200);
  assert.equal(afterRace.filter((task) => [x._id, y._id].includes(task._id) && task.dependencies.length).length, 1);

  await request('DELETE', item(b), 200);
  assert.deepEqual((await request('GET', list, 200)).data.find((task) => task._id === c._id).dependencies, []);
  await request('DELETE', `/projects/${id}`, 200);
  assert.equal(await Column.countDocuments({ projectId: id }), 0);
  assert.equal(await Task.countDocuments({ projectId: id }), 0);
  await call('DELETE', `/projects/${separate._id}`, 200, outside);
});
