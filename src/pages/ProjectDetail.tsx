import { useState, useEffect } from 'react';
import { useParams, Link } from 'react-router-dom';
import {
  ArrowLeft,
  Users,
  CheckCircle2,
  Clock,
  AlertTriangle,
  Plus,
  Archive,
} from 'lucide-react';
import toast from 'react-hot-toast';
import { projectsApi } from '../lib/projectsApi';
import { supabase } from '../lib/supabase';
import { isOverdue } from '../lib/utils';
import { useAuthStore } from '../stores/authStore';
import type { Project, Task, User } from '../types';
import TaskCard from '../components/tasks/TaskCard';
import KanbanBoard from '../components/tasks/KanbanBoard';
import Modal from '../components/shared/Modal';

type ViewType = 'kanban' | 'list';

export default function ProjectDetail() {
  const { id } = useParams<{ id: string }>();
  const { user } = useAuthStore();
  const [project, setProject] = useState<Project | null>(null);
  const [tasks, setTasks] = useState<Task[]>([]);
  const [availableUsers, setAvailableUsers] = useState<User[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [view, setView] = useState<ViewType>('kanban');
  const [showCreateTask, setShowCreateTask] = useState(false);
  const [showAddMember, setShowAddMember] = useState(false);

  useEffect(() => {
    if (id) {
      fetchProjectData();
    }
  }, [id]);

  async function fetchProjectData() {
    setIsLoading(true);
    try {
      const projectData = await projectsApi.getById(id!);
      setProject(projectData);

      // Fetch tasks for this project
      const { data: tasksData, error: tasksError } = await supabase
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
        .eq('project_id', id)
        .order('order', { ascending: true });

      if (tasksError) {
        console.error('Error fetching tasks:', tasksError);
      } else if (tasksData) {
        const mappedTasks: Task[] = tasksData.map((t: any) => ({
          _id: t.id,
          title: t.title,
          description: t.description || '',
          project: id!,
          assignee: null,
          reporter: user?.id || '',
          status: t.status,
          priority: t.priority,
          dueDate: t.due_date,
          labels: t.labels || [],
          dependencies: [],
          attachments: [],
          order: t.order,
          createdAt: t.created_at,
          updatedAt: t.updated_at,
        }));
        setTasks(mappedTasks);
      }

      // Fetch available users
      const { data: usersData } = await supabase
        .from('profiles')
        .select('id, email, name, role, avatar');

      if (usersData) {
        setAvailableUsers(usersData.map((u) => ({
          id: u.id,
          email: u.email,
          name: u.name,
          role: u.role,
          avatar: u.avatar,
        })));
      }
    } catch (error: any) {
      console.error('Failed to fetch project:', error);
      toast.error(error.message || 'Failed to load project');
    } finally {
      setIsLoading(false);
    }
  }

  async function handleArchive() {
    if (!project) return;
    try {
      await projectsApi.archive(project._id);
      toast.success('Project archived');
      fetchProjectData();
    } catch (error: any) {
      toast.error(error.message || 'Failed to archive project');
    }
  }

  async function handleAddMember(userId: string) {
    if (!project) return;
    try {
      await projectsApi.addMember(project._id, userId);
      toast.success('Member added');
      fetchProjectData();
      setShowAddMember(false);
    } catch (error: any) {
      toast.error(error.message || 'Failed to add member');
    }
  }

  const isOwner = () => {
    if (!project || !user) return false;
    const ownerId = typeof project.owner === 'object' ? project.owner.id : project.owner;
    return ownerId === user.id || user.role === 'admin';
  };

  if (isLoading) {
    return (
      <div className="flex items-center justify-center h-64">
        <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-primary-600"></div>
      </div>
    );
  }

  if (!project) {
    return (
      <div className="text-center py-12">
        <h2 className="text-xl font-semibold text-secondary-900">Project not found</h2>
        <Link to="/projects" className="text-primary-600 mt-2 inline-block">
          Back to projects
        </Link>
      </div>
    );
  }

  const projectMembers = project.members as any[];
  const completedTasks = tasks.filter((t) => t.status === 'done').length;
  const pendingTasks = tasks.filter((t) => t.status !== 'done').length;
  const overdueTasks = tasks.filter((t) => t.status !== 'done' && isOverdue(t.dueDate)).length;

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex items-center gap-4">
        <Link
          to="/projects"
          className="p-2 rounded-lg hover:bg-secondary-100 text-secondary-600"
        >
          <ArrowLeft className="w-5 h-5" />
        </Link>
        <div className="flex-1">
          <div className="flex items-center gap-3">
            <h1 className="text-2xl font-bold text-secondary-900">{project.name}</h1>
            <span
              className={`badge ${
                project.status === 'active'
                  ? 'badge-success'
                  : project.status === 'archived'
                  ? 'badge-warning'
                  : 'badge-primary'
              }`}
            >
              {project.status}
            </span>
          </div>
          <p className="text-secondary-600 mt-1">{project.description}</p>
        </div>
        {isOwner() && project.status === 'active' && (
          <button onClick={handleArchive} className="btn-secondary">
            <Archive className="w-4 h-4" />
            Archive
          </button>
        )}
      </div>

      {/* Stats */}
      <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
        <div className="card p-4">
          <div className="flex items-center gap-3">
            <CheckCircle2 className="w-5 h-5 text-success-600" />
            <div>
              <p className="text-sm text-secondary-600">Completed</p>
              <p className="text-xl font-bold text-secondary-900">{completedTasks}</p>
            </div>
          </div>
        </div>
        <div className="card p-4">
          <div className="flex items-center gap-3">
            <Clock className="w-5 h-5 text-primary-600" />
            <div>
              <p className="text-sm text-secondary-600">In Progress</p>
              <p className="text-xl font-bold text-secondary-900">{tasks.filter(t => t.status === 'in_progress').length}</p>
            </div>
          </div>
        </div>
        <div className="card p-4">
          <div className="flex items-center gap-3">
            <Clock className="w-5 h-5 text-secondary-600" />
            <div>
              <p className="text-sm text-secondary-600">Pending</p>
              <p className="text-xl font-bold text-secondary-900">{pendingTasks}</p>
            </div>
          </div>
        </div>
        <div className="card p-4">
          <div className="flex items-center gap-3">
            <AlertTriangle className="w-5 h-5 text-error-600" />
            <div>
              <p className="text-sm text-secondary-600">Overdue</p>
              <p className="text-xl font-bold text-error-600">{overdueTasks}</p>
            </div>
          </div>
        </div>
      </div>

      {/* Members & Actions */}
      <div className="card p-4">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-4">
            <div className="flex items-center gap-2">
              <Users className="w-5 h-5 text-secondary-500" />
              <span className="text-sm font-medium text-secondary-700">Members:</span>
            </div>
            <div className="flex -space-x-2">
              {projectMembers?.slice(0, 5).map((member: any) => (
                <div
                  key={member._id || member.id}
                  className="w-8 h-8 rounded-full bg-gradient-to-br from-primary-400 to-primary-600 flex items-center justify-center text-white text-xs font-medium border-2 border-white cursor-pointer hover:z-10"
                  title={member.name || member.email}
                >
                  {member.name?.charAt(0)?.toUpperCase() || member.email?.charAt(0)?.toUpperCase()}
                </div>
              ))}
              {projectMembers?.length > 5 && (
                <div className="w-8 h-8 rounded-full bg-secondary-200 flex items-center justify-center text-secondary-600 text-xs font-medium border-2 border-white">
                  +{projectMembers.length - 5}
                </div>
              )}
            </div>
            {isOwner() && (
              <button
                onClick={() => setShowAddMember(true)}
                className="btn-sm btn-ghost"
              >
                <Plus className="w-4 h-4" />
                Add
              </button>
            )}
          </div>
          <div className="flex items-center gap-2">
            <button
              onClick={() => setView('kanban')}
              className={`px-3 py-1.5 rounded-lg text-sm font-medium ${
                view === 'kanban' ? 'bg-primary-100 text-primary-700' : 'text-secondary-600 hover:bg-secondary-100'
              }`}
            >
              Kanban
            </button>
            <button
              onClick={() => setView('list')}
              className={`px-3 py-1.5 rounded-lg text-sm font-medium ${
                view === 'list' ? 'bg-primary-100 text-primary-700' : 'text-secondary-600 hover:bg-secondary-100'
              }`}
            >
              List
            </button>
            <button
              onClick={() => setShowCreateTask(true)}
              className="btn-primary btn-sm ml-2"
            >
              <Plus className="w-4 h-4" />
              Add Task
            </button>
          </div>
        </div>
      </div>

      {/* Tasks View */}
      {view === 'kanban' ? (
        <KanbanBoard
          tasks={tasks}
          projectId={project._id}
          onTaskUpdate={fetchProjectData}
        />
      ) : (
        <div className="card">
          <div className="p-4 border-b border-secondary-200 font-medium text-secondary-900">
            All Tasks ({tasks.length})
          </div>
          <div className="divide-y divide-secondary-100">
            {tasks.map((task) => (
              <TaskCard key={task._id} task={task} />
            ))}
            {tasks.length === 0 && (
              <div className="p-8 text-center text-secondary-500">
                No tasks yet. Create your first task!
              </div>
            )}
          </div>
        </div>
      )}

      {/* Create Task Modal */}
      <CreateTaskModal
        isOpen={showCreateTask}
        onClose={() => {
          setShowCreateTask(false);
          fetchProjectData();
        }}
        projectId={project._id}
      />

      {/* Add Member Modal */}
      {showAddMember && (
        <Modal title="Add Member" onClose={() => setShowAddMember(false)}>
          <div className="space-y-3">
            {availableUsers
              .filter((u: User) => !projectMembers?.some((m: any) => (m._id || m.id) === u.id))
              .map((u: User) => (
                <div
                  key={u.id}
                  onClick={() => handleAddMember(u.id)}
                  className="flex items-center gap-3 p-3 rounded-lg hover:bg-secondary-50 cursor-pointer"
                >
                  <div className="w-8 h-8 rounded-full bg-gradient-to-br from-primary-400 to-primary-600 flex items-center justify-center text-white text-xs font-medium">
                    {u.name?.charAt(0)?.toUpperCase()}
                  </div>
                  <div>
                    <p className="font-medium text-secondary-900">{u.name}</p>
                    <p className="text-xs text-secondary-500">{u.email}</p>
                  </div>
                </div>
              ))}
            {availableUsers.filter((u: User) => !projectMembers?.some((m: any) => (m._id || m.id) === u.id)).length === 0 && (
              <p className="text-center text-secondary-500 py-4">No more users to add</p>
            )}
          </div>
        </Modal>
      )}
    </div>
  );
}

