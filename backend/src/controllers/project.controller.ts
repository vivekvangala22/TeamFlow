import { Request, Response } from 'express';
import { Project, User, Activity } from '../models';
import { AuthRequest } from '../middleware/auth.middleware';

export const getProjects = async (req: AuthRequest, res: Response): Promise<void> => {
  try {
    const { status } = req.query;
    const query: any = {
      $or: [
        { owner: req.userId },
        { members: req.userId }
      ]
    };

    if (status) query.status = status;

    const projects = await Project.find(query)
      .populate('owner', 'name email avatar')
      .populate('members', 'name email avatar')
      .sort({ createdAt: -1 });

    res.json({
      success: true,
      count: projects.length,
      data: projects
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: 'Failed to fetch projects'
    });
  }
};

export const getProjectById = async (req: AuthRequest, res: Response): Promise<void> => {
  try {
    const project = await Project.findById(req.params.id)
      .populate('owner', 'name email avatar')
      .populate('members', 'name email avatar');

    if (!project) {
      res.status(404).json({
        success: false,
        message: 'Project not found'
      });
      return;
    }

    const isMember = project.members.some((m: any) => m._id.toString() === req.userId) ||
      project.owner._id.toString() === req.userId;

    if (!isMember) {
      res.status(403).json({
        success: false,
        message: 'Not authorized to access this project'
      });
      return;
    }

    res.json({
      success: true,
      data: project
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: 'Failed to fetch project'
    });
  }
};

export const createProject = async (req: AuthRequest, res: Response): Promise<void> => {
  try {
    const { name, description, members, startDate, endDate } = req.body;

    const project = await Project.create({
      name,
      description,
      owner: req.userId,
      members: members || [],
      startDate,
      endDate
    });

    // Add owner to members
    project.members.push(req.userId as any);
    await project.save();

    await Activity.create({
      project: project._id,
      user: req.userId,
      action: 'project_created',
      description: `Project "${name}" created`
    });

    const populatedProject = await Project.findById(project._id)
      .populate('owner', 'name email avatar')
      .populate('members', 'name email avatar');

    res.status(201).json({
      success: true,
      data: populatedProject
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: 'Failed to create project'
    });
  }
};

export const updateProject = async (req: AuthRequest, res: Response): Promise<void> => {
  try {
    const { name, description, status, members, endDate } = req.body;
    const project = await Project.findById(req.params.id);

    if (!project) {
      res.status(404).json({
        success: false,
        message: 'Project not found'
      });
      return;
    }

    if (project.owner.toString() !== req.userId) {
      res.status(403).json({
        success: false,
        message: 'Only project owner can update'
      });
      return;
    }

    if (name !== undefined) project.name = name;
    if (description !== undefined) project.description = description;
    if (status !== undefined) project.status = status;
    if (members !== undefined) project.members = members as any[];
    if (endDate !== undefined) project.endDate = endDate;

    await project.save();

    await Activity.create({
      project: project._id,
      user: req.userId,
      action: 'project_updated',
      description: `Project "${project.name}" updated`
    });

    const updatedProject = await Project.findById(project._id)
      .populate('owner', 'name email avatar')
      .populate('members', 'name email avatar');

    res.json({
      success: true,
      data: updatedProject
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: 'Failed to update project'
    });
  }
};

export const deleteProject = async (req: AuthRequest, res: Response): Promise<void> => {
  try {
    const project = await Project.findById(req.params.id);

    if (!project) {
      res.status(404).json({
        success: false,
        message: 'Project not found'
      });
      return;
    }

    const user = await User.findById(req.userId);
    if (user?.role !== 'admin' && project.owner.toString() !== req.userId) {
      res.status(403).json({
        success: false,
        message: 'Only admins or project owners can delete'
      });
      return;
    }

    await Activity.create({
      project: project._id,
      user: req.userId,
      action: 'project_deleted',
      description: `Project "${project.name}" deleted`
    });

    await project.deleteOne();

    res.json({
      success: true,
      message: 'Project deleted successfully'
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: 'Failed to delete project'
    });
  }
};

export const archiveProject = async (req: AuthRequest, res: Response): Promise<void> => {
  try {
    const project = await Project.findById(req.params.id);

    if (!project) {
      res.status(404).json({
        success: false,
        message: 'Project not found'
      });
      return;
    }

    if (project.owner.toString() !== req.userId) {
      res.status(403).json({
        success: false,
        message: 'Only project owner can archive'
      });
      return;
    }

    project.status = 'archived';
    await project.save();

    await Activity.create({
      project: project._id,
      user: req.userId,
      action: 'project_archived',
      description: `Project "${project.name}" archived`
    });

    res.json({
      success: true,
      message: 'Project archived successfully'
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: 'Failed to archive project'
    });
  }
};

export const addMember = async (req: AuthRequest, res: Response): Promise<void> => {
  try {
    const { userId } = req.body;
    const project = await Project.findById(req.params.id);

    if (!project) {
      res.status(404).json({
        success: false,
        message: 'Project not found'
      });
      return;
    }

    if (project.owner.toString() !== req.userId) {
      res.status(403).json({
        success: false,
        message: 'Only project owner can add members'
      });
      return;
    }

    const memberToAdd = await User.findById(userId);
    if (!memberToAdd) {
      res.status(404).json({
        success: false,
        message: 'User not found'
      });
      return;
    }

    // Add userId as ObjectId to members array
    project.members.push(userId as any);
    await project.save();

    await Activity.create({
      project: project._id,
      user: req.userId,
      action: 'member_added',
      description: `Member "${memberToAdd.name}" added to project`,
      metadata: { addedUser: userId }
    });

    const updatedProject = await Project.findById(project._id)
      .populate('owner', 'name email avatar')
      .populate('members', 'name email avatar');

    res.json({
      success: true,
      data: updatedProject
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: 'Failed to add member'
    });
  }
};

export const removeMember = async (req: AuthRequest, res: Response): Promise<void> => {
  try {
    const { userId } = req.params;
    const project = await Project.findById(req.params.id);

    if (!project) {
      res.status(404).json({
        success: false,
        message: 'Project not found'
      });
      return;
    }

    if (project.owner.toString() !== req.userId) {
      res.status(403).json({
        success: false,
        message: 'Only project owner can remove members'
      });
      return;
    }

    project.members = project.members.filter((m: any) => m.toString() !== userId);
    await project.save();

    await Activity.create({
      project: project._id,
      user: req.userId,
      action: 'member_removed',
      description: 'Member removed from project',
      metadata: { removedUser: userId }
    });

    res.json({
      success: true,
      message: 'Member removed successfully'
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: 'Failed to remove member'
    });
  }
};
