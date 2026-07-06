import type { TaskStatus, TaskPriority } from '../../types';

interface StatusBadgeProps {
  status: TaskStatus;
}

interface PriorityBadgeProps {
  priority: TaskPriority;
}

const STATUS_STYLES: Record<TaskStatus, string> = {
  todo: 'badge-secondary',
  in_progress: 'badge-primary',
  review: 'badge-warning',
  done: 'badge-success',
};

const PRIORITY_STYLES: Record<TaskPriority, string> = {
  low: 'bg-success-100 text-success-700',
  medium: 'bg-secondary-100 text-secondary-700',
  high: 'bg-warning-100 text-warning-700',
  urgent: 'bg-error-100 text-error-700',
};

const STATUS_LABELS: Record<TaskStatus, string> = {
  todo: 'Todo',
  in_progress: 'In Progress',
  review: 'Review',
  done: 'Done',
};

const PRIORITY_LABELS: Record<TaskPriority, string> = {
  low: 'Low',
  medium: 'Medium',
  high: 'High',
  urgent: 'Urgent',
};

export function StatusBadge({ status }: StatusBadgeProps) {
  return (
    <span className={STATUS_STYLES[status]}>
      {STATUS_LABELS[status]}
    </span>
  );
}

export function PriorityBadge({ priority }: PriorityBadgeProps) {
  return (
    <span className={PRIORITY_STYLES[priority]}>
      {PRIORITY_LABELS[priority]}
    </span>
  );
}

interface TaskBadgeProps {
  status?: TaskStatus;
  priority?: TaskPriority;
  size?: 'sm' | 'md';
}

export default function TaskBadge({ status, priority, size = 'sm' }: TaskBadgeProps) {
  const sizeClasses = size === 'sm' ? 'text-xs px-2 py-0.5' : 'text-sm px-3 py-1';

  if (status) {
    return (
      <span className={`${STATUS_STYLES[status]} ${sizeClasses} inline-flex items-center font-medium rounded-full`}>
        {STATUS_LABELS[status]}
      </span>
    );
  }

  if (priority) {
    return (
      <span className={`${PRIORITY_STYLES[priority]} ${sizeClasses} inline-flex items-center font-medium rounded-full`}>
        {PRIORITY_LABELS[priority]}
      </span>
    );
  }

  return null;
}
