import { supabase } from './supabase';
import type { Project, User } from '../types';

export interface ProjectInsert {
  name: string;
  description: string;
  end_date?: string;
}

export interface ProjectUpdate {
  name?: string;
  description?: string;
  status?: 'active' | 'archived' | 'completed';
  end_date?: string;
}

interface ProjectRow {
  id: string;
  name: string;
  description: string;
  owner_id: string;
  status: 'active' | 'archived' | 'completed';
  start_date: string;
  end_date: string | null;
  created_at: string;
  updated_at: string;
}

function mapProjectToDomain(row: ProjectRow, owner: User, members: User[]): Project {
  return {
    _id: row.id,
    name: row.name,
    description: row.description,
    owner: owner,
    members: members,
    status: row.status,
    startDate: row.start_date,
    endDate: row.end_date,
    createdAt: row.created_at,
    updatedAt: row.updated_at,
  };
}

export const projectsApi = {
  async getAll(status?: string): Promise<Project[]> {
    let query = supabase
      .from('projects')
      .select(`
        id,
        name,
        description,
        owner_id,
        status,
        start_date,
        end_date,
        created_at,
        updated_at
      `)
      .order('created_at', { ascending: false });

    if (status && status !== 'all') {
      query = query.eq('status', status);
    }

    const { data, error } = await query;
    if (error) throw new Error(error.message);
    if (!data) return [];

    // Fetch owner and member info for each project
    const projects = await Promise.all(
      data.map(async (row) => {
        const { data: ownerData } = await supabase
          .from('profiles')
          .select('id, email, name, role, avatar')
          .eq('id', row.owner_id)
          .maybeSingle();

        const { data: membersData } = await supabase
          .from('project_members')
          .select(`
            user:profiles(id, email, name, role, avatar)
          `)
          .eq('project_id', row.id);

        const owner: User = ownerData ? {
          id: ownerData.id,
          email: ownerData.email,
          name: ownerData.name,
          role: ownerData.role,
          avatar: ownerData.avatar,
        } : { id: row.owner_id, email: '', name: 'Unknown', role: 'developer', avatar: null };

        const members: User[] = membersData?.map((m: any) => ({
          id: m.user.id,
          email: m.user.email,
          name: m.user.name,
          role: m.user.role,
          avatar: m.user.avatar,
        })) || [owner];

        return mapProjectToDomain(row as ProjectRow, owner, members);
      })
    );

    return projects;
  },

  async getById(id: string): Promise<Project | null> {
    const { data, error } = await supabase
      .from('projects')
      .select(`
        id,
        name,
        description,
        owner_id,
        status,
        start_date,
        end_date,
        created_at,
        updated_at
      `)
      .eq('id', id)
      .maybeSingle();

    if (error) throw new Error(error.message);
    if (!data) return null;

    // Fetch owner
    const { data: ownerData } = await supabase
      .from('profiles')
      .select('id, email, name, role, avatar')
      .eq('id', data.owner_id)
      .maybeSingle();

    // Fetch members
    const { data: membersData } = await supabase
      .from('project_members')
      .select(`
        user:profiles(id, email, name, role, avatar)
      `)
      .eq('project_id', id);

    const owner: User = ownerData ? {
      id: ownerData.id,
      email: ownerData.email,
      name: ownerData.name,
      role: ownerData.role,
      avatar: ownerData.avatar,
    } : { id: data.owner_id, email: '', name: 'Unknown', role: 'developer', avatar: null };

    const members: User[] = membersData?.map((m: any) => ({
      id: m.user.id,
      email: m.user.email,
      name: m.user.name,
      role: m.user.role,
      avatar: m.user.avatar,
    })) || [owner];

    return mapProjectToDomain(data as ProjectRow, owner, members);
  },

  async create(project: ProjectInsert): Promise<Project> {
    const { data: { user } } = await supabase.auth.getUser();
    if (!user) throw new Error('Not authenticated');

    const { data, error } = await supabase
      .from('projects')
      .insert({
        name: project.name,
        description: project.description,
        owner_id: user.id,
        end_date: project.end_date || null,
      })
      .select()
      .maybeSingle();

    if (error) {
      if (error.code === '23505') {
        throw new Error('A project with this name already exists');
      }
      throw new Error(error.message);
    }
    if (!data) throw new Error('Failed to create project');

    // Fetch owner data
    const { data: ownerData } = await supabase
      .from('profiles')
      .select('id, email, name, role, avatar')
      .eq('id', user.id)
      .maybeSingle();

    const owner: User = ownerData ? {
      id: ownerData.id,
      email: ownerData.email,
      name: ownerData.name,
      role: ownerData.role,
      avatar: ownerData.avatar,
    } : { id: user.id, email: user.email!, name: '', role: 'developer', avatar: null };

    return mapProjectToDomain(data as ProjectRow, owner, [owner]);
  },

  async update(id: string, updates: ProjectUpdate): Promise<Project> {
    const { data, error } = await supabase
      .from('projects')
      .update({
        ...updates,
        updated_at: new Date().toISOString(),
      })
      .eq('id', id)
      .select()
      .maybeSingle();

    if (error) {
      if (error.code === '23505') {
        throw new Error('A project with this name already exists');
      }
      throw new Error(error.message);
    }
    if (!data) throw new Error('Failed to update project');

    return await this.getById(id) as Project;
  },

  async archive(id: string): Promise<void> {
    const { error } = await supabase
      .from('projects')
      .update({ status: 'archived', updated_at: new Date().toISOString() })
      .eq('id', id);

    if (error) throw new Error(error.message);
  },

  async unarchive(id: string): Promise<void> {
    const { error } = await supabase
      .from('projects')
      .update({ status: 'active', updated_at: new Date().toISOString() })
      .eq('id', id);

    if (error) throw new Error(error.message);
  },

  async delete(id: string): Promise<void> {
    const { error } = await supabase
      .from('projects')
      .delete()
      .eq('id', id);

    if (error) throw new Error(error.message);
  },

  async addMember(projectId: string, userId: string): Promise<void> {
    const { error } = await supabase
      .from('project_members')
      .insert({
        project_id: projectId,
        user_id: userId,
      });

    if (error) throw new Error(error.message);
  },

  async removeMember(projectId: string, userId: string): Promise<void> {
    const { error } = await supabase
      .from('project_members')
      .delete()
      .eq('project_id', projectId)
      .eq('user_id', userId);

    if (error) throw new Error(error.message);
  },
};
