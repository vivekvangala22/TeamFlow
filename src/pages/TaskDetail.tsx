import { useState, useEffect } from 'react';
import { useParams, Link, useNavigate } from 'react-router-dom';
import {
  ArrowLeft,
  Calendar,
  Edit2,
  Trash2,
  Paperclip,
  Download,
  Send,
} from 'lucide-react';
import toast from 'react-hot-toast';
import { tasksApi, commentsApi } from '../lib/api';
import { formatDate, formatDistanceToNow, isOverdue } from '../lib/utils';
import { useAuthStore } from '../stores/authStore';
import type { Task, Comment as CommentType } from '../types';
import TaskBadge from '../components/shared/TaskBadge';
import Modal from '../components/shared/Modal';

export default function TaskDetail() {
  const { id } = useParams<{ id: string }>();
  const { user } = useAuthStore();
  const navigate = useNavigate();
  const [task, setTask] = useState<Task | null>(null);
  const [comments, setComments] = useState<CommentType[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [showEditModal, setShowEditModal] = useState(false);
  const [newComment, setNewComment] = useState('');
  const [isSubmitting, setIsSubmitting] = useState(false);

  useEffect(() => {
    if (id) fetchTaskData();
  }, [id]);

  async function fetchTaskData() {
    setIsLoading(true);
    try {
      const [taskRes, commentsRes] = await Promise.all([
        tasksApi.getById(id!),
        commentsApi.getByTask(id!),
      ]);
      setTask(taskRes.data.data);
      setComments(commentsRes.data.data);
    } catch (error) {
      console.error('Failed to fetch task:', error);
      toast.error('Failed to load task');
    } finally {
      setIsLoading(false);
    }
  }

  async function handleStatusChange(status: string) {
    if (!task) return;
    try {
      await tasksApi.update(task._id, { status });
      toast.success('Status updated');
      fetchTaskData();
    } catch (error) {
      toast.error('Failed to update status');
    }
  }

  async function handleDelete() {
    if (!task || !confirm('Are you sure you want to delete this task?')) return;
    try {
      await tasksApi.delete(task._id);
      toast.success('Task deleted');
      navigate('/tasks');
    } catch (error) {
      toast.error('Failed to delete task');
    }
  }

  async function handleAddComment(e: React.FormEvent) {
    e.preventDefault();
    if (!newComment.trim() || !task) return;

    setIsSubmitting(true);
    try {
      await commentsApi.create(task._id, { content: newComment.trim() });
      setNewComment('');
      fetchTaskData();
    } catch (error) {
      toast.error('Failed to add comment');
    } finally {
      setIsSubmitting(false);
    }
  }

  async function handleDeleteComment(commentId: string) {
    try {
      await commentsApi.delete(commentId);
      toast.success('Comment deleted');
      fetchTaskData();
    } catch (error) {
      toast.error('Failed to delete comment');
    }
  }

  async function handleFileUpload(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    if (!file || !task) return;

    try {
      await tasksApi.uploadAttachment(task._id, file);
      toast.success('File uploaded');
      fetchTaskData();
    } catch (error) {
      toast.error('Failed to upload file');
    }
  }

  if (isLoading) {
    return (
      <div className="flex items-center justify-center h-64">
        <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-primary-600"></div>
      </div>
    );
  }

  if (!task) {
    return (
      <div className="text-center py-12">
        <h2 className="text-xl font-semibold text-secondary-900">Task not found</h2>
        <Link to="/tasks" className="text-primary-600 mt-2 inline-block">
          Back to tasks
        </Link>
      </div>
    );
  }

  const assigneeData = task.assignee as any;
  const reporterData = task.reporter as any;
  const projectData = task.project as any;
  const overdue = isOverdue(task.dueDate);

  return (
    <div className="max-w-4xl mx-auto space-y-6">
      {/* Header */}
      <div className="flex items-center gap-4">
        <Link
          to="/tasks"
          className="p-2 rounded-lg hover:bg-secondary-100 text-secondary-600"
        >
          <ArrowLeft className="w-5 h-5" />
        </Link>
        <div className="flex-1 min-w-0">
          <div className="flex items-center gap-2 mb-1">
            <h1 className="text-2xl font-bold text-secondary-900 truncate">{task.title}</h1>
            <TaskBadge status={task.status} />
          </div>
          <p className="text-sm text-secondary-600">
            In <Link to={`/projects/${projectData?._id || projectData}`} className="text-primary-600 hover:underline">{projectData?.name || 'Project'}</Link>
          </p>
        </div>
        <div className="flex items-center gap-2">
          <button
            onClick={() => setShowEditModal(true)}
            className="btn-ghost btn-sm"
          >
            <Edit2 className="w-4 h-4" />
          </button>
          <button
            onClick={handleDelete}
            className="btn-ghost btn-sm text-error-600"
          >
            <Trash2 className="w-4 h-4" />
          </button>
        </div>
      </div>

      {/* Content */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Main content */}
        <div className="lg:col-span-2 space-y-6">
          {/* Description */}
          <div className="card p-6">
            <h2 className="text-lg font-semibold text-secondary-900 mb-4">Description</h2>
            {task.description ? (
              <div className="prose prose-secondary max-w-none">
                <p className="whitespace-pre-wrap text-secondary-700">{task.description}</p>
              </div>
            ) : (
              <p className="text-secondary-500 italic">No description provided</p>
            )}
          </div>

          {/* Attachments */}
          <div className="card p-6">
            <div className="flex items-center justify-between mb-4">
              <h2 className="text-lg font-semibold text-secondary-900">Attachments</h2>
              <label className="btn-secondary btn-sm cursor-pointer">
                <Paperclip className="w-4 h-4" />
                Upload
                <input
                  type="file"
                  className="hidden"
                  onChange={handleFileUpload}
                  accept="image/*,.pdf,.doc,.docx,.xls,.xlsx,.txt"
                />
              </label>
            </div>
            {task.attachments.length > 0 ? (
              <div className="space-y-2">
                {task.attachments.map((attachment) => (
                  <div
                    key={attachment._id}
                    className="flex items-center justify-between p-3 bg-secondary-50 rounded-lg"
                  >
                    <div className="flex items-center gap-3">
                      <div className="w-10 h-10 rounded bg-secondary-200 flex items-center justify-center">
                        <Paperclip className="w-5 h-5 text-secondary-500" />
                      </div>
                      <div>
                        <p className="text-sm font-medium text-secondary-900">{attachment.name}</p>
                        <p className="text-xs text-secondary-500">
                          {(attachment.size / 1024).toFixed(1)} KB
                        </p>
                      </div>
                    </div>
                    <a
                      href={attachment.url}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="btn-ghost btn-sm"
                    >
                      <Download className="w-4 h-4" />
                    </a>
                  </div>
                ))}
              </div>
            ) : (
              <p className="text-secondary-500 text-sm">No attachments yet</p>
            )}
          </div>

          {/* Comments */}
          <div className="card p-6">
            <h2 className="text-lg font-semibold text-secondary-900 mb-4">
              Comments ({comments.length})
            </h2>

            {/* Add comment */}
            <form onSubmit={handleAddComment} className="mb-6">
              <div className="flex gap-3">
                <div className="w-8 h-8 rounded-full bg-gradient-to-br from-primary-400 to-primary-600 flex items-center justify-center text-white text-xs font-medium flex-shrink-0">
                  {user?.name?.charAt(0)?.toUpperCase()}
                </div>
                <div className="flex-1">
                  <textarea
                    value={newComment}
                    onChange={(e) => setNewComment(e.target.value)}
                    placeholder="Add a comment..."
                    className="input min-h-[80px] resize-none"
                  />
                  <div className="flex justify-end mt-2">
                    <button
                      type="submit"
                      disabled={!newComment.trim() || isSubmitting}
                      className="btn-primary btn-sm"
                    >
                      <Send className="w-4 h-4" />
                      {isSubmitting ? 'Posting...' : 'Post'}
                    </button>
                  </div>
                </div>
              </div>
            </form>

            {/* Comments list */}
            <div className="space-y-4">
              {comments.map((comment) => {
                const authorData = comment.author as any;
                return (
                  <div key={comment._id} className="flex gap-3">
                    <div className="w-8 h-8 rounded-full bg-gradient-to-br from-primary-400 to-primary-600 flex items-center justify-center text-white text-xs font-medium flex-shrink-0">
                      {authorData?.name?.charAt(0)?.toUpperCase()}
                    </div>
                    <div className="flex-1">
                      <div className="flex items-center justify-between">
                        <div className="flex items-center gap-2">
                          <span className="font-medium text-secondary-900">{authorData?.name}</span>
                          <span className="text-xs text-secondary-500">
                            {formatDistanceToNow(comment.createdAt)}
                          </span>
                        </div>
                        {authorData?.id === user?.id && (
                          <button
                            onClick={() => handleDeleteComment(comment._id)}
                            className="text-xs text-error-500 hover:text-error-600"
                          >
                            Delete
                          </button>
                        )}
                      </div>
                      <p className="text-secondary-700 mt-1">{comment.content}</p>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        </div>

        {/* Sidebar */}
        <div className="space-y-6">
          {/* Status */}
          <div className="card p-4">
            <h3 className="text-sm font-medium text-secondary-500 mb-3">Status</h3>
            <div className="grid grid-cols-2 gap-2">
              {['todo', 'in_progress', 'review', 'done'].map((status) => (
                <button
                  key={status}
                  onClick={() => handleStatusChange(status)}
                  className={`p-2 rounded-lg text-sm font-medium capitalize transition-colors ${
                    task.status === status
                      ? 'bg-primary-100 text-primary-700 ring-2 ring-primary-500'
                      : 'bg-secondary-50 text-secondary-600 hover:bg-secondary-100'
                  }`}
                >
                  {status.replace('_', ' ')}
                </button>
              ))}
            </div>
          </div>

          {/* Details */}
          <div className="card p-4 space-y-4">
            <div>
              <h3 className="text-sm font-medium text-secondary-500 mb-2">Assignee</h3>
              {assigneeData ? (
                <div className="flex items-center gap-2">
                  <div className="w-8 h-8 rounded-full bg-gradient-to-br from-primary-400 to-primary-600 flex items-center justify-center text-white text-xs font-medium">
                    {assigneeData.name?.charAt(0)?.toUpperCase()}
                  </div>
                  <span className="text-secondary-900">{assigneeData.name}</span>
                </div>
              ) : (
                <p className="text-secondary-500 text-sm">Unassigned</p>
              )}
            </div>

            <div>
              <h3 className="text-sm font-medium text-secondary-500 mb-2">Reporter</h3>
              <div className="flex items-center gap-2">
                <div className="w-8 h-8 rounded-full bg-gradient-to-br from-secondary-400 to-secondary-600 flex items-center justify-center text-white text-xs font-medium">
                  {reporterData?.name?.charAt(0)?.toUpperCase()}
                </div>
                <span className="text-secondary-900">{reporterData?.name}</span>
              </div>
            </div>

            <div>
              <h3 className="text-sm font-medium text-secondary-500 mb-2">Due Date</h3>
              <div className={`flex items-center gap-2 ${overdue ? 'text-error-600' : 'text-secondary-900'}`}>
                <Calendar className="w-4 h-4" />
                <span>{task.dueDate ? formatDate(task.dueDate) : 'No due date'}</span>
                {overdue && <span className="text-xs bg-error-100 text-error-700 px-2 py-0.5 rounded-full">Overdue</span>}
              </div>
            </div>

            <div>
              <h3 className="text-sm font-medium text-secondary-500 mb-2">Priority</h3>
              <TaskBadge priority={task.priority} size="md" />
            </div>
          </div>

          {/* Labels */}
          <div className="card p-4">
            <h3 className="text-sm font-medium text-secondary-500 mb-3">Labels</h3>
            <div className="flex flex-wrap gap-2">
              {task.labels.length > 0 ? (
                task.labels.map((label, i) => (
                  <span
                    key={i}
                    className="px-3 py-1 text-sm bg-secondary-100 text-secondary-700 rounded-full"
                  >
                    {label}
                  </span>
                ))
              ) : (
                <p className="text-secondary-500 text-sm">No labels</p>
              )}
            </div>
          </div>

          {/* Dependencies */}
          {task.dependencies.length > 0 && (
            <div className="card p-4">
              <h3 className="text-sm font-medium text-secondary-500 mb-3">Dependencies</h3>
              <div className="space-y-2">
                {task.dependencies.map((dep) => {
                  const depData = dep as any;
                  return (
                    <Link
                      key={depData._id || depData.id || depData}
                      to={`/tasks/${depData._id || depData}`}
                      className="block p-2 rounded-lg bg-secondary-50 hover:bg-secondary-100"
                    >
                      <p className="text-sm text-secondary-900 truncate">{depData.title || 'Task'}</p>
                      {depData.status && <TaskBadge status={depData.status} size="sm" />}
                    </Link>
                  );
                })}
              </div>
            </div>
          )}
        </div>
      </div>

      {/* Edit Modal */}
      <EditTaskModal
        isOpen={showEditModal}
        onClose={() => {
          setShowEditModal(false);
          fetchTaskData();
        }}
        task={task}
      />
    </div>
  );
}

function EditTaskModal({
  isOpen,
  onClose,
  task,
}: {
  isOpen: boolean;
  onClose: () => void;
  task: Task;
}) {
  const [formData, setFormData] = useState({
    title: task.title,
    description: task.description,
    priority: task.priority,
    dueDate: task.dueDate ? task.dueDate.split('T')[0] : '',
    labels: task.labels.join(', '),
  });
  const [isLoading, setIsLoading] = useState(false);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setIsLoading(true);
    try {
      await tasksApi.update(task._id, {
        title: formData.title,
        description: formData.description,
        priority: formData.priority,
        dueDate: formData.dueDate || null,
        labels: formData.labels.split(',').map((l) => l.trim()).filter(Boolean),
      });
      toast.success('Task updated');
      onClose();
    } catch (error) {
      toast.error('Failed to update task');
    } finally {
      setIsLoading(false);
    }
  }

  if (!isOpen) return null;

  return (
    <Modal title="Edit Task" onClose={onClose} size="lg">
      <form onSubmit={handleSubmit} className="space-y-4">
        <div>
          <label className="label">Title</label>
          <input
            type="text"
            value={formData.title}
            onChange={(e) => setFormData((prev) => ({ ...prev, title: e.target.value }))}
            className="input"
            required
          />
        </div>
        <div>
          <label className="label">Description</label>
          <textarea
            value={formData.description}
            onChange={(e) => setFormData((prev) => ({ ...prev, description: e.target.value }))}
            className="input min-h-[100px] resize-none"
          />
        </div>
        <div className="grid grid-cols-2 gap-4">
          <div>
            <label className="label">Priority</label>
            <select
              value={formData.priority}
              onChange={(e) => setFormData((prev) => ({ ...prev, priority: e.target.value as any }))}
              className="input"
            >
              <option value="low">Low</option>
              <option value="medium">Medium</option>
              <option value="high">High</option>
              <option value="urgent">Urgent</option>
            </select>
          </div>
          <div>
            <label className="label">Due Date</label>
            <input
              type="date"
              value={formData.dueDate}
              onChange={(e) => setFormData((prev) => ({ ...prev, dueDate: e.target.value }))}
              className="input"
            />
          </div>
        </div>
        <div>
          <label className="label">Labels (comma separated)</label>
          <input
            type="text"
            value={formData.labels}
            onChange={(e) => setFormData((prev) => ({ ...prev, labels: e.target.value }))}
            className="input"
          />
        </div>
        <div className="flex justify-end gap-3 pt-4">
          <button type="button" onClick={onClose} className="btn-secondary">
            Cancel
          </button>
          <button type="submit" disabled={isLoading} className="btn-primary">
            {isLoading ? 'Saving...' : 'Save Changes'}
          </button>
        </div>
      </form>
    </Modal>
  );
}
