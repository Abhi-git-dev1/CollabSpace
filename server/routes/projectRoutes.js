const express = require('express');
const { body } = require('express-validator');
const projectController = require('../controllers/projectController');
const { protect } = require('../middleware/auth');
const { validateRequest } = require('../middleware/errorHandler');

const router = express.Router();

router.use(protect);

router.get('/', projectController.getProjects);

router.post(
  '/',
  [
    body('workspaceId').notEmpty().withMessage('Workspace is required.'),
    body('name').trim().isLength({ min: 2 }).withMessage('Project name is required.'),
    validateRequest,
  ],
  projectController.createProject
);

router.get('/:id', projectController.getProjectById);
router.patch('/:id', projectController.updateProject);
router.put('/:id/columns', projectController.updateColumns);
router.delete('/:id', projectController.deleteProject);

module.exports = router;
