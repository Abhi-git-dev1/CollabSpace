const Comment = require('../models/Comment');
const Task = require('../models/Task');
const Workspace = require('../models/Workspace');
const Notification = require('../models/Notification');
const { getMemberRole } = require('../middleware/permissions');

exports.getComments = async (req, res, next) => {
  try {
    const task = await Task.findById(req.params.taskId);
    if (!task) return res.status(404).json({ message: 'Task not found.' });

    const workspace = await Workspace.findById(task.workspace);
    if (!getMemberRole(workspace, req.user._id)) {
      return res.status(403).json({ message: 'No access to this task.' });
    }

    const comments = await Comment.find({ task: task._id })
      .populate('author', 'name email title avatarColor')
      .sort({ createdAt: 1 });

    res.json({ comments });
  } catch (err) {
    next(err);
  }
};

exports.createComment = async (req, res, next) => {
  try {
    const { body } = req.body;
    const task = await Task.findById(req.params.taskId);
    if (!task) return res.status(404).json({ message: 'Task not found.' });

    const workspace = await Workspace.findById(task.workspace);
    if (!getMemberRole(workspace, req.user._id)) {
      return res.status(403).json({ message: 'No access to this task.' });
    }

    const comment = await Comment.create({
      task: task._id,
      author: req.user._id,
      body,
    });

    task.activity.push({
      actor: req.user._id,
      action: 'commented',
      details: body.length > 60 ? `${body.slice(0, 60)}...` : body,
    });
    await task.save();

    // Notify assignees + reporter except author
    const recipientSet = new Set([
      ...task.assignees.map((id) => id.toString()),
      task.reporter.toString(),
    ]);
    recipientSet.delete(req.user._id.toString());

    if (recipientSet.size > 0) {
      await Notification.insertMany(
        Array.from(recipientSet).map((uid) => ({
          recipient: uid,
          actor: req.user._id,
          type: 'comment_added',
          title: `New comment on ${task.taskCode}`,
          message: `${req.user.name}: "${body.slice(0, 80)}"`,
          link: `/projects/${task.project}?task=${task._id}`,
          relatedTask: task._id,
        }))
      );
    }

    await comment.populate('author', 'name email title avatarColor');
    res.status(201).json({ comment });
  } catch (err) {
    next(err);
  }
};

exports.deleteComment = async (req, res, next) => {
  try {
    const comment = await Comment.findById(req.params.commentId);
    if (!comment) return res.status(404).json({ message: 'Comment not found.' });

    const task = await Task.findById(comment.task);
    const workspace = await Workspace.findById(task.workspace);
    const role = getMemberRole(workspace, req.user._id);

    const isAuthor = comment.author.toString() === req.user._id.toString();
    if (!isAuthor && role !== 'Admin') {
      return res.status(403).json({ message: 'You can only delete your own comments.' });
    }

    await Comment.findByIdAndDelete(comment._id);
    res.json({ message: 'Comment deleted.' });
  } catch (err) {
    next(err);
  }
};
