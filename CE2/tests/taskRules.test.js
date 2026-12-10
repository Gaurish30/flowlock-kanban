const assert = require('node:assert/strict');
const test = require('node:test');
const { validateTaskChange } = require('../utils/taskRules');

const columns = new Map([
  ['todo', 'To Do'], ['progress', 'In Progress'], ['review', 'Under Review'], ['done', 'Finished'],
]);
const task = (_id, columnId = 'todo', dependencies = []) => ({ _id, columnId, dependencies });

test('DFS rejects self links and indirect return paths', () => {
  const a = task('a');
  const b = task('b', 'todo', ['a']);
  const c = task('c', 'todo', ['b']);
  for (const dependencies of [['a'], ['c']]) {
    assert.throws(() => validateTaskChange([a, b, c], columns, { ...a, dependencies }, a), { status: 400 });
  }
});

test('only Finished satisfies each prerequisite, including transitive blockers', () => {
  const a = task('a', 'review');
  const b = task('b', 'done', ['a']);
  const c = task('c', 'todo', ['b']);
  const candidate = { ...c, columnId: 'progress' };
  assert.throws(() => validateTaskChange([a, b, c], columns, candidate, c), { status: 409 });
  assert.doesNotThrow(() => validateTaskChange([{ ...a, columnId: 'done' }, b, c], columns, candidate, c));
});

test('reopening and adding incomplete prerequisites cannot block progressed tasks', () => {
  const a = task('a', 'done');
  const b = task('b', 'progress', ['a']);
  const c = task('c');
  assert.throws(() => validateTaskChange([a, b, c], columns, { ...a, columnId: 'review' }, a), { status: 409 });
  assert.throws(() => validateTaskChange([a, b, c], columns, { ...b, dependencies: ['a', 'c'] }, b), { status: 409 });
  assert.doesNotThrow(() => validateTaskChange([a, b, c], columns, { ...b, columnId: 'todo', dependencies: ['c'] }, b));
});
