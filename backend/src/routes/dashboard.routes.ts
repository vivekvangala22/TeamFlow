import { Router } from 'express';
import {
  getDashboardStats, getRecentActivity, getUpcomingDeadlines,
  getMyTasks, getOverdueTasks, getAvailableUsers
} from '../controllers/dashboard.controller';
import { protect } from '../middleware/auth.middleware';

const router = Router();

router.get('/stats', protect, getDashboardStats);
router.get('/activity', protect, getRecentActivity);
router.get('/deadlines', protect, getUpcomingDeadlines);
router.get('/my-tasks', protect, getMyTasks);
router.get('/overdue', protect, getOverdueTasks);
router.get('/users', protect, getAvailableUsers);

export default router;
