const express = require('express');
const { body } = require('express-validator');
const commentController = require('../controllers/commentController');
const { protect } = require('../middleware/auth');
const { validateRequest } = require('../middleware/errorHandler');

const router = express.Router();

router.use(protect);

router.get('/task/:taskId', commentController.getComments);
router.post(
  '/task/:taskId',
  [body('body').trim().notEmpty().withMessage('Comment cannot be empty.'), validateRequest],
  commentController.createComment
);
router.delete('/:commentId', commentController.deleteComment);

module.exports = router;
