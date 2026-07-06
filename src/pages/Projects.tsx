import { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import { Plus, FolderKanban, Users, Calendar, MoreVertical, Archive, Trash2 } from 'lucide-react';
import toast from 'react-hot-toast';
import { projectsApi } from '../lib/projectsApi';
import { formatDate } from '../lib/utils';
import { useAuthStore } from '../stores/authStore';
import type { Project } from '../types';
import Modal from '../components/shared/Modal';

export default function Projects() {
  const { user } = useAuthStore();
  const [projects, setProjects] = useState<Project[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [filter, setFilter] = useState<string>('all');
  const [showCreateModal, setShowCreateModal] = useState(false);
  const [showMenuId, setShowMenuId] = useState<string | null>(null);

  useEffect(() => {
    fetchProjects();
  }, [filter]);

  async function fetchProjects() {
    setIsLoading(true);
    try {
      const data = await projectsApi.getAll(filter !== 'all' ? filter : undefined);
      setProjects(data);
    } catch (error: any) {
      console.error('Failed to fetch projects:', error);
      toast.error(error.message || 'Failed to load projects');
    } finally {
      setIsLoading(false);
    }
  }

  async function handleArchive(id: string) {
    try {
      await projectsApi.archive(id);
      toast.success('Project archived');
      fetchProjects();
    } catch (error: any) {
      toast.error(error.message || 'Failed to archive project');
    }
    setShowMenuId(null);
  }

  async function handleDelete(id: string) {
    if (!confirm('Are you sure you want to delete this project?')) return;
    try {
      await projectsApi.delete(id);
      toast.success('Project deleted');
      fetchProjects();
    } catch (error: any) {
      toast.error(error.message || 'Failed to delete project');
    }
    setShowMenuId(null);
  }

  const canDelete = (project: Project) => {
    const ownerId = typeof project.owner === 'object' ? project.owner.id : project.owner;
    return user?.role === 'admin' || ownerId === user?.id;
  };

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold text-secondary-900">Projects</h1>
          <p className="text-secondary-600 mt-1">Manage your team projects</p>
        </div>
        <button
          onClick={() => setShowCreateModal(true)}
          className="btn-primary"
        >
          <Plus className="w-4 h-4" />
          New Project
        </button>
      </div>

      {/* Filters */}
      <div className="flex gap-2">
        {['all', 'active', 'archived', 'completed'].map((status) => (
          <button
            key={status}
            onClick={() => setFilter(status)}
            className={`px-4 py-2 rounded-lg text-sm font-medium transition-colors ${
              filter === status
                ? 'bg-primary-100 text-primary-700'
                : 'text-secondary-600 hover:bg-secondary-100'
            }`}
          >
            {status.charAt(0).toUpperCase() + status.slice(1)}
          </button>
        ))}
      </div>

      {/* Projects Grid */}
      {isLoading ? (
        <div className="flex items-center justify-center h-64">
          <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-primary-600"></div>
        </div>
      ) : projects.length === 0 ? (
        <div className="card p-12 text-center">
          <FolderKanban className="w-12 h-12 mx-auto mb-4 text-secondary-400" />
          <h3 className="text-lg font-medium text-secondary-900 mb-2">No projects found</h3>
          <p className="text-secondary-600 mb-4">Create your first project to get started.</p>
          <button onClick={() => setShowCreateModal(true)} className="btn-primary">
            <Plus className="w-4 h-4" />
            Create Project
          </button>
        </div>
      ) : (
        <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
          {projects.map((project) => {
            const ownerData = project.owner as any;
            const membersData = project.members as any[];
            return (
              <div key={project._id} className="card-hover p-5">
                <div className="flex items-start justify-between mb-3">
                  <Link to={`/projects/${project._id}`} className="flex-1 min-w-0">
                    <h3 className="font-semibold text-secondary-900 truncate">{project.name}</h3>
                  </Link>
                  <div className="relative">
                    <button
                      onClick={(e) => {
                        e.preventDefault();
                        setShowMenuId(showMenuId === project._id ? null : project._id);
                      }}
                      className="p-1 rounded hover:bg-secondary-100 text-secondary-400"
                    >
                      <MoreVertical className="w-4 h-4" />
                    </button>
                    {showMenuId === project._id && (
                      <div className="absolute right-0 mt-1 w-36 bg-white rounded-lg shadow-lg border border-secondary-200 py-1 z-10">
                        <button
                          onClick={() => handleArchive(project._id)}
                          className="w-full px-3 py-2 text-sm text-left hover:bg-secondary-50 flex items-center gap-2"
                        >
                          <Archive className="w-4 h-4" />
                          Archive
                        </button>
                        {canDelete(project) && (
                          <button
                            onClick={() => handleDelete(project._id)}
                            className="w-full px-3 py-2 text-sm text-left text-error-600 hover:bg-error-50 flex items-center gap-2"
                          >
                            <Trash2 className="w-4 h-4" />
                            Delete
                          </button>
                        )}
                      </div>
                    )}
                  </div>
                </div>

                <Link to={`/projects/${project._id}`} className="block">
                  <p className="text-sm text-secondary-600 line-clamp-2 mb-4">{project.description}</p>

                  <div className="flex items-center gap-4 text-xs text-secondary-500">
                    <div className="flex items-center gap-1">
                      <Users className="w-4 h-4" />
                      {membersData?.length || 1}
                    </div>
                    {project.endDate && (
                      <div className="flex items-center gap-1">
                        <Calendar className="w-4 h-4" />
                        {formatDate(project.endDate)}
                      </div>
                    )}
                  </div>

                  <div className="mt-3 flex items-center justify-between">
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
                    <div className="w-6 h-6 rounded-full bg-secondary-200 flex items-center justify-center text-xs font-medium text-secondary-700">
                      {ownerData?.name?.charAt(0)?.toUpperCase() || 'U'}
                    </div>
                  </div>
                </Link>
              </div>
            );
          })}
        </div>
      )}

      {/* Create Project Modal */}
      <CreateProjectModal
        isOpen={showCreateModal}
        onClose={() => {
          setShowCreateModal(false);
          fetchProjects();
        }}
      />
    </div>
  );
}

function CreateProjectModal({
  isOpen,
  onClose,
}: {
  isOpen: boolean;
  onClose: () => void;
}) {
  const [formData, setFormData] = useState({
    name: '',
    description: '',
    endDate: '',
  });
  const [isLoading, setIsLoading] = useState(false);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (!formData.name.trim()) {
      toast.error('Project name is required');
      return;
    }
    if (!formData.description.trim()) {
      toast.error('Description is required');
      return;
    }

    setIsLoading(true);
    try {
      await projectsApi.create({
        name: formData.name.trim(),
        description: formData.description.trim(),
        end_date: formData.endDate || undefined,
      });
      toast.success('Project created successfully');
      setFormData({ name: '', description: '', endDate: '' });
      onClose();
    } catch (error: any) {
      toast.error(error.message || 'Failed to create project');
    } finally {
      setIsLoading(false);
    }
  }

  if (!isOpen) return null;

  return (
    <Modal title="Create Project" onClose={onClose}>
      <form onSubmit={handleSubmit} className="space-y-4">
        <div>
          <label className="label">Project Name *</label>
          <input
            type="text"
            value={formData.name}
            onChange={(e) => setFormData((prev) => ({ ...prev, name: e.target.value }))}
            placeholder="Enter project name"
            className="input"
            required
          />
        </div>
        <div>
          <label className="label">Description *</label>
          <textarea
            value={formData.description}
            onChange={(e) => setFormData((prev) => ({ ...prev, description: e.target.value }))}
            placeholder="Describe your project"
            className="input min-h-[100px] resize-none"
            required
          />
        </div>
        <div>
          <label className="label">End Date (Optional)</label>
          <input
            type="date"
            value={formData.endDate}
            onChange={(e) => setFormData((prev) => ({ ...prev, endDate: e.target.value }))}
            className="input"
          />
        </div>
        <div className="flex justify-end gap-3 pt-4">
          <button type="button" onClick={onClose} className="btn-secondary">
            Cancel
          </button>
          <button type="submit" disabled={isLoading} className="btn-primary">
            {isLoading ? 'Creating...' : 'Create Project'}
          </button>
        </div>
      </form>
    </Modal>
  );
}
