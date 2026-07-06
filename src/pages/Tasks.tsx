import { useState, useEffect } from 'react';
import { Search, Filter, LayoutGrid, List, Plus } from 'lucide-react';
import toast from 'react-hot-toast';
import { tasksApi } from '../lib/tasksApi';
import { projectsApi } from '../lib/projectsApi';
import { supabase } from '../lib/supabase';
import { useAuthStore } from '../stores/authStore';
import type { Task, Project, User } from '../types';
import TaskCard from '../components/tasks/TaskCard';
import KanbanBoard from '../components/tasks/KanbanBoard';
import Modal from '../components/shared/Modal';

type ViewType = 'kanban' | 'list';

export default function Tasks() {
  const { user } = useAuthStore();
  const [tasks, setTasks] = useState<Task[]>([]);
  const [projects, setProjects] = useState<Project[]>([]);
  const [users, setUsers] = useState<User[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [view, setView] = useState<ViewType>('kanban');
  const [search, setSearch] = useState('');
  const [filters, setFilters] = useState({
    status: '',
    priority: '',
    assignee: '',
    project: '',
  });
  const [showFilters, setShowFilters] = useState(false);
  const [showCreateModal, setShowCreateModal] = useState(false);
  const [selectedTask, setSelectedTask] = useState<Task | null>(null);

  useEffect(() => {
    loadData();
  }, []);

  useEffect(() => {
    fetchTasks();
  }, [filters]);

  async function loadData() {
    await Promise.all([fetchTasks(), fetchProjects(), fetchUsers()]);
  }

  async function fetchTasks() {
    setIsLoading(true);
    try {
      const filtersObj: any = {};
      if (filters.status) filtersObj.status = filters.status;
      if (filters.priority) filtersObj.priority = filters.priority;
      if (filters.assignee) filtersObj.assignee = filters.assignee;
      if (filters.project) filtersObj.projectId = filters.project;
      if (search) filtersObj.search = search;

      const data = await tasksApi.getAll(filtersObj);
      setTasks(data);
    } catch (error: any) {
      console.error('Failed to fetch tasks:', error);
      toast.error(error.message || 'Failed to load tasks');
    } finally {
      setIsLoading(false);
    }
  }

  async function fetchProjects() {
    try {
      const data = await projectsApi.getAll();
      setProjects(data);
    } catch (error) {
      console.error('Failed to fetch projects:', error);
    }
  }

  async function fetchUsers() {
    try {
      const { data } = await supabase
        .from('profiles')
        .select('id, email, name, role, avatar');
      if (data) {
        setUsers(data.map(u => ({
          id: u.id,
          email: u.email,
          name: u.name,
          role: u.role,
          avatar: u.avatar,
        })));
      }
    } catch (error) {
      console.error('Failed to fetch users:', error);
    }
  }

  function handleSearch(e: React.FormEvent) {
    e.preventDefault();
    fetchTasks();
  }

  async function handleDeleteTask(taskId: string) {
    if (!confirm('Are you sure you want to delete this task?')) return;
    try {
      await tasksApi.delete(taskId);
      toast.success('Task deleted');
      fetchTasks();
    } catch (error: any) {
      toast.error(error.message || 'Failed to delete task');
    }
  }

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold text-secondary-900">Tasks</h1>
          <p className="text-secondary-600 mt-1">Manage and track all your tasks</p>
        </div>
        <button
          onClick={() => setShowCreateModal(true)}
          className="btn-primary"
        >
          <Plus className="w-4 h-4" />
          New Task
        </button>
      </div>

      {/* Search & Filters */}
      <div className="card p-4">
        <div className="flex items-center gap-4 flex-wrap">
          <form onSubmit={handleSearch} className="flex-1 min-w-[200px]">
            <div className="relative">
              <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-secondary-400" />
              <input
                type="text"
                placeholder="Search tasks..."
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                className="input pl-9"
              />
            </div>
          </form>

          <button
            onClick={() => setShowFilters(!showFilters)}
            className={`btn-secondary ${showFilters ? 'bg-secondary-200' : ''}`}
          >
            <Filter className="w-4 h-4" />
            Filters
          </button>

          <div className="flex items-center gap-1 bg-secondary-100 rounded-lg p-1">
            <button
              onClick={() => setView('kanban')}
              className={`p-2 rounded ${view === 'kanban' ? 'bg-white shadow-sm' : ''}`}
            >
              <LayoutGrid className="w-4 h-4" />
            </button>
            <button
              onClick={() => setView('list')}
              className={`p-2 rounded ${view === 'list' ? 'bg-white shadow-sm' : ''}`}
            >
              <List className="w-4 h-4" />
            </button>
          </div>
        </div>

        {showFilters && (
          <div className="grid grid-cols-1 md:grid-cols-4 gap-4 mt-4 pt-4 border-t border-secondary-200">
            <div>
              <label className="label">Status</label>
              <select
                value={filters.status}
                onChange={(e) => setFilters((prev) => ({ ...prev, status: e.target.value }))}
                className="input"
              >
                <option value="">All Statuses</option>
                <option value="todo">Todo</option>
                <option value="in_progress">In Progress</option>
                <option value="review">Review</option>
                <option value="done">Done</option>
              </select>
            </div>
            <div>
              <label className="label">Priority</label>
              <select
                value={filters.priority}
                onChange={(e) => setFilters((prev) => ({ ...prev, priority: e.target.value }))}
                className="input"
              >
                <option value="">All Priorities</option>
                <option value="low">Low</option>
                <option value="medium">Medium</option>
                <option value="high">High</option>
                <option value="urgent">Urgent</option>
              </select>
            </div>
            <div>
              <label className="label">Project</label>
              <select
                value={filters.project}
                onChange={(e) => setFilters((prev) => ({ ...prev, project: e.target.value }))}
                className="input"
              >
                <option value="">All Projects</option>
                {projects.map((p) => (
                  <option key={p._id} value={p._id}>{p.name}</option>
                ))}
              </select>
            </div>
            <div>
              <label className="label">Assignee</label>
              <select
                value={filters.assignee}
                onChange={(e) => setFilters((prev) => ({ ...prev, assignee: e.target.value }))}
                className="input"
              >
                <option value="">All Assignees</option>
                <option value={user?.id}>Assigned to me</option>
                {users.map((u) => (
                  <option key={u.id} value={u.id}>{u.name}</option>
                ))}
              </select>
            </div>
          </div>
        )}
      </div>

      {/* Tasks View */}
      {isLoading ? (
        <div className="flex items-center justify-center h-64">
          <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-primary-600"></div>
        </div>
      ) : view === 'kanban' ? (
        <KanbanBoard
          tasks={tasks}
          onTaskUpdate={fetchTasks}
          onTaskClick={setSelectedTask}
        />
      ) : (
        <div className="card">
          <div className="p-4 border-b border-secondary-200 font-medium text-secondary-900">
            {tasks.length} task{tasks.length !== 1 ? 's' : ''}
          </div>
          <div className="divide-y divide-secondary-100">
            {tasks.map((task) => (
              <div
                key={task._id}
                className="p-4 hover:bg-secondary-50 cursor-pointer"
                onClick={() => setSelectedTask(task)}
              >
                <TaskCard task={task} />
              </div>
            ))}
            {tasks.length === 0 && (
              <div className="p-12 text-center text-secondary-500">
                No tasks found. Try adjusting your filters or create a new task.
              </div>
            )}
          </div>
        </div>
      )}

      {/* Create Task Modal */}
      <CreateTaskModal
        isOpen={showCreateModal}
        onClose={() => {
          setShowCreateModal(false);
          fetchTasks();
        }}
        projects={projects}
        users={users}
      />

      {/* Task Detail Modal */}
      {selectedTask && (
        <TaskDetailModal
          task={selectedTask}
          onClose={() => {
            setSelectedTask(null);
            fetchTasks();
          }}
          onDelete={() => {
            handleDeleteTask(selectedTask._id);
            setSelectedTask(null);
          }}
          users={users}
        />
      )}
    </div>
  );
}

