import { Request, Response } from 'express';
import { Comment, Task, Project, Activity, Notification } from '../models';
import { AuthRequest } from '../middleware/auth.middleware';

export const getComments = async (req: AuthRequest, res: Response): Promise<void> => {
  try {
    const { taskId } = req.params;

    const task = await Task.findById(taskId);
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

    const comments = await Comment.find({ task: taskId })
      .populate('author', 'name email avatar')
      .populate('mentions', 'name email')
      .sort({ createdAt: 1 });

    res.json({
      success: true,
      count: comments.length,
      data: comments
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: 'Failed to fetch comments'
    });
  }
};

export const createComment = async (req: AuthRequest, res: Response): Promise<void> => {
  try {
    const { taskId } = req.params;
    const { content, parentComment, mentions } = req.body;

    const task = await Task.findById(taskId);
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

    const comment = await Comment.create({
      content,
      task: taskId,
      author: req.userId,
      parentComment: parentComment || null,
      mentions: mentions || []
    });

    await Activity.create({
      project: task.project,
      task: task._id,
      user: req.userId,
      action: 'comment_created',
      description: `Comment added to task "${task.title}"`
    });

    // Notify task assignee and reporter
    const notifyUsers = new Set<string>();
    if (task.assignee) notifyUsers.add(task.assignee.toString());
    if (task.reporter) notifyUsers.add(task.reporter.toString());
    notifyUsers.delete(req.userId!);

    for (const userId of notifyUsers) {
      await Notification.create({
        user: userId,
        type: 'task_comment',
        title: 'New Comment',
        message: `New comment on task "${task.title}"`,
        task: task._id,
        project: task.project,
        createdBy: req.userId
      });
    }

    // Notify mentioned users
    if (mentions && mentions.length > 0) {
      for (const mentionedUser of mentions) {
        if (mentionedUser !== req.userId) {
          await Notification.create({
            user: mentionedUser,
            type: 'task_comment',
            title: 'You were mentioned',
            message: `You were mentioned in a comment on "${task.title}"`,
            task: task._id,
            project: task.project,
            createdBy: req.userId
          });
        }
      }
    }

    const populatedComment = await Comment.findById(comment._id)
      .populate('author', 'name email avatar')
      .populate('mentions', 'name email');

    res.status(201).json({
      success: true,
      data: populatedComment
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: 'Failed to create comment'
    });
  }
};

export const updateComment = async (req: AuthRequest, res: Response): Promise<void> => {
  try {
    const { id } = req.params;
    const { content, mentions } = req.body;

    const comment = await Comment.findById(id);

    if (!comment) {
      res.status(404).json({ success: false, message: 'Comment not found' });
      return;
    }

    if (comment.author.toString() !== req.userId) {
      res.status(403).json({ success: false, message: 'Not authorized' });
      return;
    }

    comment.content = content;
    if (mentions) comment.mentions = mentions;
    await comment.save();

    await Activity.create({
      project: comment.task,
      user: req.userId,
      action: 'comment_updated',
      description: 'Comment updated'
    });

    const updatedComment = await Comment.findById(comment._id)
      .populate('author', 'name email avatar')
      .populate('mentions', 'name email');

    res.json({
      success: true,
      data: updatedComment
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: 'Failed to update comment'
    });
  }
};

export const deleteComment = async (req: AuthRequest, res: Response): Promise<void> => {
  try {
    const { id } = req.params;

    const comment = await Comment.findById(id);

    if (!comment) {
      res.status(404).json({ success: false, message: 'Comment not found' });
      return;
    }

    if (comment.author.toString() !== req.userId) {
      res.status(403).json({ success: false, message: 'Not authorized' });
      return;
    }

    await Activity.create({
      project: comment.task,
      user: req.userId,
      action: 'comment_deleted',
      description: 'Comment deleted'
    });

    await comment.deleteOne();

    res.json({
      success: true,
      message: 'Comment deleted successfully'
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: 'Failed to delete comment'
    });
  }
};