function CreateTaskModal({
  isOpen,
  onClose,
  projectId,
}: {
  isOpen: boolean;
  onClose: () => void;
  projectId: string;
}) {
  const [formData, setFormData] = useState({
    title: '',
    description: '',
    priority: 'medium' as const,
    dueDate: '',
    labels: '',
  });
  const [isLoading, setIsLoading] = useState(false);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (!formData.title.trim()) {
      toast.error('Title is required');
      return;
    }

    setIsLoading(true);
    try {
      const { data: { user } } = await supabase.auth.getUser();
      if (!user) throw new Error('Not authenticated');

      const { error } = await supabase
        .from('tasks')
        .insert({
          title: formData.title.trim(),
          description: formData.description.trim() || null,
          project_id: projectId,
          reporter_id: user.id,
          status: 'todo',
          priority: formData.priority,
          due_date: formData.dueDate || null,
          labels: formData.labels.split(',').map((l) => l.trim()).filter(Boolean),
        });

      if (error) throw error;

      toast.success('Task created');
      setFormData({ title: '', description: '', priority: 'medium', dueDate: '', labels: '' });
      onClose();
    } catch (error: any) {
      toast.error(error.message || 'Failed to create task');
    } finally {
      setIsLoading(false);
    }
  }

  if (!isOpen) return null;

  return (
    <Modal title="Create Task" onClose={onClose}>
      <form onSubmit={handleSubmit} className="space-y-4">
        <div>
          <label className="label">Title *</label>
          <input
            type="text"
            value={formData.title}
            onChange={(e) => setFormData((prev) => ({ ...prev, title: e.target.value }))}
            placeholder="Task title"
            className="input"
            required
          />
        </div>
        <div>
          <label className="label">Description</label>
          <textarea
            value={formData.description}
            onChange={(e) => setFormData((prev) => ({ ...prev, description: e.target.value }))}
            placeholder="Task description"
            className="input min-h-[80px] resize-none"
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
            placeholder="bug, feature, urgent"
            className="input"
          />
        </div>
        <div className="flex justify-end gap-3 pt-4">
          <button type="button" onClick={onClose} className="btn-secondary">
            Cancel
          </button>
          <button type="submit" disabled={isLoading} className="btn-primary">
            {isLoading ? 'Creating...' : 'Create Task'}
          </button>
        </div>
      </form>
    </Modal>
  );
}
