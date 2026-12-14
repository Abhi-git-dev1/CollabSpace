const Task = require('../models/Task');
const Notification = require('../models/Notification');

/**
 * Generate approaching deadline notifications for a user's open tasks due within 48 hours.
 * Deduplicates so each task triggers at most one reminder per 24 hours.
 */
const syncApproachingDeadlineNotifications = async (userId, userPrefs = {}) => {
  if (userPrefs && userPrefs.deadlineApproaching === false) return;

  const now = new Date();
  const in48Hours = new Date(now.getTime() + 48 * 60 * 60 * 1000);
  const oneDayAgo = new Date(now.getTime() - 24 * 60 * 60 * 1000);

  const urgentTasks = await Task.find({
    assignees: userId,
    status: { $ne: 'completed' },
    deadline: { $gte: now, $lte: in48Hours },
  })
    .select('_id title taskCode deadline project')
    .limit(10);

  if (urgentTasks.length === 0) return;

  for (const task of urgentTasks) {
    const existing = await Notification.findOne({
      recipient: userId,
      type: 'deadline_approaching',
      relatedTask: task._id,
      createdAt: { $gte: oneDayAgo },
    });

    if (!existing) {
      const hoursLeft = Math.max(1, Math.round((new Date(task.deadline) - now) / (1000 * 60 * 60)));
      await Notification.create({
        recipient: userId,
        type: 'deadline_approaching',
        title: `Deadline approaching: ${task.taskCode}`,
        message: `"${task.title}" is due in ~${hoursLeft}h.`,
        link: `/projects/${task.project}?task=${task._id}`,
        relatedTask: task._id,
      });
    }
  }
};

module.exports = { syncApproachingDeadlineNotifications };
