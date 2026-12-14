const express = require('express');
const { body } = require('express-validator');
const taskController = require('../controllers/taskController');
const { protect } = require('../middleware/auth');
const { validateRequest } = require('../middleware/errorHandler');

const router = express.Router();

router.use(protect);

router.get('/', taskController.getTasks);

router.post(
  '/',
  [
    body('projectId').notEmpty().withMessage('Project is required.'),
    body('title').trim().isLength({ min: 2 }).withMessage('Task title must be at least 2 characters.'),
    validateRequest,
  ],
  taskController.createTask
);

router.get('/:id', taskController.getTaskById);
router.patch('/:id', taskController.updateTask);
router.patch('/:id/move', taskController.moveTask);
router.delete('/:id', taskController.deleteTask);

router.post(
  '/:id/checklist',
  [body('text').trim().notEmpty().withMessage('Checklist item text is required.'), validateRequest],
  taskController.addChecklistItem
);
router.patch('/:id/checklist/:itemId', taskController.toggleChecklistItem);
router.delete('/:id/checklist/:itemId', taskController.deleteChecklistItem);

module.exports = router;
