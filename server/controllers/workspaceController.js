const Workspace = require('../models/Workspace');
const Project = require('../models/Project');
const Task = require('../models/Task');
const User = require('../models/User');
const Notification = require('../models/Notification');
const { getMemberRole } = require('../middleware/permissions');

exports.getWorkspaces = async (req, res, next) => {
  try {
    const workspaces = await Workspace.find({ 'members.user': req.user._id })
      .populate('members.user', 'name email title avatarColor')
      .sort({ updatedAt: -1 });

    const workspaceIds = workspaces.map((w) => w._id);
    const projectCounts = await Project.aggregate([
      { $match: { workspace: { $in: workspaceIds } } },
      { $group: { _id: '$workspace', count: { $sum: 1 } } },
    ]);
    const taskCounts = await Task.aggregate([
      { $match: { workspace: { $in: workspaceIds } } },
      {
        $group: {
          _id: '$workspace',
          total: { $sum: 1 },
          completed: { $sum: { $cond: [{ $eq: ['$status', 'completed'] }, 1, 0] } },
        },
      },
    ]);

    const projMap = Object.fromEntries(projectCounts.map((p) => [p._id.toString(), p.count]));
    const taskMap = Object.fromEntries(taskCounts.map((t) => [t._id.toString(), t]));

    const enriched = workspaces.map((ws) => {
      const obj = ws.toObject();
      const idStr = ws._id.toString();
      const myRole = getMemberRole(ws, req.user._id);
      const tStats = taskMap[idStr] || { total: 0, completed: 0 };
      return {
        ...obj,
        myRole,
        projectCount: projMap[idStr] || 0,
        taskCount: tStats.total,
        completedTaskCount: tStats.completed,
      };
    });

    res.json({ workspaces: enriched });
  } catch (err) {
    next(err);
  }
};

exports.getWorkspaceById = async (req, res, next) => {
  try {
    const workspace = await Workspace.findById(req.params.id).populate(
      'members.user',
      'name email title avatarColor bio'
    );

    if (!workspace) {
      return res.status(404).json({ message: 'Workspace not found.' });
    }

    const myRole = getMemberRole(workspace, req.user._id);
    if (!myRole) {
      return res.status(403).json({ message: 'You do not have access to this workspace.' });
    }

    const projects = await Project.find({ workspace: workspace._id })
      .populate('members', 'name email avatarColor title')
      .sort({ updatedAt: -1 });

    const tasks = await Task.find({ workspace: workspace._id }).select(
      'project status priority assignees deadline'
    );

    const projectsWithStats = projects.map((p) => {
      const pTasks = tasks.filter((t) => t.project.toString() === p._id.toString());
      const completed = pTasks.filter((t) => t.status === 'completed').length;
      return {
        ...p.toObject(),
        taskCount: pTasks.length,
        completedCount: completed,
        progress: pTasks.length ? Math.round((completed / pTasks.length) * 100) : 0,
      };
    });

    res.json({
      workspace: {
        ...workspace.toObject(),
        myRole,
      },
      projects: projectsWithStats,
    });
  } catch (err) {
    next(err);
  }
};

exports.createWorkspace = async (req, res, next) => {
  try {
    const { name, description, category } = req.body;

    const workspace = await Workspace.create({
      name,
      description: description || '',
      category: category || 'General',
      owner: req.user._id,
      members: [{ user: req.user._id, role: 'Admin' }],
    });

    await workspace.populate('members.user', 'name email title avatarColor');

    res.status(201).json({
      workspace: {
        ...workspace.toObject(),
        myRole: 'Admin',
        projectCount: 0,
        taskCount: 0,
        completedTaskCount: 0,
      },
    });
  } catch (err) {
    next(err);
  }
};

exports.updateWorkspace = async (req, res, next) => {
  try {
    const { name, description, category } = req.body;
    const workspace = req.workspace;

    if (name !== undefined) workspace.name = name;
    if (description !== undefined) workspace.description = description;
    if (category !== undefined) workspace.category = category;

    await workspace.save();
    await workspace.populate('members.user', 'name email title avatarColor');

    res.json({
      workspace: {
        ...workspace.toObject(),
        myRole: req.workspaceRole,
      },
    });
  } catch (err) {
    next(err);
  }
};

exports.deleteWorkspace = async (req, res, next) => {
  try {
    const workspace = req.workspace;
    await Task.deleteMany({ workspace: workspace._id });
    await Project.deleteMany({ workspace: workspace._id });
    await Workspace.findByIdAndDelete(workspace._id);

    res.json({ message: 'Workspace deleted successfully.' });
  } catch (err) {
    next(err);
  }
};

