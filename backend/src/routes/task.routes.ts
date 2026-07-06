import { Router } from 'express';
import { body } from 'express-validator';
import {
  getTasks, getTaskById, createTask, updateTask, deleteTask,
  uploadAttachment, deleteAttachment, updateTaskOrder
} from '../controllers/task.controller';
import { protect } from '../middleware/auth.middleware';
import { validate } from '../middleware/validation.middleware';
import multer from 'multer';

const storage = multer.memoryStorage();
const upload = multer({
  storage,
  limits: { fileSize: 10 * 1024 * 1024 }, // 10MB
  fileFilter: (_req, file, cb) => {
    const allowedTypes = ['image/jpeg', 'image/png', 'image/gif', 'application/pdf',
      'application/msword', 'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
      'text/plain', 'application/vnd.ms-excel',
      'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet'];
    if (allowedTypes.includes(file.mimetype)) {
      cb(null, true);
    } else {
      cb(new Error('Invalid file type'));
    }
  }
});

const router = Router();

router.get('/', protect, getTasks);
router.get('/:id', protect, getTaskById);

router.post('/', protect,
  validate([
    body('title').notEmpty().withMessage('Task title is required'),
    body('project').notEmpty().withMessage('Project ID is required')
  ]),
  createTask
);

router.put('/:id', protect, updateTask);
router.delete('/:id', protect, deleteTask);

router.post('/:id/attachments', protect, upload.single('file'), uploadAttachment);
router.delete('/:id/attachments/:attachmentId', protect, deleteAttachment);

router.put('/order', protect, updateTaskOrder);

export default router;
