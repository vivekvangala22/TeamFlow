import { supabase } from './supabase';
import type { Notification } from '../types';


export const notificationsApi = {
  async getAll(unreadOnly: boolean = false): Promise<Notification[]> {
    let query = supabase
      .from('notifications')
      .select(`
        id,
        user_id,
        type,
        title,
        message,
        read,
        task_id,
        project_id,
        created_by,
        created_at
      `)
      .order('created_at', { ascending: false })
      .limit(50);

    if (unreadOnly) {
      query = query.eq('read', false);
    }

    const { data, error } = await query;
    if (error) throw new Error(error.message);
    if (!data) return [];

    return data.map((row) => ({
      _id: row.id,
      user: row.user_id,
      type: row.type as any,
      title: row.title,
      message: row.message,
      read: row.read,
      task: row.task_id,
      project: row.project_id,
      createdBy: row.created_by,
      createdAt: row.created_at,
    }));
  },

  async markAsRead(id: string): Promise<void> {
    const { error } = await supabase
      .from('notifications')
      .update({ read: true })
      .eq('id', id);

    if (error) throw new Error(error.message);
  },

  async markAllAsRead(): Promise<void> {
    const { data: { user } } = await supabase.auth.getUser();
    if (!user) throw new Error('Not authenticated');

    const { error } = await supabase
      .from('notifications')
      .update({ read: true })
      .eq('user_id', user.id)
      .eq('read', false);

    if (error) throw new Error(error.message);
  },

  async delete(id: string): Promise<void> {
    const { error } = await supabase
      .from('notifications')
      .delete()
      .eq('id', id);

    if (error) throw new Error(error.message);
  },

  async create(notification: {
    userId: string;
    type: string;
    title: string;
    message: string;
    taskId?: string;
    projectId?: string;
    createdBy?: string;
  }): Promise<void> {
    const { error } = await supabase
      .from('notifications')
      .insert({
        user_id: notification.userId,
        type: notification.type,
        title: notification.title,
        message: notification.message,
        task_id: notification.taskId || null,
        project_id: notification.projectId || null,
        created_by: notification.createdBy || null,
      });

    if (error) throw new Error(error.message);
  },

  async getUnreadCount(): Promise<number> {
    const { data: { user } } = await supabase.auth.getUser();
    if (!user) return 0;

    const { count, error } = await supabase
      .from('notifications')
      .select('*', { count: 'exact', head: true })
      .eq('user_id', user.id)
      .eq('read', false);

    if (error) throw new Error(error.message);
    return count || 0;
  },
};