exports.inviteMember = async (req, res, next) => {
  try {
    const { email, role = 'Member' } = req.body;
    const workspace = req.workspace;

    if (req.workspaceRole === 'Manager' && role !== 'Member') {
      return res.status(403).json({ message: 'Managers can only invite Members.' });
    }

    const targetUser = await User.findOne({ email: email.toLowerCase().trim() });
    if (!targetUser) {
      return res.status(404).json({
        message: 'No registered user found with that email. Ask them to sign up or share the invite code.',
      });
    }

    const alreadyMember = workspace.members.some(
      (m) => m.user.toString() === targetUser._id.toString()
    );
    if (alreadyMember) {
      return res.status(409).json({ message: 'User is already a member of this workspace.' });
    }

    workspace.members.push({ user: targetUser._id, role });
    await workspace.save();

    await Notification.create({
      recipient: targetUser._id,
      actor: req.user._id,
      type: 'workspace_invite',
      title: `Added to ${workspace.name}`,
      message: `${req.user.name} added you to ${workspace.name} as ${role}.`,
      link: `/workspaces/${workspace._id}`,
    });

    await workspace.populate('members.user', 'name email title avatarColor');
    res.status(201).json({ members: workspace.members });
  } catch (err) {
    next(err);
  }
};

exports.joinByInviteCode = async (req, res, next) => {
  try {
    const { inviteCode } = req.body;
    const workspace = await Workspace.findOne({
      inviteCode: inviteCode.trim().toUpperCase(),
    });

    if (!workspace) {
      return res.status(404).json({ message: 'Invalid workspace invite code.' });
    }

    const alreadyMember = workspace.members.some(
      (m) => m.user.toString() === req.user._id.toString()
    );
    if (alreadyMember) {
      return res.status(409).json({ message: 'You are already a member of this workspace.' });
    }

    workspace.members.push({ user: req.user._id, role: 'Member' });
    await workspace.save();
    await workspace.populate('members.user', 'name email title avatarColor');

    res.json({
      workspace: {
        ...workspace.toObject(),
        myRole: 'Member',
      },
    });
  } catch (err) {
    next(err);
  }
};

exports.updateMemberRole = async (req, res, next) => {
  try {
    const { userId } = req.params;
    const { role } = req.body;
    const workspace = req.workspace;

    if (!['Admin', 'Manager', 'Member'].includes(role)) {
      return res.status(400).json({ message: 'Invalid role specified.' });
    }

    const member = workspace.members.find((m) => m.user.toString() === userId);
    if (!member) {
      return res.status(404).json({ message: 'Member not found in workspace.' });
    }

    // Prevent demoting the last Admin
    if (member.role === 'Admin' && role !== 'Admin') {
      const adminCount = workspace.members.filter((m) => m.role === 'Admin').length;
      if (adminCount <= 1) {
        return res.status(400).json({ message: 'Workspace must have at least one Admin.' });
      }
    }

    member.role = role;
    await workspace.save();

    if (userId !== req.user._id.toString()) {
      await Notification.create({
        recipient: userId,
        actor: req.user._id,
        type: 'role_updated',
        title: `Role updated in ${workspace.name}`,
        message: `${req.user.name} changed your role to ${role}.`,
        link: `/team`,
      });
    }

    await workspace.populate('members.user', 'name email title avatarColor');
    res.json({ members: workspace.members });
  } catch (err) {
    next(err);
  }
};

exports.removeMember = async (req, res, next) => {
  try {
    const { userId } = req.params;
    const workspace = req.workspace;

    const target = workspace.members.find((m) => m.user.toString() === userId);
    if (!target) {
      return res.status(404).json({ message: 'Member not found in workspace.' });
    }

    if (req.workspaceRole === 'Manager' && target.role !== 'Member') {
      return res.status(403).json({ message: 'Managers can only remove Members.' });
    }

    if (target.role === 'Admin') {
      const adminCount = workspace.members.filter((m) => m.role === 'Admin').length;
      if (adminCount <= 1) {
        return res.status(400).json({ message: 'Cannot remove the only Admin from the workspace.' });
      }
    }

    workspace.members = workspace.members.filter((m) => m.user.toString() !== userId);
    await workspace.save();
    await workspace.populate('members.user', 'name email title avatarColor');

    res.json({ members: workspace.members });
  } catch (err) {
    next(err);
  }
};
