import { Request, Response } from 'express';
import { Task, Project, Activity, Notification, ITask } from '../models';
import { AuthRequest } from '../middleware/auth.middleware';

export const getTasks = async (req: AuthRequest, res: Response): Promise<void> => {
  try {
    const { projectId, status, priority, assignee, search } = req.query;
    const query: any = {};

    if (projectId) query.project = projectId;
    if (status) query.status = status;
    if (priority) query.priority = priority;
    if (assignee) query.assignee = assignee;

    if (search) {
      query.$or = [
        { title: { $regex: search, $options: 'i' } },
        { description: { $regex: search, $options: 'i' } }
      ];
    }

    // Filter by project access
    if (projectId) {
      const project = await Project.findById(projectId);
      if (!project) {
        res.status(404).json({ success: false, message: 'Project not found' });
        return;
      }

      const isMember = project.members.some((m: any) => m.toString() === req.userId) ||
        project.owner.toString() === req.userId;

      if (!isMember) {
        res.status(403).json({ success: false, message: 'Not authorized' });
        return;
      }
    } else {
      // Get all tasks from projects user is member of
      const userProjects = await Project.find({
        $or: [{ owner: req.userId }, { members: req.userId }]
      }).select('_id');
      query.project = { $in: userProjects.map(p => p._id) };
    }

    const tasks = await Task.find(query)
      .populate('assignee', 'name email avatar')
      .populate('reporter', 'name email avatar')
      .populate('project', 'name')
      .populate('dependencies', 'title status')
      .sort({ order: 1, createdAt: -1 });

    res.json({
      success: true,
      count: tasks.length,
      data: tasks
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: 'Failed to fetch tasks'
    });
  }
};

export const getTaskById = async (req: AuthRequest, res: Response): Promise<void> => {
  try {
    const task = await Task.findById(req.params.id)
      .populate('assignee', 'name email avatar')
      .populate('reporter', 'name email avatar')
      .populate('project', 'name description')
      .populate('dependencies', 'title status priority')
      .populate('attachments.uploadedBy', 'name');

    if (!task) {
      res.status(404).json({
        success: false,
        message: 'Task not found'
      });
      return;
    }

    // Check project access
    const project = await Project.findById(task.project._id);
    if (!project) {
      res.status(404).json({ success: false, message: 'Project not found' });
      return;
    }

    const isMember = project.members.some((m: any) => m.toString() === req.userId) ||
      project.owner.toString() === req.userId;

    if (!isMember) {
      res.status(403).json({ success: false, message: 'Not authorized' });
      return;
    }

    res.json({
      success: true,
      data: task
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: 'Failed to fetch task'
    });
  }
};

export const createTask = async (req: AuthRequest, res: Response): Promise<void> => {
  try {
    const { title, description, project, assignee, priority, dueDate, labels, dependencies } = req.body;

    // Verify project access
    const projectDoc = await Project.findById(project);
    if (!projectDoc) {
      res.status(404).json({ success: false, message: 'Project not found' });
      return;
    }

    const isMember = projectDoc.members.some((m: any) => m.toString() === req.userId) ||
      projectDoc.owner.toString() === req.userId;

    if (!isMember) {
      res.status(403).json({ success: false, message: 'Not authorized' });
      return;
    }

    // Get max order for project
    const maxOrderTask = await Task.findOne({ project }).sort({ order: -1 });
    const order = maxOrderTask ? maxOrderTask.order + 1 : 0;

    const task = await Task.create({
      title,
      description: description || '',
      project,
      assignee: assignee || null,
      reporter: req.userId,
      priority: priority || 'medium',
      dueDate: dueDate || null,
      labels: labels || [],
      dependencies: dependencies || [],
      order
    });

    // Check dependencies
    if (dependencies && dependencies.length > 0) {
      const blockedTasks = await Task.find({
        _id: { $in: dependencies },
        status: { $ne: 'done' }
      });

      if (blockedTasks.length > 0) {
        task.status = 'todo' as any;
        await task.save();
      }
    }

    await Activity.create({
      project,
      task: task._id,
      user: req.userId,
      action: 'task_created',
      description: `Task "${title}" created`
    });

    // Send notification if assigned
    if (assignee && assignee !== req.userId) {
      await Notification.create({
        user: assignee,
        type: 'task_assigned',
        title: 'New Task Assigned',
        message: `You have been assigned to "${title}"`,
        task: task._id,
        project,
        createdBy: req.userId
      });
    }

    const populatedTask = await Task.findById(task._id)
      .populate('assignee', 'name email avatar')
      .populate('reporter', 'name email avatar')
      .populate('project', 'name');

    res.status(201).json({
      success: true,
      data: populatedTask
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: 'Failed to create task'
    });
  }
};

