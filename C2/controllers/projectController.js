const mongoose = require('mongoose');
const Project = require('../models/Project');
const Column = require('../models/Column');
const Task = require('../models/Task');
const { apiError, requireId } = require('../utils/api');

async function createProject(req, res, next) {
  try {
    const { title, description } = req.body;
    if (typeof title !== 'string' || (description !== undefined && typeof description !== 'string')) {
      throw apiError(400, 'Project title and description must be text.');
    }
    let project;
    await mongoose.connection.transaction(async (session) => {
      project = new Project({ title, description, owner: req.userId, members: [req.userId] });
      await project.save({ session });
      const columns = ['To Do', 'In Progress', 'Under Review', 'Finished'];
      await Column.insertMany(
        columns.map((title, index) => ({ title, order: index + 1, projectId: project._id })),
        { session }
      );
      await project.populate({ path: 'owner members', select: 'name email', ordered: true });
    });
    res.status(201).json({ message: 'Project created successfully with default columns.', project });
  } catch (error) { next(error); }
}

async function getProjects(req, res, next) {
  try {
    const projects = await Project.find({ $or: [{ owner: req.userId }, { members: req.userId }] })
      .populate('owner members', 'name email')
      .sort({ createdAt: -1 });
    res.json(projects);
  } catch (error) { next(error); }
}

async function deleteProject(req, res, next) {
  try {
    const projectId = requireId(req.params.projectId, 'projectId');
    await mongoose.connection.transaction(async (session) => {
      const project = await Project.findOneAndDelete({ _id: projectId, owner: req.userId }, { session });
      if (!project) throw apiError(404, 'Project not found or unauthorized to delete.');
      await Column.deleteMany({ projectId }, { session });
      await Task.deleteMany({ projectId }, { session });
    });
    res.json({ message: 'Project deleted successfully.' });
  } catch (error) { next(error); }
}

module.exports = { createProject, getProjects, deleteProject };
