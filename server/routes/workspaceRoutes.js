const express = require('express');
const { body } = require('express-validator');
const workspaceController = require('../controllers/workspaceController');
const { protect } = require('../middleware/auth');
const { requireWorkspaceRole } = require('../middleware/permissions');
const { validateRequest } = require('../middleware/errorHandler');

const router = express.Router();

router.use(protect);

router.get('/', workspaceController.getWorkspaces);

router.post(
  '/',
  [
    body('name').trim().isLength({ min: 2 }).withMessage('Workspace name is required.'),
    validateRequest,
  ],
  workspaceController.createWorkspace
);

router.post(
  '/join',
  [
    body('inviteCode').trim().notEmpty().withMessage('Invite code is required.'),
    validateRequest,
  ],
  workspaceController.joinByInviteCode
);

router.get('/:id', workspaceController.getWorkspaceById);

router.patch(
  '/:id',
  requireWorkspaceRole(['Admin', 'Manager']),
  workspaceController.updateWorkspace
);

router.delete(
  '/:id',
  requireWorkspaceRole(['Admin']),
  workspaceController.deleteWorkspace
);

router.post(
  '/:id/members',
  requireWorkspaceRole(['Admin', 'Manager']),
  [
    body('email').isEmail().withMessage('Valid member email is required.'),
    validateRequest,
  ],
  workspaceController.inviteMember
);

router.patch(
  '/:id/members/:userId',
  requireWorkspaceRole(['Admin']),
  workspaceController.updateMemberRole
);

router.delete(
  '/:id/members/:userId',
  requireWorkspaceRole(['Admin', 'Manager']),
  workspaceController.removeMember
);

module.exports = router;
