const Notification = require('../models/Notification');
const { syncApproachingDeadlineNotifications } = require('../utils/deadlineNotifier');

exports.getNotifications = async (req, res, next) => {
  try {
    await syncApproachingDeadlineNotifications(req.user._id, req.user.notificationPrefs);

    const notifications = await Notification.find({ recipient: req.user._id })
      .populate('actor', 'name avatarColor')
      .sort({ createdAt: -1 })
      .limit(30);

    const unreadCount = await Notification.countDocuments({
      recipient: req.user._id,
      read: false,
    });

    res.json({ notifications, unreadCount });
  } catch (err) {
    next(err);
  }
};

exports.markAsRead = async (req, res, next) => {
  try {
    const notification = await Notification.findOneAndUpdate(
      { _id: req.params.id, recipient: req.user._id },
      { read: true },
      { new: true }
    );

    if (!notification) {
      return res.status(404).json({ message: 'Notification not found.' });
    }

    res.json({ notification });
  } catch (err) {
    next(err);
  }
};

exports.markAllAsRead = async (req, res, next) => {
  try {
    await Notification.updateMany(
      { recipient: req.user._id, read: false },
      { $set: { read: true } }
    );

    res.json({ message: 'All notifications marked as read.' });
  } catch (err) {
    next(err);
  }
};
