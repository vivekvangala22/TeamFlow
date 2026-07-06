import { useState, useEffect } from 'react';
import {
  FolderKanban,
  CheckCircle2,
  Clock,
  AlertTriangle,
  TrendingUp,
  ArrowRight,
} from 'lucide-react';
import {
  BarChart,
  Bar,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  ResponsiveContainer,
  PieChart,
  Pie,
  Cell,
  LineChart,
  Line,
} from 'recharts';
import { Link } from 'react-router-dom';
import { dashboardApi } from '../lib/dashboardApi';
import { formatDate, formatDistanceToNow } from '../lib/utils';
import type { Task, Activity } from '../types';
import TaskBadge from '../components/shared/TaskBadge';

const COLORS = {
  primary: '#3b82f6',
  success: '#22c55e',
  warning: '#f59e0b',
  error: '#ef4444',
  secondary: '#64748b',
};

const STATUS_COLORS: Record<string, string> = {
  todo: '#64748b',
  in_progress: '#3b82f6',
  review: '#f59e0b',
  done: '#22c55e',
};

const PRIORITY_COLORS: Record<string, string> = {
  low: '#22c55e',
  medium: '#64748b',
  high: '#f59e0b',
  urgent: '#ef4444',
};

export default function Dashboard() {
  const [stats, setStats] = useState<any>(null);
  const [recentActivity, setRecentActivity] = useState<Activity[]>([]);
  const [overdueTasks, setOverdueTasks] = useState<Task[]>([]);
  const [upcomingDeadlines, setUpcomingDeadlines] = useState<Task[]>([]);
  const [isLoading, setIsLoading] = useState(true);

  useEffect(() => {
    fetchDashboardData();
  }, []);

  async function fetchDashboardData() {
    setIsLoading(true);
    try {
      const [statsData, activityData, overdueData, deadlinesData] = await Promise.all([
        dashboardApi.getStats(),
        dashboardApi.getRecentActivity(),
        dashboardApi.getOverdueTasks(),
        dashboardApi.getUpcomingDeadlines(),
      ]);

      setStats(statsData);
      setRecentActivity(activityData);
      setOverdueTasks(overdueData);
      setUpcomingDeadlines(deadlinesData);
    } catch (error: any) {
      console.error('Failed to fetch dashboard data:', error);
    } finally {
      setIsLoading(false);
    }
  }

  if (isLoading) {
    return (
      <div className="flex items-center justify-center h-96">
        <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-primary-600"></div>
      </div>
    );
  }

  const summary = stats?.summary || {
    totalProjects: 0,
    totalTasks: 0,
    completedTasks: 0,
    pendingTasks: 0,
    overdueTasks: 0,
  };

  const statusDistribution = stats?.statusDistribution || [];
  const priorityDistribution = stats?.priorityDistribution || [];
  const completionTrend = stats?.completionTrend || [];

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold text-secondary-900">Dashboard</h1>
          <p className="text-secondary-600 mt-1">Welcome back! Here's your project overview.</p>
        </div>
        <button onClick={fetchDashboardData} className="btn-secondary">
          Refresh
        </button>
      </div>

      {/* Summary Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="card p-6 hover:shadow-lg transition-shadow">
          <div className="flex items-center gap-4">
            <div className="w-12 h-12 rounded-xl bg-gradient-to-br from-primary-100 to-primary-200 flex items-center justify-center">
              <FolderKanban className="w-6 h-6 text-primary-600" />
            </div>
            <div>
              <p className="text-sm text-secondary-600">Total Projects</p>
              <p className="text-2xl font-bold text-secondary-900">{summary.totalProjects}</p>
            </div>
          </div>
        </div>

        <div className="card p-6 hover:shadow-lg transition-shadow">
          <div className="flex items-center gap-4">
            <div className="w-12 h-12 rounded-xl bg-gradient-to-br from-success-100 to-success-200 flex items-center justify-center">
              <CheckCircle2 className="w-6 h-6 text-success-600" />
            </div>
            <div>
              <p className="text-sm text-secondary-600">Completed Tasks</p>
              <p className="text-2xl font-bold text-secondary-900">{summary.completedTasks}</p>
            </div>
          </div>
        </div>

        <div className="card p-6 hover:shadow-lg transition-shadow">
          <div className="flex items-center gap-4">
            <div className="w-12 h-12 rounded-xl bg-gradient-to-br from-warning-100 to-warning-200 flex items-center justify-center">
              <Clock className="w-6 h-6 text-warning-600" />
            </div>
            <div>
              <p className="text-sm text-secondary-600">Pending Tasks</p>
              <p className="text-2xl font-bold text-secondary-900">{summary.pendingTasks}</p>
            </div>
          </div>
        </div>

        <div className="card p-6 hover:shadow-lg transition-shadow">
          <div className="flex items-center gap-4">
            <div className="w-12 h-12 rounded-xl bg-gradient-to-br from-error-100 to-error-200 flex items-center justify-center">
              <AlertTriangle className="w-6 h-6 text-error-600" />
            </div>
            <div>
              <p className="text-sm text-secondary-600">Overdue Tasks</p>
              <p className="text-2xl font-bold text-error-600">{summary.overdueTasks}</p>
            </div>
          </div>
        </div>
      </div>

      {/* Charts Row */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Status Distribution */}
        <div className="card p-6">
          <h3 className="text-lg font-semibold text-secondary-900 mb-4">Status Distribution</h3>
          <div className="h-64">
            {statusDistribution.length > 0 && (
              <ResponsiveContainer width="100%" height="100%">
                <PieChart>
                  <Pie
                    data={statusDistribution.map((item: any) => ({
                      name: item._id?.replace('_', ' ') || 'Unknown',
                      value: item.count,
                      color: STATUS_COLORS[item._id] || COLORS.secondary,
                    }))}
                    cx="50%"
                    cy="50%"
                    innerRadius={60}
                    outerRadius={80}
                    fill="#8884d8"
                    paddingAngle={5}
                    dataKey="value"
                  >
                    {statusDistribution.map((item: any, index: number) => (
                      <Cell key={`cell-${index}`} fill={STATUS_COLORS[item._id] || COLORS.secondary} />
                    ))}
                  </Pie>
                  <Tooltip />
                </PieChart>
              </ResponsiveContainer>
            )}
          </div>
          <div className="grid grid-cols-2 gap-2 mt-2">
            {statusDistribution.map((item: any) => (
              <div key={item._id} className="flex items-center gap-2 text-sm">
                <div
                  className="w-3 h-3 rounded-full"
                  style={{ backgroundColor: STATUS_COLORS[item._id] || COLORS.secondary }}
                />
                <span className="text-secondary-600 capitalize">{item._id?.replace('_', ' ')}</span>
                <span className="font-medium text-secondary-900">{item.count}</span>
              </div>
            ))}
          </div>
        </div>

        {/* Priority Distribution */}
        <div className="card p-6">
          <h3 className="text-lg font-semibold text-secondary-900 mb-4">Priority Distribution</h3>
          <div className="h-64">
            {priorityDistribution.length > 0 && (
              <ResponsiveContainer width="100%" height="100%">
                <BarChart
                  data={priorityDistribution.map((item: any) => ({
                    name: item._id || 'Unknown',
                    count: item.count,
                    fill: PRIORITY_COLORS[item._id] || COLORS.secondary,
                  }))}
                  layout="vertical"
                >
                  <CartesianGrid strokeDasharray="3 3" />
                  <XAxis type="number" />
                  <YAxis dataKey="name" type="category" width={70} />
                  <Tooltip />
                  <Bar dataKey="count" radius={[0, 4, 4, 0]} />
                </BarChart>
              </ResponsiveContainer>
            )}
          </div>
        </div>

        {/* Completion Trend */}
        <div className="card p-6">
          <h3 className="text-lg font-semibold text-secondary-900 mb-4">Completion Trend</h3>
          <div className="h-64">
            {completionTrend.length > 0 ? (
              <ResponsiveContainer width="100%" height="100%">
                <LineChart
                  data={completionTrend.map((item: any) => ({
                    name: `${item._id.month}/${item._id.day}`,
                    count: item.count,
                  }))}
                >
                  <CartesianGrid strokeDasharray="3 3" />
                  <XAxis dataKey="name" />
                  <YAxis />
                  <Tooltip />
                  <Line
                    type="monotone"
                    dataKey="count"
                    stroke={COLORS.primary}
                    strokeWidth={2}
                    dot={{ fill: COLORS.primary }}
                  />
                </LineChart>
              </ResponsiveContainer>
            ) : (
              <div className="flex items-center justify-center h-full text-secondary-500">
                Not enough data
              </div>
            )}
          </div>
        </div>
      </div>

      {/* Bottom Row */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Overdue Tasks */}
        <div className="card">
          <div className="p-4 border-b border-secondary-200 flex items-center justify-between">
            <h3 className="font-semibold text-secondary-900">Overdue Tasks</h3>
            <Link to="/tasks?status=overdue" className="text-sm text-primary-600 hover:text-primary-700">
              View all
            </Link>
          </div>
          <div className="p-4">
            {overdueTasks.length === 0 ? (
              <div className="py-8 text-center text-secondary-500">
                <CheckCircle2 className="w-12 h-12 mx-auto mb-3 text-success-500" />
                <p>No overdue tasks!</p>
              </div>
            ) : (
              <div className="space-y-3">
                {overdueTasks.slice(0, 5).map((task) => (
                  <Link
                    key={task._id}
                    to={`/projects/${(task.project as any)?.id || task.project}`}
                    className="flex items-center gap-3 p-3 rounded-lg hover:bg-secondary-50 transition-colors"
                  >
                    <div className="flex-1 min-w-0">
                      <p className="font-medium text-secondary-900 truncate">{task.title}</p>
                      <p className="text-xs text-secondary-500">
                        Due: {formatDate(task.dueDate)}
                      </p>
                    </div>
                    <TaskBadge priority={task.priority} />
                  </Link>
                ))}
              </div>
            )}
          </div>
        </div>

        {/* Recent Activity */}
        <div className="card">
          <div className="p-4 border-b border-secondary-200 flex items-center justify-between">
            <h3 className="font-semibold text-secondary-900">Recent Activity</h3>
            <Link to="/notifications" className="text-sm text-primary-600 hover:text-primary-700">
              View all
            </Link>
          </div>
          <div className="p-4">
            {recentActivity.length === 0 ? (
              <div className="py-8 text-center text-secondary-500">
                <TrendingUp className="w-12 h-12 mx-auto mb-3 text-secondary-400" />
                <p>No recent activity</p>
              </div>
            ) : (
              <div className="space-y-3">
                {recentActivity.slice(0, 6).map((activity) => {
                  const activityUser = activity.user as any;
                  return (
                    <div
                      key={activity._id}
                      className="flex items-start gap-3 text-sm"
                    >
                      <div className="w-8 h-8 rounded-full bg-gradient-to-br from-primary-400 to-primary-600 flex items-center justify-center text-white text-xs font-medium flex-shrink-0">
                        {activityUser?.name?.charAt(0)?.toUpperCase() || '?'}
                      </div>
                      <div className="flex-1 min-w-0">
                        <p className="text-secondary-900">{activity.description}</p>
                        <p className="text-xs text-secondary-500">{formatDistanceToNow(activity.createdAt)}</p>
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </div>
        </div>
      </div>

      {/* Upcoming Deadlines */}
      <div className="card">
        <div className="p-4 border-b border-secondary-200 flex items-center justify-between">
          <h3 className="font-semibold text-secondary-900">Upcoming Deadlines</h3>
          <Link to="/calendar" className="text-sm text-primary-600 hover:text-primary-700 flex items-center gap-1">
            Calendar <ArrowRight className="w-3 h-3" />
          </Link>
        </div>
        <div className="p-4">
          {upcomingDeadlines.length === 0 ? (
            <div className="py-8 text-center text-secondary-500">No upcoming deadlines this week</div>
          ) : (
            <div className="grid gap-3 md:grid-cols-2 lg:grid-cols-3">
              {upcomingDeadlines.slice(0, 6).map((task) => (
                <Link
                  key={task._id}
                  to={`/projects/${(task.project as any)?.id || task.project}`}
                  className="p-4 rounded-lg border border-secondary-200 hover:border-primary-300 hover:shadow-sm transition-all"
                >
                  <p className="font-medium text-secondary-900 mb-1 truncate">{task.title}</p>
                  <div className="flex items-center gap-2 mt-2">
                    <TaskBadge status={task.status} />
                    <span className="text-xs text-secondary-600">Due: {formatDate(task.dueDate)}</span>
                  </div>
                </Link>
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