function CreateTaskModal({
  isOpen,
  onClose,
  projects,
  users,
}: {
  isOpen: boolean;
  onClose: () => void;
  projects: Project[];
  users: User[];
}) {
  const [formData, setFormData] = useState({
    title: '',
    description: '',
    project_id: '',
    priority: 'medium' as any,
    assignee_id: '',
    due_date: '',
    labels: '',
  });
  const [isLoading, setIsLoading] = useState(false);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (!formData.title.trim()) {
      toast.error('Title is required');
      return;
    }
    if (!formData.project_id) {
      toast.error('Project is required');
      return;
    }

    setIsLoading(true);
    try {
      await tasksApi.create({
        title: formData.title.trim(),
        description: formData.description.trim() || undefined,
        project_id: formData.project_id,
        priority: formData.priority,
        assignee_id: formData.assignee_id || undefined,
        due_date: formData.due_date || undefined,
        labels: formData.labels.split(',').map(l => l.trim()).filter(Boolean),
      });
      toast.success('Task created');
      setFormData({
        title: '',
        description: '',
        project_id: '',
        priority: 'medium',
        assignee_id: '',
        due_date: '',
        labels: '',
      });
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
            onChange={(e) => setFormData(prev => ({ ...prev, title: e.target.value }))}
            placeholder="Task title"
            className="input"
            required
          />
        </div>
        <div>
          <label className="label">Description</label>
          <textarea
            value={formData.description}
            onChange={(e) => setFormData(prev => ({ ...prev, description: e.target.value }))}
            placeholder="Task description"
            className="input min-h-[80px] resize-none"
          />
        </div>
        <div>
          <label className="label">Project *</label>
          <select
            value={formData.project_id}
            onChange={(e) => setFormData(prev => ({ ...prev, project_id: e.target.value }))}
            className="input"
            required
          >
            <option value="">Select a project</option>
            {projects.map(p => (
              <option key={p._id} value={p._id}>{p.name}</option>
            ))}
          </select>
        </div>
        <div className="grid grid-cols-2 gap-4">
          <div>
            <label className="label">Priority</label>
            <select
              value={formData.priority}
              onChange={(e) => setFormData(prev => ({ ...prev, priority: e.target.value }))}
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
              value={formData.due_date}
              onChange={(e) => setFormData(prev => ({ ...prev, due_date: e.target.value }))}
              className="input"
            />
          </div>
        </div>
        <div>
          <label className="label">Assignee</label>
          <select
            value={formData.assignee_id}
            onChange={(e) => setFormData(prev => ({ ...prev, assignee_id: e.target.value }))}
            className="input"
          >
            <option value="">Unassigned</option>
            {users.map(u => (
              <option key={u.id} value={u.id}>{u.name}</option>
            ))}
          </select>
        </div>
        <div>
          <label className="label">Labels (comma separated)</label>
          <input
            type="text"
            value={formData.labels}
            onChange={(e) => setFormData(prev => ({ ...prev, labels: e.target.value }))}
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

function TaskDetailModal({
  task,
  onClose,
  onDelete,
  users,
}: {
  task: Task;
  onClose: () => void;
  onDelete: () => void;
  users: User[];
}) {
  const [isEditing, setIsEditing] = useState(false);
  const [formData, setFormData] = useState({
    title: task.title,
    description: task.description,
    status: task.status,
    priority: task.priority,
    assignee_id: task.assignee?.id || '',
    due_date: task.dueDate || '',
  });
  const [isLoading, setIsLoading] = useState(false);

  async function handleSave() {
    setIsLoading(true);
    try {
      await tasksApi.update(task._id, {
        title: formData.title,
        description: formData.description,
        status: formData.status,
        priority: formData.priority,
        assignee_id: formData.assignee_id || null,
        due_date: formData.due_date || null,
      });
      toast.success('Task updated');
      setIsEditing(false);
      onClose();
    } catch (error: any) {
      toast.error(error.message || 'Failed to update task');
    } finally {
      setIsLoading(false);
    }
  }

  const project = task.project as any;

  return (
    <Modal title={isEditing ? 'Edit Task' : 'Task Details'} onClose={onClose}>
      <div className="space-y-4">
        {isEditing ? (
          <>
            <div>
              <label className="label">Title</label>
              <input
                type="text"
                value={formData.title}
                onChange={(e) => setFormData(prev => ({ ...prev, title: e.target.value }))}
                className="input"
              />
            </div>
            <div>
              <label className="label">Description</label>
              <textarea
                value={formData.description}
                onChange={(e) => setFormData(prev => ({ ...prev, description: e.target.value }))}
                className="input min-h-[80px] resize-none"
              />
            </div>
            <div className="grid grid-cols-2 gap-4">
              <div>
                <label className="label">Status</label>
                <select
                  value={formData.status}
                  onChange={(e) => setFormData(prev => ({ ...prev, status: e.target.value as any }))}
                  className="input"
                >
                  <option value="todo">Todo</option>
                  <option value="in_progress">In Progress</option>
                  <option value="review">Review</option>
                  <option value="done">Done</option>
                </select>
              </div>
              <div>
                <label className="label">Priority</label>
                <select
                  value={formData.priority}
                  onChange={(e) => setFormData(prev => ({ ...prev, priority: e.target.value as any }))}
                  className="input"
                >
                  <option value="low">Low</option>
                  <option value="medium">Medium</option>
                  <option value="high">High</option>
                  <option value="urgent">Urgent</option>
                </select>
              </div>
            </div>
            <div className="grid grid-cols-2 gap-4">
              <div>
                <label className="label">Assignee</label>
                <select
                  value={formData.assignee_id}
                  onChange={(e) => setFormData(prev => ({ ...prev, assignee_id: e.target.value }))}
                  className="input"
                >
                  <option value="">Unassigned</option>
                  {users.map(u => (
                    <option key={u.id} value={u.id}>{u.name}</option>
                  ))}
                </select>
              </div>
              <div>
                <label className="label">Due Date</label>
                <input
                  type="date"
                  value={formData.due_date}
                  onChange={(e) => setFormData(prev => ({ ...prev, due_date: e.target.value }))}
                  className="input"
                />
              </div>
            </div>
          </>
        ) : (
          <>
            <div>
              <h3 className="text-xl font-semibold text-secondary-900">{task.title}</h3>
              {project?.name && (
                <p className="text-sm text-secondary-600 mt-1">Project: {project.name}</p>
              )}
            </div>
            {task.description && (
              <div>
                <label className="label">Description</label>
                <p className="text-secondary-700 whitespace-pre-wrap">{task.description}</p>
              </div>
            )}
            <div className="grid grid-cols-2 gap-4">
              <div>
                <label className="label">Status</label>
                <span className={`badge ${
                  task.status === 'done' ? 'badge-success' :
                  task.status === 'in_progress' ? 'badge-primary' :
                  task.status === 'review' ? 'badge-warning' : 'badge-secondary'
                }`}>
                  {task.status.replace('_', ' ')}
                </span>
              </div>
              <div>
                <label className="label">Priority</label>
                <span className={`badge ${
                  task.priority === 'urgent' ? 'badge-error' :
                  task.priority === 'high' ? 'badge-warning' : 'badge-secondary'
                }`}>
                  {task.priority}
                </span>
              </div>
            </div>
            <div className="grid grid-cols-2 gap-4">
              <div>
                <label className="label">Assignee</label>
                <p className="text-secondary-900">{task.assignee?.name || 'Unassigned'}</p>
              </div>
              <div>
                <label className="label">Due Date</label>
                <p className="text-secondary-900">{task.dueDate || 'No due date'}</p>
              </div>
            </div>
            {task.labels && task.labels.length > 0 && (
              <div>
                <label className="label">Labels</label>
                <div className="flex flex-wrap gap-2">
                  {task.labels.map((label, i) => (
                    <span key={i} className="px-2 py-1 bg-secondary-100 text-secondary-700 text-sm rounded">
                      {label}
                    </span>
                  ))}
                </div>
              </div>
            )}
          </>
        )}

        <div className="flex justify-between pt-4 border-t border-secondary-200">
          <div className="flex gap-2">
            {isEditing ? (
              <>
                <button
                  onClick={() => setIsEditing(false)}
                  className="btn-secondary"
                >
                  Cancel
                </button>
                <button
                  onClick={handleSave}
                  disabled={isLoading}
                  className="btn-primary"
                >
                  {isLoading ? 'Saving...' : 'Save'}
                </button>
              </>
            ) : (
              <>
                <button
                  onClick={() => setIsEditing(true)}
                  className="btn-secondary"
                >
                  Edit
                </button>
                <button
                  onClick={onDelete}
                  className="btn-error"
                >
                  Delete
                </button>
              </>
            )}
          </div>
          <button onClick={onClose} className="btn-secondary">
            Close
          </button>
        </div>
      </div>
    </Modal>
  );
}
