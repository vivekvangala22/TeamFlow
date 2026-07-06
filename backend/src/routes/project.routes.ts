import { Router } from 'express';
import { body, param } from 'express-validator';
import {
  getProjects, getProjectById, createProject, updateProject,
  deleteProject, archiveProject, addMember, removeMember
} from '../controllers/project.controller';
import { protect, authorize } from '../middleware/auth.middleware';
import { validate } from '../middleware/validation.middleware';

const router = Router();

router.get('/', protect, getProjects);
router.get('/:id', protect, getProjectById);

router.post('/', protect,
  validate([
    body('name').notEmpty().withMessage('Project name is required'),
    body('description').notEmpty().withMessage('Description is required')
  ]),
  createProject
);

router.put('/:id', protect,
  validate([
    body('name').optional().notEmpty().withMessage('Project name cannot be empty')
  ]),
  updateProject
);

router.delete('/:id', protect, deleteProject);
router.patch('/:id/archive', protect, archiveProject);

router.post('/:id/members', protect,
  validate([
    body('userId').notEmpty().withMessage('User ID is required')
  ]),
  addMember
);

router.delete('/:id/members/:userId', protect, removeMember);

export default router;
