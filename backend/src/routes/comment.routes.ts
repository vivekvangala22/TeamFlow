import { Router } from 'express';
import { body } from 'express-validator';
import { getComments, createComment, updateComment, deleteComment } from '../controllers/comment.controller';
import { protect } from '../middleware/auth.middleware';
import { validate } from '../middleware/validation.middleware';

const router = Router();

router.get('/task/:taskId', protect, getComments);

router.post('/task/:taskId', protect,
  validate([
    body('content').notEmpty().withMessage('Comment content is required')
  ]),
  createComment
);

router.put('/:id', protect,
  validate([
    body('content').notEmpty().withMessage('Comment content is required')
  ]),
  updateComment
);

router.delete('/:id', protect, deleteComment);

export default router;
