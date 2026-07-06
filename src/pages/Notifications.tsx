import { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import { Bell, Check, CheckCheck, Trash2, ArrowLeft } from 'lucide-react';
import toast from 'react-hot-toast';
import { notificationsApi } from '../lib/notificationsApi';
import { formatDistanceToNow } from '../lib/utils';
import type { Notification } from '../types';

export default function Notifications() {
  const [notifications, setNotifications] = useState<Notification[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [filter, setFilter] = useState<'all' | 'unread'>('all');

  useEffect(() => {
    fetchNotifications();
  }, [filter]);

  async function fetchNotifications() {
    setIsLoading(true);
    try {
      const data = await notificationsApi.getAll(filter === 'unread');
      setNotifications(data);
    } catch (error: any) {
      console.error('Failed to fetch notifications:', error);
      toast.error(error.message || 'Failed to load notifications');
    } finally {
      setIsLoading(false);
    }
  }

  async function handleMarkAsRead(id: string) {
    try {
      await notificationsApi.markAsRead(id);
      setNotifications((prev) =>
        prev.map((n) => (n._id === id ? { ...n, read: true } : n))
      );
    } catch (error: any) {
      toast.error(error.message || 'Failed to mark as read');
    }
  }

  async function handleMarkAllAsRead() {
    try {
      await notificationsApi.markAllAsRead();
      setNotifications((prev) => prev.map((n) => ({ ...n, read: true })));
      toast.success('All notifications marked as read');
    } catch (error: any) {
      toast.error(error.message || 'Failed to mark all as read');
    }
  }

  async function handleDelete(id: string) {
    try {
      await notificationsApi.delete(id);
      setNotifications((prev) => prev.filter((n) => n._id !== id));
      toast.success('Notification deleted');
    } catch (error: any) {
      toast.error(error.message || 'Failed to delete notification');
    }
  }

  const getNotificationIcon = (type: string) => {
    switch (type) {
      case 'task_assigned':
        return '📋';
      case 'task_completed':
        return '✅';
      case 'task_comment':
        return '💬';
      case 'due_date_reminder':
        return '⏰';
      case 'project_update':
        return '📌';
      default:
        return '🔔';
    }
  };

  return (
    <div className="max-w-3xl mx-auto space-y-6">
      {/* Header */}
      <div className="flex items-center gap-4">
        <Link to="/" className="p-2 rounded-lg hover:bg-secondary-100 text-secondary-600">
          <ArrowLeft className="w-5 h-5" />
        </Link>
        <div className="flex-1">
          <h1 className="text-2xl font-bold text-secondary-900">Notifications</h1>
          <p className="text-secondary-600 mt-1">Stay updated with your activity</p>
        </div>
      </div>

      {/* Filters & Actions */}
      <div className="card p-4">
        <div className="flex items-center justify-between">
          <div className="flex gap-2">
            <button
              onClick={() => setFilter('all')}
              className={`px-4 py-2 rounded-lg text-sm font-medium transition-colors ${
                filter === 'all' ? 'bg-primary-100 text-primary-700' : 'text-secondary-600 hover:bg-secondary-100'
              }`}
            >
              All
            </button>
            <button
              onClick={() => setFilter('unread')}
              className={`px-4 py-2 rounded-lg text-sm font-medium transition-colors ${
                filter === 'unread' ? 'bg-primary-100 text-primary-700' : 'text-secondary-600 hover:bg-secondary-100'
              }`}
            >
              Unread
            </button>
          </div>
          <button
            onClick={handleMarkAllAsRead}
            className="btn-secondary btn-sm"
          >
            <CheckCheck className="w-4 h-4" />
            Mark all read
          </button>
        </div>
      </div>

      {/* List */}
      {isLoading ? (
        <div className="flex items-center justify-center h-64">
          <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-primary-600"></div>
        </div>
      ) : notifications.length === 0 ? (
        <div className="card p-12 text-center">
          <Bell className="w-12 h-12 mx-auto mb-4 text-secondary-400" />
          <h3 className="text-lg font-medium text-secondary-900 mb-2">No notifications</h3>
          <p className="text-secondary-600">
            {filter === 'unread' ? "You're all caught up!" : "You don't have any notifications yet."}
          </p>
        </div>
      ) : (
        <div className="card divide-y divide-secondary-200">
          {notifications.map((notification) => {
            const taskId = notification.task as string;
            const projectId = notification.project as string;

            return (
              <div
                key={notification._id}
                className={`p-4 transition-colors ${!notification.read ? 'bg-primary-50' : ''}`}
              >
                <div className="flex items-start gap-4">
                  <span className="text-2xl">{getNotificationIcon(notification.type)}</span>
                  <div className="flex-1 min-w-0">
                    <h3 className="font-medium text-secondary-900">{notification.title}</h3>
                    <p className="text-sm text-secondary-600 mt-1">{notification.message}</p>
                    <div className="flex items-center gap-4 mt-2">
                      <span className="text-xs text-secondary-500">
                        {formatDistanceToNow(notification.createdAt)}
                      </span>
                      {taskId && (
                        <Link
                          to={`/tasks`}
                          className="text-xs text-primary-600 hover:underline"
                        >
                          View task
                        </Link>
                      )}
                      {projectId && (
                        <Link
                          to={`/projects/${projectId}`}
                          className="text-xs text-primary-600 hover:underline"
                        >
                          View project
                        </Link>
                      )}
                    </div>
                  </div>
                  <div className="flex items-center gap-2">
                    {!notification.read && (
                      <button
                        onClick={() => handleMarkAsRead(notification._id)}
                        className="p-1.5 rounded-lg hover:bg-secondary-100 text-secondary-400 transition-colors"
                        title="Mark as read"
                      >
                        <Check className="w-4 h-4" />
                      </button>
                    )}
                    <button
                      onClick={() => handleDelete(notification._id)}
                      className="p-1.5 rounded-lg hover:bg-error-100 text-secondary-400 hover:text-error-600 transition-colors"
                      title="Delete"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}
