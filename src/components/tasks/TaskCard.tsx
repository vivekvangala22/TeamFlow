import { Link } from 'react-router-dom';
import { Calendar, Paperclip, User } from 'lucide-react';
import { formatDate, isOverdue } from '../../lib/utils';
import type { Task } from '../../types';
import TaskBadge from '../shared/TaskBadge';

interface TaskCardProps {
  task: Task;
  showProject?: boolean;
}

export default function TaskCard({ task, showProject = true }: TaskCardProps) {
  const assigneeData = task.assignee as any;
  const projectData = task.project as any;
  const overdue = isOverdue(task.dueDate);

  return (
    <Link
      to={`/tasks/${task._id}`}
      className="block p-4 hover:bg-secondary-50 transition-colors"
    >
      <div className="flex items-start gap-4">
        <div className="flex-1 min-w-0">
          <div className="flex items-center gap-2 mb-1">
            <h3 className="font-medium text-secondary-900 truncate">{task.title}</h3>
            <TaskBadge priority={task.priority} />
          </div>

          {task.description && (
            <p className="text-sm text-secondary-600 line-clamp-2 mb-2">{task.description}</p>
          )}

          <div className="flex items-center gap-4 text-xs text-secondary-500">
            {showProject && projectData?.name && (
              <span className="truncate max-w-[150px]">{projectData.name}</span>
            )}
            {task.dueDate && (
              <span className={`flex items-center gap-1 ${overdue ? 'text-error-600' : ''}`}>
                <Calendar className="w-3 h-3" />
                {formatDate(task.dueDate)}
              </span>
            )}
            {task.attachments.length > 0 && (
              <span className="flex items-center gap-1">
                <Paperclip className="w-3 h-3" />
                {task.attachments.length}
              </span>
            )}
          </div>

          {task.labels.length > 0 && (
            <div className="flex items-center gap-1 mt-2 flex-wrap">
              {task.labels.slice(0, 3).map((label, i) => (
                <span
                  key={i}
                  className="px-2 py-0.5 text-xs bg-secondary-100 text-secondary-600 rounded-full"
                >
                  {label}
                </span>
              ))}
              {task.labels.length > 3 && (
                <span className="text-xs text-secondary-500">+{task.labels.length - 3}</span>
              )}
            </div>
          )}
        </div>

        <div className="flex items-center gap-3">
          <TaskBadge status={task.status} />
          {assigneeData ? (
            <div
              className="w-8 h-8 rounded-full bg-gradient-to-br from-primary-400 to-primary-600 flex items-center justify-center text-white text-xs font-medium"
              title={assigneeData.name}
            >
              {assigneeData.name?.charAt(0)?.toUpperCase()}
            </div>
          ) : (
            <div className="w-8 h-8 rounded-full bg-secondary-200 flex items-center justify-center text-secondary-400">
              <User className="w-4 h-4" />
            </div>
          )}
        </div>
      </div>
    </Link>
  );
}
