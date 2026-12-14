const Task = require('../models/Task');
const Project = require('../models/Project');
const Workspace = require('../models/Workspace');
const Comment = require('../models/Comment');
const Notification = require('../models/Notification');
const { getMemberRole } = require('../middleware/permissions');

const populateTask = (query) =>
  query
    .populate('assignees', 'name email title avatarColor')
    .populate('reporter', 'name email avatarColor')
    .populate('project', 'name key columns')
    .populate('workspace', 'name')
    .populate('activity.actor', 'name avatarColor');

exports.getTasks = async (req, res, next) => {
  try {
    const { workspaceId, projectId, status, priority, assignee, search, assignedToMe } = req.query;

    const workspaces = await Workspace.find({ 'members.user': req.user._id }).select('_id');
    const accessibleWorkspaceIds = workspaces.map((w) => w._id);

    const filter = { workspace: { $in: accessibleWorkspaceIds } };

    if (workspaceId) {
      if (!accessibleWorkspaceIds.some((id) => id.toString() === workspaceId)) {
        return res.status(403).json({ message: 'No access to this workspace.' });
      }
      filter.workspace = workspaceId;
    }
    if (projectId) filter.project = projectId;
    if (status && status !== 'all') filter.status = status;
    if (priority && priority !== 'all') filter.priority = priority;
    if (assignedToMe === 'true') {
      filter.assignees = req.user._id;
    } else if (assignee && assignee !== 'all') {
      filter.assignees = assignee;
    }
    if (search && search.trim()) {
      const regex = new RegExp(search.trim(), 'i');
      filter.$or = [{ title: regex }, { taskCode: regex }, { description: regex }];
    }

    const tasks = await populateTask(
      Task.find(filter).sort({ position: 1, createdAt: -1 })
    );

    const taskIds = tasks.map((t) => t._id);
    const commentCounts = await Comment.aggregate([
      { $match: { task: { $in: taskIds } } },
      { $group: { _id: '$task', count: { $sum: 1 } } },
    ]);
    const commentMap = Object.fromEntries(commentCounts.map((c) => [c._id.toString(), c.count]));

    const enriched = tasks.map((t) => ({
      ...t.toObject(),
      commentCount: commentMap[t._id.toString()] || 0,
    }));

    res.json({ tasks: enriched });
  } catch (err) {
    next(err);
  }
};

exports.getTaskById = async (req, res, next) => {
  try {
    const task = await populateTask(Task.findById(req.params.id));
    if (!task) {
      return res.status(404).json({ message: 'Task not found.' });
    }

    const workspace = await Workspace.findById(task.workspace._id || task.workspace);
    const role = getMemberRole(workspace, req.user._id);
    if (!role) {
      return res.status(403).json({ message: 'You do not have access to this task.' });
    }

    const comments = await Comment.find({ task: task._id })
      .populate('author', 'name email title avatarColor')
      .sort({ createdAt: 1 });

    res.json({ task, comments });
  } catch (err) {
    next(err);
  }
};

exports.createTask = async (req, res, next) => {
  try {
    const {
      projectId,
      title,
      description,
      status = 'todo',
      priority = 'Medium',
      deadline,
      assignees = [],
      tags = [],
      checklist = [],
    } = req.body;

    const project = await Project.findById(projectId);
    if (!project) {
      return res.status(404).json({ message: 'Project not found.' });
    }

    const workspace = await Workspace.findById(project.workspace);
    const role = getMemberRole(workspace, req.user._id);
    if (!role) {
      return res.status(403).json({ message: 'You do not have access to this project.' });
    }

    project.taskSequence += 1;
    await project.save();

    const column = project.columns.find((c) => c.id === status) || project.columns[0];
    const lastTask = await Task.findOne({ project: project._id, status: column.id }).sort({
      position: -1,
    });

    const task = await Task.create({
      workspace: workspace._id,
      project: project._id,
      taskCode: `${project.key}-${project.taskSequence}`,
      title,
      description: description || '',
      status: column.id,
      statusLabel: column.title,
      priority,
      deadline: deadline || null,
      assignees,
      reporter: req.user._id,
      tags,
      checklist: checklist.map((item) => ({
        text: typeof item === 'string' ? item : item.text,
        completed: Boolean(item.completed),
      })),
      position: lastTask ? lastTask.position + 1 : 0,
      completedAt: column.id === 'completed' ? new Date() : null,
      activity: [
        {
          actor: req.user._id,
          action: 'created task',
          details: `Added to ${column.title}`,
        },
      ],
    });

    // Notify assignees (except actor)
    const notifyIds = assignees.filter((id) => id.toString() !== req.user._id.toString());
    if (notifyIds.length > 0) {
      await Notification.insertMany(
        notifyIds.map((uid) => ({
          recipient: uid,
          actor: req.user._id,
          type: 'task_assigned',
          title: `Assigned: ${task.taskCode}`,
          message: `${req.user.name} assigned you to "${task.title}".`,
          link: `/projects/${project._id}?task=${task._id}`,
          relatedTask: task._id,
        }))
      );
    }

    const populated = await populateTask(Task.findById(task._id));
    res.status(201).json({ task: { ...populated.toObject(), commentCount: 0 } });
  } catch (err) {
    next(err);
  }
};

