import mongoose, { Document, Schema } from 'mongoose';
import bcrypt from 'bcryptjs';

export interface IUser extends Document {
  email: string;
  password: string;
  name: string;
  role: 'admin' | 'manager' | 'developer' | 'qa';
  avatar?: string;
  isActive: boolean;
  createdAt: Date;
  updatedAt: Date;
  comparePassword(candidatePassword: string): Promise<boolean>;
}

const userSchema = new Schema<IUser>(
  {
    email: {
      type: String,
      required: [true, 'Email is required'],
      unique: true,
      lowercase: true,
      trim: true,
      match: [/^\S+@\S+\.\S+$/, 'Please enter a valid email']
    },
    password: {
      type: String,
      required: [true, 'Password is required'],
      minlength: [6, 'Password must be at least 6 characters'],
      select: false
    },
    name: {
      type: String,
      required: [true, 'Name is required'],
      trim: true,
      maxlength: [50, 'Name cannot exceed 50 characters']
    },
    role: {
      type: String,
      enum: ['admin', 'manager', 'developer', 'qa'],
      default: 'developer'
    },
    avatar: {
      type: String,
      default: null
    },
    isActive: {
      type: Boolean,
      default: true
    }
  },
  {
    timestamps: true,
    toJSON: {
      transform: function(_doc: any, ret: any) {
        ret.password = undefined;
        return ret;
      }
    }
  }
);

userSchema.pre('save', async function(next) {
  if (!this.isModified('password')) return next();
  const salt = await bcrypt.genSalt(10);
  this.password = await bcrypt.hash(this.password, salt);
  next();
});

userSchema.methods.comparePassword = async function(candidatePassword: string): Promise<boolean> {
  return bcrypt.compare(candidatePassword, this.password);
};

export const User = mongoose.model<IUser>('User', userSchema);

// Project model
export interface IProject extends Document {
  name: string;
  description: string;
  owner: mongoose.Types.ObjectId;
  members: mongoose.Types.ObjectId[];
  status: 'active' | 'archived' | 'completed';
  startDate: Date;
  endDate?: Date;
  createdAt: Date;
  updatedAt: Date;
}

const projectSchema = new Schema<IProject>(
  {
    name: {
      type: String,
      required: [true, 'Project name is required'],
      trim: true,
      maxlength: [100, 'Project name cannot exceed 100 characters']
    },
    description: {
      type: String,
      required: [true, 'Description is required'],
      maxlength: [1000, 'Description cannot exceed 1000 characters']
    },
    owner: {
      type: Schema.Types.ObjectId,
      ref: 'User',
      required: true
    },
    members: [{
      type: Schema.Types.ObjectId,
      ref: 'User'
    }],
    status: {
      type: String,
      enum: ['active', 'archived', 'completed'],
      default: 'active'
    },
    startDate: {
      type: Date,
      default: Date.now
    },
    endDate: {
      type: Date,
      default: null
    }
  },
  {
    timestamps: true
  }
);

projectSchema.index({ owner: 1 });
projectSchema.index({ members: 1 });
projectSchema.index({ status: 1 });

export const Project = mongoose.model<IProject>('Project', projectSchema);

// Task model
export type TaskStatus = 'todo' | 'in_progress' | 'review' | 'done';
export type TaskPriority = 'low' | 'medium' | 'high' | 'urgent';

export interface IAttachment {
  name: string;
  url: string;
  type: string;
  size: number;
  uploadedBy: mongoose.Types.ObjectId;
  uploadedAt: Date;
}

export interface ITask extends Document {
  title: string;
  description: string;
  project: mongoose.Types.ObjectId;
  assignee?: mongoose.Types.ObjectId;
  reporter: mongoose.Types.ObjectId;
  status: TaskStatus;
  priority: TaskPriority;
  dueDate?: Date;
  labels: string[];
  dependencies: mongoose.Types.ObjectId[];
  attachments: IAttachment[];
  order: number;
  createdAt: Date;
  updatedAt: Date;
}

