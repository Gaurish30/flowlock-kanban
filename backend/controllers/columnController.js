const Column = require('../models/Column');
const Project = require('../models/Project');
const { apiError, requireId } = require('../utils/api');

async function getColumnsByProject(req, res, next) {
  try {
    const projectId = requireId(req.params.projectId, 'projectId');
    if (!await Project.exists({ _id: projectId, $or: [{ owner: req.userId }, { members: req.userId }] })) {
      throw apiError(404, 'Project not found or unauthorized access.');
    }
    res.json(await Column.find({ projectId }).sort({ order: 1 }));
  } catch (error) { next(error); }
}

module.exports = { getColumnsByProject };