exports.updateTask = async (req, res, next) => {
  try {
    const task = await Task.findById(req.params.id);
    if (!task) {
      return res.status(404).json({ message: 'Task not found.' });
    }

    const workspace = await Workspace.findById(task.workspace);
    const role = getMemberRole(workspace, req.user._id);
    if (!role) {
      return res.status(403).json({ message: 'You do not have access to this task.' });
    }

    const project = await Project.findById(task.project);
    const { title, description, status, priority, deadline, assignees, tags, checklist } = req.body;

    const activityEntries = [];

    if (title !== undefined && title !== task.title) {
      activityEntries.push({
        actor: req.user._id,
        action: 'updated title',
        details: title,
      });
      task.title = title;
    }

    if (description !== undefined) task.description = description;

    if (status !== undefined && status !== task.status) {
      const col = project.columns.find((c) => c.id === status);
      const nextLabel = col ? col.title : status;
      activityEntries.push({
        actor: req.user._id,
        action: 'moved task',
        details: `${task.statusLabel || task.status} → ${nextLabel}`,
      });
      task.status = status;
      task.statusLabel = nextLabel;
      task.completedAt = status === 'completed' ? new Date() : null;
    }

    if (priority !== undefined && priority !== task.priority) {
      activityEntries.push({
        actor: req.user._id,
        action: 'changed priority',
        details: `${task.priority} → ${priority}`,
      });
      task.priority = priority;
    }

    if (deadline !== undefined) {
      task.deadline = deadline || null;
      activityEntries.push({
        actor: req.user._id,
        action: 'updated deadline',
        details: deadline ? new Date(deadline).toLocaleDateString() : 'Cleared',
      });
    }

    if (tags !== undefined) task.tags = tags;
    if (checklist !== undefined) task.checklist = checklist;

    if (assignees !== undefined) {
      const oldSet = new Set(task.assignees.map((id) => id.toString()));
      const newlyAdded = assignees.filter((id) => !oldSet.has(id.toString()));
      task.assignees = assignees;

      if (newlyAdded.length > 0) {
        activityEntries.push({
          actor: req.user._id,
          action: 'updated assignees',
          details: `Assigned ${newlyAdded.length} member(s)`,
        });
        const notifyIds = newlyAdded.filter((id) => id.toString() !== req.user._id.toString());
        if (notifyIds.length > 0) {
          await Notification.insertMany(
            notifyIds.map((uid) => ({
              recipient: uid,
              actor: req.user._id,
              type: 'task_assigned',
              title: `Assigned: ${task.taskCode}`,
              message: `${req.user.name} assigned you to "${task.title}".`,
              link: `/projects/${task.project}?task=${task._id}`,
              relatedTask: task._id,
            }))
          );
        }
      }
    }

    if (activityEntries.length > 0) {
      task.activity.push(...activityEntries);

      // Notify existing assignees about status/priority changes
      const watchers = task.assignees
        .map((id) => id.toString())
        .filter((id) => id !== req.user._id.toString());
      const statusOrPriorityChanged = activityEntries.some(
        (a) => a.action === 'moved task' || a.action === 'changed priority'
      );
      if (watchers.length > 0 && statusOrPriorityChanged) {
        const summary = activityEntries[0];
        await Notification.insertMany(
          watchers.map((uid) => ({
            recipient: uid,
            actor: req.user._id,
            type: 'task_updated',
            title: `Updated: ${task.taskCode}`,
            message: `${req.user.name} ${summary.action} (${summary.details}).`,
            link: `/projects/${task.project}?task=${task._id}`,
            relatedTask: task._id,
          }))
        );
      }
    }

    await task.save();
    const populated = await populateTask(Task.findById(task._id));
    const commentCount = await Comment.countDocuments({ task: task._id });

    res.json({ task: { ...populated.toObject(), commentCount } });
  } catch (err) {
    next(err);
  }
};