export const updateTask = async (req: AuthRequest, res: Response): Promise<void> => {
  try {
    const task = await Task.findById(req.params.id);

    if (!task) {
      res.status(404).json({ success: false, message: 'Task not found' });
      return;
    }

    const project = await Project.findById(task.project);
    if (!project) {
      res.status(404).json({ success: false, message: 'Project not found' });
      return;
    }

    const isMember = project.members.some((m: any) => m.toString() === req.userId) ||
      project.owner.toString() === req.userId;

    if (!isMember) {
      res.status(403).json({ success: false, message: 'Not authorized' });
      return;
    }

    const { title, description, status, priority, dueDate, labels, assignee, dependencies } = req.body;
    const oldStatus = task.status;

    // Check dependencies before status change
    if (status && status !== task.status && status !== 'done') {
      const pendingDeps = task.dependencies.filter(async (depId: any) => {
        const dep = await Task.findById(depId);
        return dep && dep.status !== 'done';
      });

      if (pendingDeps.length > 0) {
        res.status(400).json({
          success: false,
          message: 'Cannot change status - dependencies not completed'
        });
        return;
      }
    }

    if (title !== undefined) task.title = title;
    if (description !== undefined) task.description = description;
    if (status !== undefined) task.status = status as ITask['status'];
    if (priority !== undefined) task.priority = priority as ITask['priority'];
    if (dueDate !== undefined) task.dueDate = dueDate;
    if (labels !== undefined) task.labels = labels;
    if (assignee !== undefined) task.assignee = assignee;
    if (dependencies !== undefined) task.dependencies = dependencies;

    await task.save();

    // Log activity
    if (status && status !== oldStatus) {
      await Activity.create({
        project: task.project,
        task: task._id,
        user: req.userId,
        action: 'task_status_changed',
        description: `Task "${task.title}" moved from ${oldStatus} to ${status}`,
        metadata: { oldStatus, newStatus: status }
      });

      if (status === 'done') {
        await Activity.create({
          project: task.project,
          task: task._id,
          user: req.userId,
          action: 'task_completed',
          description: `Task "${task.title}" completed`
        });

        // Notify reporter
        if (task.reporter.toString() !== req.userId) {
          await Notification.create({
            user: task.reporter,
            type: 'task_completed',
            title: 'Task Completed',
            message: `Task "${task.title}" has been completed`,
            task: task._id,
            project: task.project,
            createdBy: req.userId
          });
        }
      }
    } else {
      await Activity.create({
        project: task.project,
        task: task._id,
        user: req.userId,
        action: 'task_updated',
        description: `Task "${task.title}" updated`
      });
    }

    const updatedTask = await Task.findById(task._id)
      .populate('assignee', 'name email avatar')
      .populate('reporter', 'name email avatar')
      .populate('project', 'name')
      .populate('dependencies', 'title status');

    res.json({
      success: true,
      data: updatedTask
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: 'Failed to update task'
    });
  }
};

export const deleteTask = async (req: AuthRequest, res: Response): Promise<void> => {
  try {
    const task = await Task.findById(req.params.id);

    if (!task) {
      res.status(404).json({ success: false, message: 'Task not found' });
      return;
    }

    const project = await Project.findById(task.project);
    if (!project) {
      res.status(404).json({ success: false, message: 'Project not found' });
      return;
    }

    if (project.owner.toString() !== req.userId && task.reporter.toString() !== req.userId) {
      res.status(403).json({ success: false, message: 'Not authorized' });
      return;
    }

    await Activity.create({
      project: task.project,
      task: task._id,
      user: req.userId,
      action: 'task_deleted',
      description: `Task "${task.title}" deleted`
    });

    await task.deleteOne();

    res.json({
      success: true,
      message: 'Task deleted successfully'
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: 'Failed to delete task'
    });
  }
};

export const uploadAttachment = async (req: AuthRequest, res: Response): Promise<void> => {
  try {
    const task = await Task.findById(req.params.id);

    if (!task) {
      res.status(404).json({ success: false, message: 'Task not found' });
      return;
    }

    if (!req.file) {
      res.status(400).json({ success: false, message: 'No file uploaded' });
      return;
    }

    const attachment = {
      name: req.file.originalname,
      url: (req.file as any).path || `/uploads/${req.file.filename}`,
      type: req.file.mimetype,
      size: req.file.size,
      uploadedBy: req.userId as any
    };

    task.attachments.push(attachment as any);
    await task.save();

    await Activity.create({
      project: task.project,
      task: task._id,
      user: req.userId,
      action: 'attachment_uploaded',
      description: `Attachment "${req.file.originalname}" uploaded`
    });

    res.json({
      success: true,
      data: task.attachments[task.attachments.length - 1]
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: 'Failed to upload attachment'
    });
  }
};

export const deleteAttachment = async (req: AuthRequest, res: Response): Promise<void> => {
  try {
    const { attachmentId } = req.params;
    const task = await Task.findById(req.params.id);

    if (!task) {
      res.status(404).json({ success: false, message: 'Task not found' });
      return;
    }

    const attachment = task.attachments.find((a: any) => a._id.toString() === attachmentId);
    if (!attachment) {
      res.status(404).json({ success: false, message: 'Attachment not found' });
      return;
    }

    task.attachments = task.attachments.filter((a: any) => a._id.toString() !== attachmentId);
    await task.save();

    await Activity.create({
      project: task.project,
      task: task._id,
      user: req.userId,
      action: 'attachment_deleted',
      description: `Attachment "${(attachment as any).name}" deleted`
    });

    res.json({
      success: true,
      message: 'Attachment deleted successfully'
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: 'Failed to delete attachment'
    });
  }
};

export const updateTaskOrder = async (req: AuthRequest, res: Response): Promise<void> => {
  try {
    const { tasks } = req.body;

    for (const taskUpdate of tasks) {
      await Task.findByIdAndUpdate(taskUpdate.id, {
        order: taskUpdate.order,
        status: taskUpdate.status
      });
    }

    res.json({
      success: true,
      message: 'Task order updated'
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: 'Failed to update task order'
    });
  }
};
