import axios from 'axios';

const API_BASE_URL = import.meta.env.VITE_API_URL || '/api/v1';

export const api = axios.create({
  baseURL: API_BASE_URL,
  headers: {
    'Content-Type': 'application/json',
  },
});

api.interceptors.request.use((config) => {
  const token = localStorage.getItem('token');
  if (token) {
    config.headers.Authorization = `Bearer ${token}`;
  }
  return config;
});

api.interceptors.response.use(
  (response) => response,
  (error) => {
    if (error.response?.status === 401) {
      localStorage.removeItem('token');
      localStorage.removeItem('user');
      window.location.href = '/login';
    }
    return Promise.reject(error);
  }
);

// Auth API
export const authApi = {
  login: (email: string, password: string) =>
    api.post('/auth/login', { email, password }),
  register: (data: { email: string; password: string; name: string }) =>
    api.post('/auth/register', data),
  getMe: () => api.get('/auth/me'),
  updateProfile: (data: { name?: string; avatar?: string }) =>
    api.put('/auth/profile', data),
  changePassword: (currentPassword: string, newPassword: string) =>
    api.put('/auth/password', { currentPassword, newPassword }),
};

// Projects API
export const projectsApi = {
  getAll: (status?: string) =>
    api.get('/projects', { params: { status } }),
  getById: (id: string) => api.get(`/projects/${id}`),
  create: (data: {
    name: string;
    description: string;
    members?: string[];
    startDate?: string;
    endDate?: string;
  }) => api.post('/projects', data),
  update: (id: string, data: Partial<{
    name: string;
    description: string;
    status: string;
    members: string[];
    endDate: string;
  }>) => api.put(`/projects/${id}`, data),
  delete: (id: string) => api.delete(`/projects/${id}`),
  archive: (id: string) => api.patch(`/projects/${id}/archive`),
  addMember: (id: string, userId: string) =>
    api.post(`/projects/${id}/members`, { userId }),
  removeMember: (projectId: string, userId: string) =>
    api.delete(`/projects/${projectId}/members/${userId}`),
};

// Tasks API
export const tasksApi = {
  getAll: (params?: {
    projectId?: string;
    status?: string;
    priority?: string;
    assignee?: string;
    search?: string;
  }) => api.get('/tasks', { params }),
  getById: (id: string) => api.get(`/tasks/${id}`),
  create: (data: {
    title: string;
    description?: string;
    project: string;
    assignee?: string;
    priority?: string;
    dueDate?: string;
    labels?: string[];
    dependencies?: string[];
  }) => api.post('/tasks', data),
  update: (id: string, data: Partial<{
    title: string;
    description: string;
    status: string;
    priority: string;
    dueDate: string | null;
    labels: string[];
    assignee: string | null;
    dependencies: string[];
  }>) => api.put(`/tasks/${id}`, data),
  delete: (id: string) => api.delete(`/tasks/${id}`),
  updateOrder: (tasks: { id: string; order: number; status: string }[]) =>
    api.put('/tasks/order', { tasks }),
  uploadAttachment: (id: string, file: File) => {
    const formData = new FormData();
    formData.append('file', file);
    return api.post(`/tasks/${id}/attachments`, formData, {
      headers: { 'Content-Type': 'multipart/form-data' },
    });
  },
  deleteAttachment: (taskId: string, attachmentId: string) =>
    api.delete(`/tasks/${taskId}/attachments/${attachmentId}`),
};

// Dashboard API
export const dashboardApi = {
  getStats: () => api.get('/dashboard/stats'),
  getRecentActivity: () => api.get('/dashboard/activity'),
  getUpcomingDeadlines: () => api.get('/dashboard/deadlines'),
  getMyTasks: () => api.get('/dashboard/my-tasks'),
  getOverdueTasks: () => api.get('/dashboard/overdue'),
  getAvailableUsers: () => api.get('/dashboard/users'),
};

// Notifications API
export const notificationsApi = {
  getAll: (unreadOnly?: boolean) =>
    api.get('/notifications', { params: { unreadOnly } }),
  getUnreadCount: () => api.get('/notifications/unread-count'),
  markAsRead: (id: string) => api.patch(`/notifications/${id}/read`),
  markAllAsRead: () => api.patch('/notifications/read-all'),
  delete: (id: string) => api.delete(`/notifications/${id}`),
};

// Comments API
export const commentsApi = {
  getByTask: (taskId: string) => api.get(`/comments/task/${taskId}`),
  create: (taskId: string, data: {
    content: string;
    parentComment?: string;
    mentions?: string[];
  }) => api.post(`/comments/task/${taskId}`, data),
  update: (id: string, content: string) =>
    api.put(`/comments/${id}`, { content }),
  delete: (id: string) => api.delete(`/comments/${id}`),
};

// AI API
export const aiApi = {
  chat: (message: string, projectId?: string, sessionId?: string) =>
    api.post('/ai/chat', { message, projectId, sessionId }),
  getSuggestions: () => api.get('/ai/suggestions'),
  clearHistory: (sessionId?: string) =>
    api.delete(`/ai/history/${sessionId || 'current'}`),
};

// Activity API
export const activityApi = {
  getRecent: () => api.get('/activities'),
};

export default api;
