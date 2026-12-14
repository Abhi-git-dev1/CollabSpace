const Workspace = require('../models/Workspace');
const Project = require('../models/Project');
const Task = require('../models/Task');

exports.getDashboardOverview = async (req, res, next) => {
  try {
    const { workspaceId } = req.query;
    const workspaces = await Workspace.find({ 'members.user': req.user._id }).select(
      '_id name category members'
    );
    const accessibleIds = workspaces.map((w) => w._id);

    const wsFilter = workspaceId && accessibleIds.some((id) => id.toString() === workspaceId)
      ? [workspaceId]
      : accessibleIds;

    const [projects, allTasks] = await Promise.all([
      Project.find({ workspace: { $in: wsFilter } })
        .populate('workspace', 'name category')
        .populate('members', 'name avatarColor')
        .sort({ updatedAt: -1 }),
      Task.find({ workspace: { $in: wsFilter } })
        .populate('assignees', 'name avatarColor title')
        .populate('project', 'name key')
        .populate('activity.actor', 'name avatarColor')
        .sort({ updatedAt: -1 }),
    ]);

    const userIdStr = req.user._id.toString();
    const myTasks = allTasks.filter((t) =>
      t.assignees.some((a) => a._id.toString() === userIdStr)
    );

    const now = new Date();
    const in5Days = new Date(now.getTime() + 5 * 24 * 60 * 60 * 1000);

    const completedTasks = allTasks.filter((t) => t.status === 'completed');
    const pendingTasks = allTasks.filter((t) => t.status !== 'completed');
    const myPending = myTasks.filter((t) => t.status !== 'completed');
    const myCompleted = myTasks.filter((t) => t.status === 'completed');

    const upcomingDeadlines = allTasks
      .filter((t) => t.status !== 'completed' && t.deadline)
      .sort((a, b) => new Date(a.deadline) - new Date(b.deadline))
      .slice(0, 6);

    const dueSoonCount = upcomingDeadlines.filter(
      (t) => new Date(t.deadline) <= in5Days
    ).length;

    // Status distribution
    const statusDistribution = [
      { key: 'todo', label: 'To Do', count: allTasks.filter((t) => t.status === 'todo').length, color: '#64748B' },
      { key: 'in_progress', label: 'In Progress', count: allTasks.filter((t) => t.status === 'in_progress').length, color: '#4F46E5' },
      { key: 'review', label: 'Review', count: allTasks.filter((t) => t.status === 'review').length, color: '#D97706' },
      { key: 'completed', label: 'Completed', count: completedTasks.length, color: '#059669' },
    ];

    // Priority distribution
    const priorityDistribution = [
      { label: 'Urgent', count: allTasks.filter((t) => t.priority === 'Urgent').length, color: '#DC2626' },
      { label: 'High', count: allTasks.filter((t) => t.priority === 'High').length, color: '#EA580C' },
      { label: 'Medium', count: allTasks.filter((t) => t.priority === 'Medium').length, color: '#4F46E5' },
      { label: 'Low', count: allTasks.filter((t) => t.priority === 'Low').length, color: '#6B7280' },
    ];

    // 7-day activity / completion trend
    const weeklyTrend = [];
    for (let i = 6; i >= 0; i--) {
      const dayStart = new Date(now);
      dayStart.setHours(0, 0, 0, 0);
      dayStart.setDate(dayStart.getDate() - i);
      const dayEnd = new Date(dayStart);
      dayEnd.setHours(23, 59, 59, 999);

      const created = allTasks.filter((t) => {
        const d = new Date(t.createdAt);
        return d >= dayStart && d <= dayEnd;
      }).length;

      const completed = allTasks.filter((t) => {
        if (!t.completedAt) return false;
        const d = new Date(t.completedAt);
        return d >= dayStart && d <= dayEnd;
      }).length;

      weeklyTrend.push({
        day: dayStart.toLocaleDateString('en-US', { weekday: 'short' }),
        created,
        completed,
      });
    }

    // Project progress list
    const projectProgress = projects.map((p) => {
      const pTasks = allTasks.filter((t) => t.project && t.project._id.toString() === p._id.toString());
      const done = pTasks.filter((t) => t.status === 'completed').length;
      return {
        _id: p._id,
        name: p.name,
        key: p.key,
        status: p.status,
        deadline: p.deadline,
        workspaceName: p.workspace?.name || '',
        totalTasks: pTasks.length,
        completedTasks: done,
        progress: pTasks.length ? Math.round((done / pTasks.length) * 100) : 0,
        members: p.members,
      };
    });

    // Recent team activity
    const activityItems = [];
    for (const task of allTasks) {
      if (Array.isArray(task.activity)) {
        for (const act of task.activity) {
          activityItems.push({
            taskId: task._id,
            taskCode: task.taskCode,
            taskTitle: task.title,
            projectId: task.project?._id,
            actor: act.actor,
            action: act.action,
            details: act.details,
            createdAt: act.createdAt,
          });
        }
      }
    }
    activityItems.sort((a, b) => new Date(b.createdAt) - new Date(a.createdAt));

    res.json({
      metrics: {
        assignedToMe: myTasks.length,
        myPending: myPending.length,
        myCompleted: myCompleted.length,
        totalTasks: allTasks.length,
        pendingTasks: pendingTasks.length,
        completedTasks: completedTasks.length,
        completionRate: allTasks.length
          ? Math.round((completedTasks.length / allTasks.length) * 100)
          : 0,
        dueSoonCount,
        projectCount: projects.length,
        workspaceCount: workspaces.length,
      },
      statusDistribution,
      priorityDistribution,
      weeklyTrend,
      projectProgress,
      upcomingDeadlines,
      recentActivity: activityItems.slice(0, 10),
    });
  } catch (err) {
    next(err);
  }
};
