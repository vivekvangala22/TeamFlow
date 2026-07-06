import { Router } from 'express';
import { getRecentActivity } from '../controllers/dashboard.controller';
import { protect } from '../middleware/auth.middleware';

const router = Router();

router.get('/', protect, getRecentActivity);

export default router;