const attachmentSchema = new Schema<IAttachment>({
  name: { type: String, required: true },
  url: { type: String, required: true },
  type: { type: String, required: true },
  size: { type: Number, required: true },
  uploadedBy: { type: Schema.Types.ObjectId, ref: 'User', required: true },
  uploadedAt: { type: Date, default: Date.now }
});

const taskSchema = new Schema<ITask>(
  {
    title: {
      type: String,
      required: [true, 'Task title is required'],
      trim: true,
      maxlength: [200, 'Title cannot exceed 200 characters']
    },
    description: {
      type: String,
      default: '',
      maxlength: [5000, 'Description cannot exceed 5000 characters']
    },
    project: {
      type: Schema.Types.ObjectId,
      ref: 'Project',
      required: true
    },
    assignee: {
      type: Schema.Types.ObjectId,
      ref: 'User',
      default: null
    },
    reporter: {
      type: Schema.Types.ObjectId,
      ref: 'User',
      required: true
    },
    status: {
      type: String,
      enum: ['todo', 'in_progress', 'review', 'done'],
      default: 'todo'
    },
    priority: {
      type: String,
      enum: ['low', 'medium', 'high', 'urgent'],
      default: 'medium'
    },
    dueDate: {
      type: Date,
      default: null
    },
    labels: [{
      type: String,
      trim: true
    }],
    dependencies: [{
      type: Schema.Types.ObjectId,
      ref: 'Task'
    }],
    attachments: [attachmentSchema],
    order: {
      type: Number,
      default: 0
    }
  },
  {
    timestamps: true
  }
);

taskSchema.index({ project: 1, status: 1 });
taskSchema.index({ assignee: 1 });
taskSchema.index({ dueDate: 1 });

export const Task = mongoose.model<ITask>('Task', taskSchema);

// Comment model
export interface IComment extends Document {
  content: string;
  task: mongoose.Types.ObjectId;
  author: mongoose.Types.ObjectId;
  parentComment?: mongoose.Types.ObjectId;
  mentions: mongoose.Types.ObjectId[];
  createdAt: Date;
  updatedAt: Date;
}

const commentSchema = new Schema<IComment>(
  {
    content: {
      type: String,
      required: [true, 'Comment content is required'],
      maxlength: [2000, 'Comment cannot exceed 2000 characters']
    },
    task: {
      type: Schema.Types.ObjectId,
      ref: 'Task',
      required: true
    },
    author: {
      type: Schema.Types.ObjectId,
      ref: 'User',
      required: true
    },
    parentComment: {
      type: Schema.Types.ObjectId,
      ref: 'Comment',
      default: null
    },
    mentions: [{
      type: Schema.Types.ObjectId,
      ref: 'User'
    }]
  },
  {
    timestamps: true
  }
);

commentSchema.index({ task: 1 });
commentSchema.index({ parentComment: 1 });

export const Comment = mongoose.model<IComment>('Comment', commentSchema);

// Notification model
export type NotificationType = 'task_assigned' | 'task_completed' | 'task_comment' | 'due_date_reminder' | 'project_update';

export interface INotification extends Document {
  user: mongoose.Types.ObjectId;
  type: NotificationType;
  title: string;
  message: string;
  read: boolean;
  task?: mongoose.Types.ObjectId;
  project?: mongoose.Types.ObjectId;
  createdBy: mongoose.Types.ObjectId;
  createdAt: Date;
}

const notificationSchema = new Schema<INotification>(
  {
    user: {
      type: Schema.Types.ObjectId,
      ref: 'User',
      required: true
    },
    type: {
      type: String,
      enum: ['task_assigned', 'task_completed', 'task_comment', 'due_date_reminder', 'project_update'],
      required: true
    },
    title: {
      type: String,
      required: true,
      maxlength: [100, 'Title cannot exceed 100 characters']
    },
    message: {
      type: String,
      required: true,
      maxlength: [500, 'Message cannot exceed 500 characters']
    },
    read: {
      type: Boolean,
      default: false
    },
    task: {
      type: Schema.Types.ObjectId,
      ref: 'Task'
    },
    project: {
      type: Schema.Types.ObjectId,
      ref: 'Project'
    },
    createdBy: {
      type: Schema.Types.ObjectId,
      ref: 'User',
      required: true
    }
  },
  {
    timestamps: { createdAt: true, updatedAt: false }
  }
);

