export interface User {
  id: string;
  email: string;
  name: string;
  role: 'admin' | 'manager' | 'developer' | 'qa';
  avatar: string | null;
}

export interface Project {
  _id: string;
  name: string;
  description: string;
  owner: User | string;
  members: (User | string)[];
  status: 'active' | 'archived' | 'completed';
  startDate: string;
  endDate: string | null;
  createdAt: string;
  updatedAt: string;
}

export type TaskStatus = 'todo' | 'in_progress' | 'review' | 'done';
export type TaskPriority = 'low' | 'medium' | 'high' | 'urgent';

export interface Attachment {
  _id: string;
  name: string;
  url: string;
  type: string;
  size: number;
  uploadedBy: User;
  uploadedAt: string;
}

export interface Task {
  _id: string;
  title: string;
  description: string;
  project: Project | string;
  assignee: User | null;
  reporter: User | string;
  status: TaskStatus;
  priority: TaskPriority;
  dueDate: string | null;
  labels: string[];
  dependencies: (Task | string)[];
  attachments: Attachment[];
  order: number;
  createdAt: string;
  updatedAt: string;
}

export interface Comment {
  _id: string;
  content: string;
  task: Task | string;
  author: User;
  parentComment: Comment | null;
  mentions: User[];
  createdAt: string;
  updatedAt: string;
}

export type NotificationType =
  | 'task_assigned'
  | 'task_completed'
  | 'task_comment'
  | 'due_date_reminder'
  | 'project_update';

export interface Notification {
  _id: string;
  user: User | string;
  type: NotificationType;
  title: string;
  message: string;
  read: boolean;
  task: Task | string | null;
  project: Project | string | null;
  createdBy: User | string;
  createdAt: string;
}

export type ActivityAction =
  | 'project_created' | 'project_updated' | 'project_archived' | 'project_deleted'
  | 'task_created' | 'task_updated' | 'task_deleted' | 'task_status_changed' | 'task_assigned' | 'task_completed'
  | 'comment_created' | 'comment_updated' | 'comment_deleted'
  | 'member_added' | 'member_removed'
  | 'attachment_uploaded' | 'attachment_deleted';

export interface Activity {
  _id: string;
  project: Project | string;
  task: Task | string | null;
  user: User;
  action: ActivityAction;
  description: string;
  metadata: Record<string, unknown>;
  createdAt: string;
}

export interface RCAReport {
  _id: string;
  project: Project | string;
  task: Task | string | null;
  title: string;
  description: string;
  rootCause: string;
  impact: string;
  resolution: string;
  preventionMeasures: string[];
  createdBy: User | string;
  createdAt: string;
  updatedAt: string;
}

export interface DashboardStats {
  summary: {
    totalProjects: number;
    totalTasks: number;
    completedTasks: number;
    pendingTasks: number;
    overdueTasks: number;
  };
  statusDistribution: { _id: string; count: number }[];
  priorityDistribution: { _id: string; count: number }[];
  completionTrend: {
    _id: { year: number; month: number; day: number };
    count: number;
  }[];
}

export interface ApiResponse<T> {
  success: boolean;
  data?: T;
  message?: string;
  count?: number;
  errors?: string[];
}
