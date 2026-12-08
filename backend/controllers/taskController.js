const mongoose = require('mongoose');
const Task = require('../models/Task');
const Column = require('../models/Column');
const Project = require('../models/Project');
const User = require('../models/User');
const { apiError, requireId } = require('../utils/api');
const { validateTaskChange } = require('../utils/taskRules');

const population = [
  { path: 'assignedTo createdBy', select: 'name email' },
  { path: 'columnId', select: 'title order' },
  { path: 'dependencies', select: 'title columnId', retainNullValues: true }
];

function projectAccess(projectId, userId) {
  return { _id: projectId, $or: [{ owner: userId }, { members: userId }] };
}

async function lockProject(projectId, userId, session) {
  // A shared project write forces concurrent transactions to retry validation.
  const project = await Project.findOneAndUpdate(
    projectAccess(projectId, userId),
    { $inc: { __v: 1 } },
    { session }
  );
  if (!project) throw apiError(404, 'Project not found or unauthorized access.');
  return project;
}

function taskFields(body) {
  const fields = {};
  for (const key of ['title', 'description', 'priority', 'dueDate']) {
    if (body[key] === undefined) continue;
    if (typeof body[key] !== 'string' && !(key === 'dueDate' && body[key] === null)) {
      throw apiError(400, `${key} must be a string.`);
    }
    fields[key] = body[key];
  }
  for (const key of ['columnId', 'assignedTo']) {
    if (body[key] !== undefined) fields[key] = requireId(body[key], key);
  }
  if (body.dependencies !== undefined) {
    if (!Array.isArray(body.dependencies)) throw apiError(400, 'dependencies must be an array.');
    fields.dependencies = body.dependencies.map((id) => requireId(id, 'Dependency ID'));
    if (new Set(fields.dependencies).size !== fields.dependencies.length) {
      throw apiError(400, 'Duplicate dependencies are not allowed.');
    }
  }
  return fields;
}

async function saveTask(req, taskId) {
  const fields = taskFields(req.body);
  const expectedVersion = taskId ? req.body.version : undefined;
  if (expectedVersion !== undefined && (!Number.isSafeInteger(expectedVersion) || expectedVersion < 0)) {
    throw apiError(400, 'Invalid task version.');
  }
  const projectId = taskId ? null : requireId(req.body.projectId, 'projectId');
  let savedTask;
  let initialVersion;
  await mongoose.connection.transaction(async (session) => {
    const task = taskId ? await Task.findById(taskId).session(session) : null;
    if (taskId && !task) throw apiError(404, 'Task not found.');
    if (task) initialVersion ??= task.__v ?? 0;
    const project = await lockProject(task?.projectId ?? projectId, req.userId, session);
    if (task) {
      if ((expectedVersion ?? initialVersion) !== (task.__v ?? 0)) {
        throw apiError(409, 'Task changed during this request. Reload and try again.');
      }
      task.increment();
    }
    if (fields.assignedTo) {
      const memberIds = [project.owner, ...project.members].map(String);
      if (!memberIds.includes(fields.assignedTo) ||
          !await User.exists({ _id: fields.assignedTo }).session(session)) {
        throw apiError(400, 'Assignee must be a project member.');
      }
    }

    const previous = task?.toObject();
    const proposed = task ?? new Task({
      projectId, createdBy: req.userId, assignedTo: req.userId
    });
    proposed.set(fields);
    await proposed.validate();

    const columns = await Column.find({ projectId: project._id }).session(session);
    const titles = new Map(columns.map((column) => [String(column._id), column.title]));
    const tasks = await Task.find({ projectId: project._id }).session(session).lean();
    const taskIds = new Set(tasks.map((item) => String(item._id)));
    if (proposed.dependencies.some((id) => !taskIds.has(String(id)))) {
      throw apiError(400, 'Dependencies must refer to tasks in the same project.');
    }
    validateTaskChange(tasks, titles, proposed, previous);
    await proposed.save({ session });
    savedTask = await proposed.populate(
      population.map((options) => ({ ...options, ordered: true }))
    );
  });
  return savedTask;
}

async function createTask(req, res, next) {
  try {
    const task = await saveTask(req);
    res.status(201).json({ message: 'Task created successfully.', task });
  } catch (error) { next(error); }
}

async function getTasksByProject(req, res, next) {
  try {
    const id = requireId(req.params.projectId, 'projectId');
    if (!await Project.exists(projectAccess(id, req.userId))) {
      throw apiError(404, 'Project not found or unauthorized access.');
    }
    const tasks = await Task.find({ projectId: id }).populate(population).sort({ createdAt: 1 });
    res.json(tasks);
  } catch (error) { next(error); }
}

async function updateTask(req, res, next) {
  try {
    const task = await saveTask(req, requireId(req.params.taskId, 'taskId'));
    res.json({ message: 'Task updated successfully.', task });
  } catch (error) { next(error); }
}

async function deleteTask(req, res, next) {
  try {
    const id = requireId(req.params.taskId, 'taskId');
    await mongoose.connection.transaction(async (session) => {
      const task = await Task.findById(id).session(session);
      if (!task) throw apiError(404, 'Task not found.');
      await lockProject(task.projectId, req.userId, session);
      await Task.deleteOne({ _id: id }, { session });
      await Task.updateMany(
        { projectId: task.projectId, dependencies: id },
        { $pull: { dependencies: id }, $inc: { __v: 1 } },
        { session }
      );
    });
    res.json({ message: 'Task deleted successfully.' });
  } catch (error) { next(error); }
}

module.exports = { createTask, getTasksByProject, updateTask, deleteTask };