notificationSchema.index({ user: 1, read: 1 });
notificationSchema.index({ createdAt: 1 });

export const Notification = mongoose.model<INotification>('Notification', notificationSchema);

// Activity model
export type ActivityAction =
  | 'project_created' | 'project_updated' | 'project_archived' | 'project_deleted'
  | 'task_created' | 'task_updated' | 'task_deleted' | 'task_status_changed' | 'task_assigned' | 'task_completed'
  | 'comment_created' | 'comment_updated' | 'comment_deleted'
  | 'member_added' | 'member_removed'
  | 'attachment_uploaded' | 'attachment_deleted';

export interface IActivity extends Document {
  project: mongoose.Types.ObjectId;
  task?: mongoose.Types.ObjectId;
  user: mongoose.Types.ObjectId;
  action: ActivityAction;
  description: string;
  metadata?: Record<string, unknown>;
  createdAt: Date;
}

const activitySchema = new Schema<IActivity>(
  {
    project: {
      type: Schema.Types.ObjectId,
      ref: 'Project',
      required: true
    },
    task: {
      type: Schema.Types.ObjectId,
      ref: 'Task'
    },
    user: {
      type: Schema.Types.ObjectId,
      ref: 'User',
      required: true
    },
    action: {
      type: String,
      enum: [
        'project_created', 'project_updated', 'project_archived', 'project_deleted',
        'task_created', 'task_updated', 'task_deleted', 'task_status_changed', 'task_assigned', 'task_completed',
        'comment_created', 'comment_updated', 'comment_deleted',
        'member_added', 'member_removed',
        'attachment_uploaded', 'attachment_deleted'
      ],
      required: true
    },
    description: {
      type: String,
      required: true,
      maxlength: [500, 'Description cannot exceed 500 characters']
    },
    metadata: {
      type: Schema.Types.Mixed,
      default: {}
    }
  },
  {
    timestamps: { createdAt: true, updatedAt: false }
  }
);

activitySchema.index({ project: 1, createdAt: -1 });
activitySchema.index({ task: 1 });
activitySchema.index({ user: 1 });

export const Activity = mongoose.model<IActivity>('Activity', activitySchema);

// RCA Report model
export interface IRCAReport extends Document {
  project: mongoose.Types.ObjectId;
  task?: mongoose.Types.ObjectId;
  title: string;
  description: string;
  rootCause: string;
  impact: string;
  resolution: string;
  preventionMeasures: string[];
  createdBy: mongoose.Types.ObjectId;
  createdAt: Date;
  updatedAt: Date;
}

const rcaReportSchema = new Schema<IRCAReport>(
  {
    project: {
      type: Schema.Types.ObjectId,
      ref: 'Project',
      required: true
    },
    task: {
      type: Schema.Types.ObjectId,
      ref: 'Task'
    },
    title: {
      type: String,
      required: [true, 'Title is required'],
      maxlength: [200, 'Title cannot exceed 200 characters']
    },
    description: {
      type: String,
      required: [true, 'Description is required'],
      maxlength: [2000, 'Description cannot exceed 2000 characters']
    },
    rootCause: {
      type: String,
      required: [true, 'Root cause is required'],
      maxlength: [2000, 'Root cause cannot exceed 2000 characters']
    },
    impact: {
      type: String,
      required: [true, 'Impact is required'],
      maxlength: [1000, 'Impact cannot exceed 1000 characters']
    },
    resolution: {
      type: String,
      required: [true, 'Resolution is required'],
      maxlength: [2000, 'Resolution cannot exceed 2000 characters']
    },
    preventionMeasures: [{
      type: String,
      maxlength: [500, 'Each prevention measure cannot exceed 500 characters']
    }],
    createdBy: {
      type: Schema.Types.ObjectId,
      ref: 'User',
      required: true
    }
  },
  {
    timestamps: true
  }
);

rcaReportSchema.index({ project: 1 });
rcaReportSchema.index({ task: 1 });

export const RCAReport = mongoose.model<IRCAReport>('RCAReport', rcaReportSchema);
