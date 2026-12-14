const Workspace = require('../models/Workspace');

/**
 * Find a user's role in a workspace, or null if not a member.
 */
const getMemberRole = (workspace, userId) => {
  const member = workspace.members.find(
    (m) => m.user.toString() === userId.toString() || (m.user._id && m.user._id.toString() === userId.toString())
  );
  return member ? member.role : null;
};

/**
 * Ensure req.user belongs to the target workspace and optionally holds one of the allowed roles.
 */
const requireWorkspaceRole = (allowedRoles = ['Admin', 'Manager', 'Member']) => {
  return async (req, res, next) => {
    try {
      const workspaceId = req.params.workspaceId || req.params.id || req.body.workspaceId;
      if (!workspaceId) {
        return res.status(400).json({ message: 'Workspace ID is required.' });
      }

      const workspace = await Workspace.findById(workspaceId);
      if (!workspace) {
        return res.status(404).json({ message: 'Workspace not found.' });
      }

      const role = getMemberRole(workspace, req.user._id);
      if (!role) {
        return res.status(403).json({ message: 'You do not have access to this workspace.' });
      }

      if (!allowedRoles.includes(role)) {
        return res.status(403).json({
          message: `Insufficient permissions. Required role: ${allowedRoles.join(' or ')}.`,
        });
      }

      req.workspace = workspace;
      req.workspaceRole = role;
      next();
    } catch (err) {
      next(err);
    }
  };
};

module.exports = {
  getMemberRole,
  requireWorkspaceRole,
};
