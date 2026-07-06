import { Request, Response } from 'express';
import { Task, Project, User, Activity } from '../models';
import { AuthRequest } from '../middleware/auth.middleware';

export const getDashboardStats = async (req: AuthRequest, res: Response): Promise<void> => {
  try {
    // Get user's projects
    const projects = await Project.find({
      $or: [{ owner: req.userId }, { members: req.userId }]
    }).select('_id');

    const projectIds = projects.map(p => p._id);

    // Get task stats
    const totalTasks = await Task.countDocuments({ project: { $in: projectIds } });
    const completedTasks = await Task.countDocuments({
      project: { $in: projectIds },
      status: 'done'
    });
    const pendingTasks = await Task.countDocuments({
      project: { $in: projectIds },
      status: { $ne: 'done' }
    });
    const overdueTasks = await Task.countDocuments({
      project: { $in: projectIds },
      status: { $ne: 'done' },
      dueDate: { $lt: new Date() }
    });

    // Status distribution
    const statusDistribution = await Task.aggregate([
      { $match: { project: { $in: projectIds } } },
      { $group: { _id: '$status', count: { $sum: 1 } } },
      { $sort: { count: -1 } }
    ]);

    // Priority distribution
    const priorityDistribution = await Task.aggregate([
      { $match: { project: { $in: projectIds } } },
      { $group: { _id: '$priority', count: { $sum: 1 } } },
      { $sort: { count: -1 } }
    ]);

    // Weekly task completion trend
    const oneWeekAgo = new Date();
    oneWeekAgo.setDate(oneWeekAgo.getDate() - 7);

    const completionTrend = await Task.aggregate([
      {
        $match: {
          project: { $in: projectIds },
          status: 'done',
          updatedAt: { $gte: oneWeekAgo }
        }
      },
      {
        $group: {
          _id: {
            year: { $year: '$updatedAt' },
            month: { $month: '$updatedAt' },
            day: { $dayOfMonth: '$updatedAt' }
          },
          count: { $sum: 1 }
        }
      },
      { $sort: { '_id.year': 1, '_id.month': 1, '_id.day': 1 } }
    ]);

    res.json({
      success: true,
      data: {
        summary: {
          totalProjects: projects.length,
          totalTasks,
          completedTasks,
          pendingTasks,
          overdueTasks
        },
        statusDistribution,
        priorityDistribution,
        completionTrend
      }
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: 'Failed to fetch dashboard stats'
    });
  }
};

export const getRecentActivity = async (req: AuthRequest, res: Response): Promise<void> => {
  try {
    const projects = await Project.find({
      $or: [{ owner: req.userId }, { members: req.userId }]
    }).select('_id');

    const projectIds = projects.map(p => p._id);

    const activities = await Activity.find({ project: { $in: projectIds } })
      .populate('user', 'name email avatar')
      .populate('task', 'title')
      .populate('project', 'name')
      .sort({ createdAt: -1 })
      .limit(20);

    res.json({
      success: true,
      count: activities.length,
      data: activities
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: 'Failed to fetch recent activity'
    });
  }
};

export const getUpcomingDeadlines = async (req: AuthRequest, res: Response): Promise<void> => {
  try {
    const projects = await Project.find({
      $or: [{ owner: req.userId }, { members: req.userId }]
    }).select('_id');

    const projectIds = projects.map(p => p._id);

    const now = new Date();
    const weekLater = new Date();
    weekLater.setDate(weekLater.getDate() + 7);

    const tasks = await Task.find({
      project: { $in: projectIds },
      status: { $ne: 'done' },
      dueDate: { $gte: now, $lte: weekLater }
    })
      .populate('assignee', 'name email avatar')
      .populate('project', 'name')
      .sort({ dueDate: 1 });

    res.json({
      success: true,
      count: tasks.length,
      data: tasks
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: 'Failed to fetch upcoming deadlines'
    });
  }
};

export const getMyTasks = async (req: AuthRequest, res: Response): Promise<void> => {
  try {
    const tasks = await Task.find({
      assignee: req.userId,
      status: { $ne: 'done' }
    })
      .populate('project', 'name')
      .populate('assignee', 'name email avatar')
      .sort({ dueDate: 1, priority: -1 });

    res.json({
      success: true,
      count: tasks.length,
      data: tasks
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: 'Failed to fetch my tasks'
    });
  }
};

export const getOverdueTasks = async (req: AuthRequest, res: Response): Promise<void> => {
  try {
    const projects = await Project.find({
      $or: [{ owner: req.userId }, { members: req.userId }]
    }).select('_id');

    const projectIds = projects.map(p => p._id);

    const now = new Date();
    now.setHours(0, 0, 0, 0);

    const tasks = await Task.find({
      project: { $in: projectIds },
      status: { $ne: 'done' },
      dueDate: { $lt: now }
    })
      .populate('assignee', 'name email avatar')
      .populate('project', 'name')
      .sort({ dueDate: 1 });

    res.json({
      success: true,
      count: tasks.length,
      data: tasks
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: 'Failed to fetch overdue tasks'
    });
  }
};

export const getAvailableUsers = async (req: AuthRequest, res: Response): Promise<void> => {
  try {
    const users = await User.find({ isActive: true })
      .select('name email avatar role')
      .sort({ name: 1 });

    res.json({
      success: true,
      count: users.length,
      data: users
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: 'Failed to fetch users'
    });
  }
};
