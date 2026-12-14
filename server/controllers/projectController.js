const Project = require('../models/Project');
const Workspace = require('../models/Workspace');
const Task = require('../models/Task');
const { getMemberRole } = require('../middleware/permissions');

const buildProjectKey = (name) => {
  const words = name
    .replace(/[^a-zA-Z0-9\s]/g, '')
    .trim()
    .split(/\s+/)
    .filter(Boolean);
  if (words.length >= 2) {
    return words
      .slice(0, 4)
      .map((w) => w[0])
      .join('')
      .toUpperCase();
  }
  return (words[0] || 'PRJ').slice(0, 4).toUpperCase();
};

exports.getProjects = async (req, res, next) => {
  try {
    const { workspaceId } = req.query;
    const workspaces = await Workspace.find({ 'members.user': req.user._id }).select('_id name members');
    const accessibleIds = workspaces.map((w) => w._id);

    const filter = { workspace: { $in: accessibleIds } };
    if (workspaceId) {
      const hasAccess = accessibleIds.some((id) => id.toString() === workspaceId);
      if (!hasAccess) {
        return res.status(403).json({ message: 'No access to the requested workspace.' });
      }
      filter.workspace = workspaceId;
    }

    const projects = await Project.find(filter)
      .populate('workspace', 'name category')
      .populate('members', 'name email title avatarColor')
      .sort({ updatedAt: -1 });

    const projectIds = projects.map((p) => p._id);
    const taskStats = await Task.aggregate([
      { $match: { project: { $in: projectIds } } },
      {
        $group: {
          _id: '$project',
          total: { $sum: 1 },
          completed: { $sum: { $cond: [{ $eq: ['$status', 'completed'] }, 1, 0] } },
        },
      },
    ]);
    const statsMap = Object.fromEntries(taskStats.map((s) => [s._id.toString(), s]));

    const enriched = projects.map((p) => {
      const stat = statsMap[p._id.toString()] || { total: 0, completed: 0 };
      return {
        ...p.toObject(),
        taskCount: stat.total,
        completedCount: stat.completed,
        progress: stat.total ? Math.round((stat.completed / stat.total) * 100) : 0,
      };
    });

    res.json({ projects: enriched });
  } catch (err) {
    next(err);
  }
};

exports.getProjectById = async (req, res, next) => {
  try {
    const project = await Project.findById(req.params.id)
      .populate('workspace', 'name category members')
      .populate('members', 'name email title avatarColor')
      .populate('createdBy', 'name email avatarColor');

    if (!project) {
      return res.status(404).json({ message: 'Project not found.' });
    }

    const workspace = await Workspace.findById(project.workspace._id).populate(
      'members.user',
      'name email title avatarColor'
    );
    const role = getMemberRole(workspace, req.user._id);
    if (!role) {
      return res.status(403).json({ message: 'You do not have access to this project.' });
    }

    const tasks = await Task.find({ project: project._id })
      .populate('assignees', 'name email title avatarColor')
      .populate('reporter', 'name email avatarColor')
      .populate('activity.actor', 'name avatarColor')
      .sort({ position: 1, createdAt: -1 });

    const completedCount = tasks.filter((t) => t.status === 'completed').length;

    res.json({
      project: {
        ...project.toObject(),
        taskCount: tasks.length,
        completedCount,
        progress: tasks.length ? Math.round((completedCount / tasks.length) * 100) : 0,
      },
      workspaceMembers: workspace.members,
      myRole: role,
      tasks,
    });
  } catch (err) {
    next(err);
  }
};

