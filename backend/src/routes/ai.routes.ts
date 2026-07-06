import { Router } from 'express';
import { body } from 'express-validator';
import { chat, getSuggestions, clearHistory } from '../controllers/ai.controller';
import { protect } from '../middleware/auth.middleware';
import { validate } from '../middleware/validation.middleware';

const router = Router();

router.post('/chat', protect,
  validate([
    body('message').notEmpty().withMessage('Message is required')
  ]),
  chat
);

router.get('/suggestions', protect, getSuggestions);
router.delete('/history/:sessionId', protect, clearHistory);

export default router;
