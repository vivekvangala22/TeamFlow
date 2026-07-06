import { supabase } from './supabase';
import type { Task, User, TaskStatus, TaskPriority } from '../types';

export interface TaskInsert {
  title: string;
  description?: string;
  project_id: string;
  assignee_id?: string;
  priority?: TaskPriority;
  due_date?: string;
  labels?: string[];
}

export interface TaskUpdate {
  title?: string;
  description?: string;
  assignee_id?: string | null;
  status?: TaskStatus;
  priority?: TaskPriority;
  due_date?: string | null;
  labels?: string[];
  order?: number;
}

interface TaskRow {
  id: string;
  title: string;
  description: string | null;
  project_id: string;
  assignee_id: string | null;
  reporter_id: string;
  status: TaskStatus;
  priority: TaskPriority;
  due_date: string | null;
  labels: string[];
  order: number;
  created_at: string;
  updated_at: string;
}

function mapTaskToDomain(row: TaskRow, project?: any, assignee?: User | null): Task {
  return {
    _id: row.id,
    title: row.title,
    description: row.description || '',
    project: project || row.project_id,
    assignee: assignee ?? null,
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
  };
}

export const tasksApi = {
  async getAll(filters?: {
    projectId?: string;
    status?: string;
    priority?: string;
    assignee?: string;
    search?: string;
  }): Promise<Task[]> {
    let query = supabase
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
      .order('order', { ascending: true });

    if (filters?.projectId) {
      query = query.eq('project_id', filters.projectId);
    }
    if (filters?.status) {
      query = query.eq('status', filters.status);
    }
    if (filters?.priority) {
      query = query.eq('priority', filters.priority);
    }
    if (filters?.assignee) {
      query = query.eq('assignee_id', filters.assignee);
    }
    if (filters?.search) {
      query = query.ilike('title', `%${filters.search}%`);
    }

    const { data, error } = await query;
    if (error) throw new Error(error.message);
    if (!data) return [];

    // Fetch related data
    const tasks = await Promise.all(
      data.map(async (row) => {
        // Fetch project info
        const { data: projectData } = await supabase
          .from('projects')
          .select('id, name')
          .eq('id', row.project_id)
          .maybeSingle();

        // Fetch assignee info
        let assignee: User | null = null;
        if (row.assignee_id) {
          const { data: assigneeData } = await supabase
            .from('profiles')
            .select('id, email, name, role, avatar')
            .eq('id', row.assignee_id)
            .maybeSingle();
          if (assigneeData) {
            assignee = {
              id: assigneeData.id,
              email: assigneeData.email,
              name: assigneeData.name,
              role: assigneeData.role,
              avatar: assigneeData.avatar,
            };
          }
        }

        return mapTaskToDomain(row as TaskRow, projectData, assignee);
      })
    );

    return tasks;
  },

  async getById(id: string): Promise<Task | null> {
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
      .eq('id', id)
      .maybeSingle();

    if (error) throw new Error(error.message);
    if (!data) return null;

    // Fetch project info
    const { data: projectData } = await supabase
      .from('projects')
      .select('id, name, description')
      .eq('id', data.project_id)
      .maybeSingle();

    // Fetch assignee info
    let assignee: User | null = null;
    if (data.assignee_id) {
      const { data: assigneeData } = await supabase
        .from('profiles')
        .select('id, email, name, role, avatar')
        .eq('id', data.assignee_id)
        .maybeSingle();
      if (assigneeData) {
        assignee = {
          id: assigneeData.id,
          email: assigneeData.email,
          name: assigneeData.name,
          role: assigneeData.role,
          avatar: assigneeData.avatar,
        };
      }
    }

    return mapTaskToDomain(data as TaskRow, projectData, assignee);
  },

  async create(task: TaskInsert): Promise<Task> {
    const { data: { user } } = await supabase.auth.getUser();
    if (!user) throw new Error('Not authenticated');

    const { data, error } = await supabase
      .from('tasks')
      .insert({
        title: task.title,
        description: task.description || null,
        project_id: task.project_id,
        assignee_id: task.assignee_id || null,
        reporter_id: user.id,
        status: 'todo',
        priority: task.priority || 'medium',
        due_date: task.due_date || null,
        labels: task.labels || [],
      })
      .select()
      .maybeSingle();

    if (error) throw new Error(error.message);
    if (!data) throw new Error('Failed to create task');

    return await this.getById(data.id) as Task;
  },

  async update(id: string, updates: TaskUpdate): Promise<Task> {
    const updateData: any = { ...updates, updated_at: new Date().toISOString() };

    const { error } = await supabase
      .from('tasks')
      .update(updateData)
      .eq('id', id);

    if (error) throw new Error(error.message);

    return await this.getById(id) as Task;
  },

  async updateStatus(id: string, status: TaskStatus): Promise<void> {
    const { error } = await supabase
      .from('tasks')
      .update({ status, updated_at: new Date().toISOString() })
      .eq('id', id);

    if (error) throw new Error(error.message);
  },

  async delete(id: string): Promise<void> {
    const { error } = await supabase
      .from('tasks')
      .delete()
      .eq('id', id);

    if (error) throw new Error(error.message);
  },

  async getByProject(projectId: string): Promise<Task[]> {
    return this.getAll({ projectId });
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
      .order('due_date', { ascending: true });

    if (error) throw new Error(error.message);
    if (!data) return [];

    const tasks = await Promise.all(
      data.map(async (row) => {
        const { data: projectData } = await supabase
          .from('projects')
          .select('id, name')
          .eq('id', row.project_id)
          .maybeSingle();

        let assignee: User | null = null;
        if (row.assignee_id) {
          const { data: assigneeData } = await supabase
            .from('profiles')
            .select('id, email, name, role, avatar')
            .eq('id', row.assignee_id)
            .maybeSingle();
          if (assigneeData) {
            assignee = {
              id: assigneeData.id,
              email: assigneeData.email,
              name: assigneeData.name,
              role: assigneeData.role,
              avatar: assigneeData.avatar,
            };
          }
        }

        return mapTaskToDomain(row as TaskRow, projectData, assignee);
      })
    );

    return tasks;
  },

  async getOverdue(): Promise<Task[]> {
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
      .order('due_date', { ascending: true });

    if (error) throw new Error(error.message);
    if (!data) return [];

    const tasks = await Promise.all(
      data.map(async (row) => {
        const { data: projectData } = await supabase
          .from('projects')
          .select('id, name')
          .eq('id', row.project_id)
          .maybeSingle();

        let assignee: User | null = null;
        if (row.assignee_id) {
          const { data: assigneeData } = await supabase
            .from('profiles')
            .select('id, email, name, role, avatar')
            .eq('id', row.assignee_id)
            .maybeSingle();
          if (assigneeData) {
            assignee = {
              id: assigneeData.id,
              email: assigneeData.email,
              name: assigneeData.name,
              role: assigneeData.role,
              avatar: assigneeData.avatar,
            };
          }
        }

        return mapTaskToDomain(row as TaskRow, projectData, assignee);
      })
    );

    return tasks;
  },

  async reorder(taskId: string, newOrder: number): Promise<void> {
    const { error } = await supabase
      .from('tasks')
      .update({ order: newOrder, updated_at: new Date().toISOString() })
      .eq('id', taskId);

    if (error) throw new Error(error.message);
  },
};
