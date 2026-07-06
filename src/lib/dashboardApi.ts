import { supabase } from './supabase';
import type { Task, Activity } from '../types';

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
  completionTrend: { _id: { year: number; month: number; day: number }; count: number }[];
}

export const dashboardApi = {
  async getStats(): Promise<DashboardStats> {
    const { data: { user } } = await supabase.auth.getUser();
    if (!user) throw new Error('Not authenticated');

    // Get project count - use simple queries
    const { data: ownedProjects } = await supabase
      .from('projects')
      .select('id')
      .eq('owner_id', user.id);

    const { data: memberProjects } = await supabase
      .from('project_members')
      .select('project_id')
      .eq('user_id', user.id);

    const projectIds = new Set([
      ...(ownedProjects?.map(p => p.id) || []),
      ...(memberProjects?.map(m => m.project_id) || []),
    ]);

    const totalProjects = projectIds.size;

    // Get task counts
    const { data: tasks } = await supabase
      .from('tasks')
      .select('id, status, priority, created_at');

    const totalTasks = tasks?.length || 0;
    const completedTasks = tasks?.filter(t => t.status === 'done').length || 0;
    const pendingTasks = tasks?.filter(t => t.status !== 'done').length || 0;

    // Get overdue count
    const today = new Date().toISOString().split('T')[0];
    const { data: overdueTasks } = await supabase
      .from('tasks')
      .select('id')
      .lt('due_date', today)
      .neq('status', 'done');

    const overdueCount = overdueTasks?.length || 0;

    // Status distribution
    const statusDistribution = [
      { _id: 'todo', count: tasks?.filter(t => t.status === 'todo').length || 0 },
      { _id: 'in_progress', count: tasks?.filter(t => t.status === 'in_progress').length || 0 },
      { _id: 'review', count: tasks?.filter(t => t.status === 'review').length || 0 },
      { _id: 'done', count: tasks?.filter(t => t.status === 'done').length || 0 },
    ];

    // Priority distribution
    const priorityDistribution = [
      { _id: 'low', count: tasks?.filter(t => t.priority === 'low').length || 0 },
      { _id: 'medium', count: tasks?.filter(t => t.priority === 'medium').length || 0 },
      { _id: 'high', count: tasks?.filter(t => t.priority === 'high').length || 0 },
      { _id: 'urgent', count: tasks?.filter(t => t.priority === 'urgent').length || 0 },
    ];

    // Completion trend (last 7 days)
    const completionTrend: any[] = [];
    for (let i = 6; i >= 0; i--) {
      const date = new Date();
      date.setDate(date.getDate() - i);
      const dateStr = date.toISOString().split('T')[0];
      const count = tasks?.filter(t =>
        t.status === 'done' && t.created_at.startsWith(dateStr)
      ).length || 0;
      completionTrend.push({
        _id: { year: date.getFullYear(), month: date.getMonth() + 1, day: date.getDate() },
        count,
      });
    }

    return {
      summary: {
        totalProjects,
        totalTasks,
        completedTasks,
        pendingTasks,
        overdueTasks: overdueCount,
      },
      statusDistribution,
      priorityDistribution,
      completionTrend,
    };
  },

  async getRecentActivity(limit: number = 10): Promise<Activity[]> {
    const { data, error } = await supabase
      .from('activity_logs')
      .select(`
        id,
        project_id,
        task_id,
        user_id,
        action,
        description,
        metadata,
        created_at,
        user:profiles!activity_logs_user_id_fkey(id, email, name, role, avatar)
      `)
      .order('created_at', { ascending: false })
      .limit(limit);

    if (error) throw new Error(error.message);
    if (!data) return [];

    return data.map((row: any) => ({
      _id: row.id,
      project: row.project_id,
      task: row.task_id,
      user: row.user,
      action: row.action,
      description: row.description,
      metadata: row.metadata || {},
      createdAt: row.created_at,
    }));
  },

  async getOverdueTasks(): Promise<Task[]> {
    const today = new Date().toISOString().split('T')[0];

    const { data, error } = await supabase
      .from('tasks')
      .select(`
        id,
        title,
        description,
        project_id,
        assignee_id,
        reporter_id,
        status,
        priority,
        due_date,
        labels,
        order,
        created_at,
        updated_at
      `)
      .lt('due_date', today)
      .neq('status', 'done')
      .order('due_date', { ascending: true })
      .limit(10);

    if (error) throw new Error(error.message);
    if (!data) return [];

    return data.map((row) => ({
      _id: row.id,
      title: row.title,
      description: row.description || '',
      project: row.project_id,
      assignee: null,
      reporter: row.reporter_id,
      status: row.status,
      priority: row.priority,
      dueDate: row.due_date,
      labels: row.labels || [],
      dependencies: [],
      attachments: [],
      order: row.order,
      createdAt: row.created_at,
      updatedAt: row.updated_at,
    }));
  },

  async getUpcomingDeadlines(days: number = 7): Promise<Task[]> {
    const today = new Date();
    const endDate = new Date(today);
    endDate.setDate(endDate.getDate() + days);

    const { data, error } = await supabase
      .from('tasks')
      .select(`
        id,
        title,
        description,
        project_id,
        assignee_id,
        reporter_id,
        status,
        priority,
        due_date,
        labels,
        order,
        created_at,
        updated_at
      `)
      .gte('due_date', today.toISOString().split('T')[0])
      .lte('due_date', endDate.toISOString().split('T')[0])
      .neq('status', 'done')
      .order('due_date', { ascending: true })
      .limit(10);

    if (error) throw new Error(error.message);
    if (!data) return [];

    return data.map((row) => ({
      _id: row.id,
      title: row.title,
      description: row.description || '',
      project: row.project_id,
      assignee: null,
      reporter: row.reporter_id,
      status: row.status,
      priority: row.priority,
      dueDate: row.due_date,
      labels: row.labels || [],
      dependencies: [],
      attachments: [],
      order: row.order,
      createdAt: row.created_at,
      updatedAt: row.updated_at,
    }));
  },
};