exports.moveTask = async (req, res, next) => {
  try {
    const { status, position } = req.body;
    const task = await Task.findById(req.params.id);
    if (!task) {
      return res.status(404).json({ message: 'Task not found.' });
    }

    const workspace = await Workspace.findById(task.workspace);
    const role = getMemberRole(workspace, req.user._id);
    if (!role) {
      return res.status(403).json({ message: 'You do not have access to this task.' });
    }

    const project = await Project.findById(task.project);
    const targetCol = project.columns.find((c) => c.id === status);
    const statusLabel = targetCol ? targetCol.title : status;
    const prevStatus = task.status;

    if (prevStatus !== status) {
      task.activity.push({
        actor: req.user._id,
        action: 'moved task',
        details: `${task.statusLabel || prevStatus} → ${statusLabel}`,
      });
      task.status = status;
      task.statusLabel = statusLabel;
      task.completedAt = status === 'completed' ? new Date() : null;
    }

    if (typeof position === 'number') {
      task.position = position;
    }

    await task.save();
    const populated = await populateTask(Task.findById(task._id));

    res.json({ task: populated });
  } catch (err) {
    next(err);
  }
};

exports.addChecklistItem = async (req, res, next) => {
  try {
    const { text } = req.body;
    const task = await Task.findById(req.params.id);
    if (!task) return res.status(404).json({ message: 'Task not found.' });

    const workspace = await Workspace.findById(task.workspace);
    if (!getMemberRole(workspace, req.user._id)) {
      return res.status(403).json({ message: 'No access to this task.' });
    }

    task.checklist.push({ text, completed: false });
    task.activity.push({
      actor: req.user._id,
      action: 'added checklist item',
      details: text,
    });
    await task.save();

    const populated = await populateTask(Task.findById(task._id));
    res.status(201).json({ task: populated });
  } catch (err) {
    next(err);
  }
};

exports.toggleChecklistItem = async (req, res, next) => {
  try {
    const { itemId } = req.params;
    const task = await Task.findById(req.params.id);
    if (!task) return res.status(404).json({ message: 'Task not found.' });

    const workspace = await Workspace.findById(task.workspace);
    if (!getMemberRole(workspace, req.user._id)) {
      return res.status(403).json({ message: 'No access to this task.' });
    }

    const item = task.checklist.id(itemId);
    if (!item) return res.status(404).json({ message: 'Checklist item not found.' });

    item.completed = !item.completed;
    await task.save();

    const populated = await populateTask(Task.findById(task._id));
    res.json({ task: populated });
  } catch (err) {
    next(err);
  }
};

exports.deleteChecklistItem = async (req, res, next) => {
  try {
    const { itemId } = req.params;
    const task = await Task.findById(req.params.id);
    if (!task) return res.status(404).json({ message: 'Task not found.' });

    const workspace = await Workspace.findById(task.workspace);
    if (!getMemberRole(workspace, req.user._id)) {
      return res.status(403).json({ message: 'No access to this task.' });
    }

    task.checklist = task.checklist.filter((item) => item._id.toString() !== itemId);
    await task.save();

    const populated = await populateTask(Task.findById(task._id));
    res.json({ task: populated });
  } catch (err) {
    next(err);
  }
};

exports.deleteTask = async (req, res, next) => {
  try {
    const task = await Task.findById(req.params.id);
    if (!task) return res.status(404).json({ message: 'Task not found.' });

    const workspace = await Workspace.findById(task.workspace);
    const role = getMemberRole(workspace, req.user._id);
    if (!role) return res.status(403).json({ message: 'No access to this task.' });

    const isReporter = task.reporter.toString() === req.user._id.toString();
    if (role === 'Member' && !isReporter) {
      return res.status(403).json({
        message: 'Members can only delete tasks they created. Contact a Manager or Admin.',
      });
    }

    await Comment.deleteMany({ task: task._id });
    await Task.findByIdAndDelete(task._id);

    res.json({ message: 'Task deleted successfully.' });
  } catch (err) {
    next(err);
  }
};