exports.createProject = async (req, res, next) => {
  try {
    const { workspaceId, name, key, description, status, deadline, members } = req.body;

    const workspace = await Workspace.findById(workspaceId);
    if (!workspace) {
      return res.status(404).json({ message: 'Workspace not found.' });
    }

    const role = getMemberRole(workspace, req.user._id);
    if (!role || !['Admin', 'Manager'].includes(role)) {
      return res.status(403).json({
        message: 'Only Workspace Admins or Managers can create projects.',
      });
    }

    const memberIds = Array.isArray(members) && members.length > 0
      ? members
      : [req.user._id];

    const project = await Project.create({
      workspace: workspace._id,
      name,
      key: (key || buildProjectKey(name)).toUpperCase(),
      description: description || '',
      status: status || 'Active',
      deadline: deadline || null,
      members: memberIds,
      createdBy: req.user._id,
    });

    await project.populate('members', 'name email title avatarColor');
    await project.populate('workspace', 'name category');

    res.status(201).json({
      project: {
        ...project.toObject(),
        taskCount: 0,
        completedCount: 0,
        progress: 0,
      },
    });
  } catch (err) {
    next(err);
  }
};

exports.updateProject = async (req, res, next) => {
  try {
    const project = await Project.findById(req.params.id);
    if (!project) {
      return res.status(404).json({ message: 'Project not found.' });
    }

    const workspace = await Workspace.findById(project.workspace);
    const role = getMemberRole(workspace, req.user._id);
    if (!role || !['Admin', 'Manager'].includes(role)) {
      return res.status(403).json({ message: 'Only Admins or Managers can update projects.' });
    }

    const { name, description, status, deadline, members } = req.body;
    if (name !== undefined) project.name = name;
    if (description !== undefined) project.description = description;
    if (status !== undefined) project.status = status;
    if (deadline !== undefined) project.deadline = deadline || null;
    if (members !== undefined) project.members = members;

    await project.save();
    await project.populate('members', 'name email title avatarColor');
    await project.populate('workspace', 'name category');

    res.json({ project });
  } catch (err) {
    next(err);
  }
};

exports.updateColumns = async (req, res, next) => {
  try {
    const project = await Project.findById(req.params.id);
    if (!project) {
      return res.status(404).json({ message: 'Project not found.' });
    }

    const workspace = await Workspace.findById(project.workspace);
    const role = getMemberRole(workspace, req.user._id);
    if (!role) {
      return res.status(403).json({ message: 'You do not have access to this project.' });
    }

    const { columns, fallbackColumnId } = req.body;
    if (!Array.isArray(columns) || columns.length === 0) {
      return res.status(400).json({ message: 'At least one column is required.' });
    }

    const nextIds = new Set(columns.map((c) => c.id));
    const removedIds = project.columns.map((c) => c.id).filter((id) => !nextIds.has(id));

    if (removedIds.length > 0) {
      const targetColId = fallbackColumnId && nextIds.has(fallbackColumnId)
        ? fallbackColumnId
        : columns[0].id;
      const targetCol = columns.find((c) => c.id === targetColId);
      await Task.updateMany(
        { project: project._id, status: { $in: removedIds } },
        { $set: { status: targetColId, statusLabel: targetCol.title } }
      );
    }

    project.columns = columns.map((col, index) => ({
      id: col.id,
      title: col.title,
      color: col.color || '#6B7280',
      order: index,
    }));

    // Sync statusLabel for renamed columns
    for (const col of project.columns) {
      await Task.updateMany(
        { project: project._id, status: col.id },
        { $set: { statusLabel: col.title } }
      );
    }

    await project.save();
    res.json({ columns: project.columns });
  } catch (err) {
    next(err);
  }
};

exports.deleteProject = async (req, res, next) => {
  try {
    const project = await Project.findById(req.params.id);
    if (!project) {
      return res.status(404).json({ message: 'Project not found.' });
    }

    const workspace = await Workspace.findById(project.workspace);
    const role = getMemberRole(workspace, req.user._id);
    if (!role || !['Admin', 'Manager'].includes(role)) {
      return res.status(403).json({ message: 'Only Admins or Managers can delete projects.' });
    }

    await Task.deleteMany({ project: project._id });
    await Project.findByIdAndDelete(project._id);

    res.json({ message: 'Project and its tasks deleted successfully.' });
  } catch (err) {
    next(err);
  }
};
