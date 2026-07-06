import { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import { ChevronLeft, ChevronRight } from 'lucide-react';
import { tasksApi } from '../lib/tasksApi';
import { isOverdue } from '../lib/utils';
import type { Task } from '../types';

export default function Calendar() {
  const [tasks, setTasks] = useState<Task[]>([]);
  const [currentDate, setCurrentDate] = useState(new Date());
  const [isLoading, setIsLoading] = useState(true);

  useEffect(() => {
    fetchTasks();
  }, []);

  async function fetchTasks() {
    setIsLoading(true);
    try {
      const data = await tasksApi.getAll();
      setTasks(data);
    } catch (error: any) {
      console.error('Failed to fetch tasks:', error);
    } finally {
      setIsLoading(false);
    }
  }

  const getDaysInMonth = (date: Date) => {
    return new Date(date.getFullYear(), date.getMonth() + 1, 0).getDate();
  };

  const getFirstDayOfMonth = (date: Date) => {
    return new Date(date.getFullYear(), date.getMonth(), 1).getDay();
  };

  const prevMonth = () => {
    setCurrentDate(new Date(currentDate.getFullYear(), currentDate.getMonth() - 1));
  };

  const nextMonth = () => {
    setCurrentDate(new Date(currentDate.getFullYear(), currentDate.getMonth() + 1));
  };

  const getTasksForDay = (day: number) => {
    return tasks.filter((task) => {
      if (!task.dueDate) return false;
      const dueDate = new Date(task.dueDate);
      return (
        dueDate.getFullYear() === currentDate.getFullYear() &&
        dueDate.getMonth() === currentDate.getMonth() &&
        dueDate.getDate() === day
      );
    });
  };

  const monthNames = [
    'January', 'February', 'March', 'April', 'May', 'June',
    'July', 'August', 'September', 'October', 'November', 'December'
  ];

  const dayNames = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];

  const daysInMonth = getDaysInMonth(currentDate);
  const firstDay = getFirstDayOfMonth(currentDate);
  const today = new Date();

  const calendarDays = [];
  for (let i = 0; i < firstDay; i++) {
    calendarDays.push({ day: null, tasks: [] });
  }
  for (let day = 1; day <= daysInMonth; day++) {
    calendarDays.push({ day, tasks: getTasksForDay(day) });
  }

  if (isLoading) {
    return (
      <div className="flex items-center justify-center h-64">
        <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-primary-600"></div>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold text-secondary-900">Calendar</h1>
          <p className="text-secondary-600 mt-1">View and manage tasks by date</p>
        </div>
      </div>

      {/* Calendar */}
      <div className="card p-6">
        {/* Month Navigation */}
        <div className="flex items-center justify-between mb-6">
          <button onClick={prevMonth} className="btn-ghost btn-sm">
            <ChevronLeft className="w-5 h-5" />
          </button>
          <h2 className="text-xl font-semibold text-secondary-900">
            {monthNames[currentDate.getMonth()]} {currentDate.getFullYear()}
          </h2>
          <button onClick={nextMonth} className="btn-ghost btn-sm">
            <ChevronRight className="w-5 h-5" />
          </button>
        </div>

        {/* Calendar Grid */}
        <div className="grid grid-cols-7 gap-1">
          {/* Day Headers */}
          {dayNames.map((day) => (
            <div
              key={day}
              className="text-center text-sm font-medium text-secondary-500 py-2"
            >
              {day}
            </div>
          ))}

          {/* Calendar Days */}
          {calendarDays.map((item, index) => {
            const isToday =
              item.day === today.getDate() &&
              currentDate.getMonth() === today.getMonth() &&
              currentDate.getFullYear() === today.getFullYear();

            return (
              <div
                key={index}
                className={`min-h-24 p-2 rounded-lg transition-colors ${
                  item.day === null ? '' : isToday ? 'bg-primary-50 ring-2 ring-primary-200' : 'bg-secondary-50 hover:bg-secondary-100'
                }`}
              >
                {item.day !== null && (
                  <>
                    <span
                      className={`text-sm font-medium block mb-2 ${
                        isToday ? 'text-primary-700' : 'text-secondary-700'
                      }`}
                    >
                      {item.day}
                    </span>
                    <div className="space-y-1">
                      {item.tasks.slice(0, 3).map((task) => {
                        const project = task.project as any;
                        return (
                          <Link
                            key={task._id}
                            to={project?.id ? `/projects/${project.id}` : '/tasks'}
                            className={`block text-xs p-1.5 rounded truncate transition-colors ${
                              task.status === 'done'
                                ? 'bg-success-100 text-success-700 hover:bg-success-200'
                                : isOverdue(task.dueDate)
                                ? 'bg-error-100 text-error-700 hover:bg-error-200'
                                : 'bg-primary-100 text-primary-700 hover:bg-primary-200'
                            }`}
                          >
                            {task.title}
                          </Link>
                        );
                      })}
                      {item.tasks.length > 3 && (
                        <span className="text-xs text-secondary-500 px-1">
                          +{item.tasks.length - 3} more
                        </span>
                      )}
                    </div>
                  </>
                )}
              </div>
            );
          })}
        </div>
      </div>

      {/* Legend */}
      <div className="card p-4">
        <div className="flex items-center gap-6 text-sm flex-wrap">
          <div className="flex items-center gap-2">
            <div className="w-4 h-4 rounded bg-primary-100" />
            <span className="text-secondary-600">Active</span>
          </div>
          <div className="flex items-center gap-2">
            <div className="w-4 h-4 rounded bg-error-100" />
            <span className="text-secondary-600">Overdue</span>
          </div>
          <div className="flex items-center gap-2">
            <div className="w-4 h-4 rounded bg-success-100" />
            <span className="text-secondary-600">Completed</span>
          </div>
        </div>
      </div>

      {/* Upcoming Tasks List */}
      <div className="card">
        <div className="p-4 border-b border-secondary-200">
          <h3 className="font-semibold text-secondary-900">Tasks This Month</h3>
        </div>
        <div className="divide-y divide-secondary-100">
          {tasks
            .filter(t => {
              if (!t.dueDate) return false;
              const d = new Date(t.dueDate);
              return d.getMonth() === currentDate.getMonth() && d.getFullYear() === currentDate.getFullYear();
            })
            .sort((a, b) => new Date(a.dueDate!).getTime() - new Date(b.dueDate!).getTime())
            .slice(0, 10)
            .map(task => {
              const project = task.project as any;
              return (
                <Link
                  key={task._id}
                  to={project?.id ? `/projects/${project.id}` : '/tasks'}
                  className="flex items-center gap-4 p-4 hover:bg-secondary-50 transition-colors"
                >
                  <div className="flex-1 min-w-0">
                    <p className="font-medium text-secondary-900 truncate">{task.title}</p>
                    <p className="text-sm text-secondary-500">
                      {project?.name || 'Unknown project'}
                    </p>
                  </div>
                  <div className="text-right">
                    <p className="text-sm text-secondary-900">{task.dueDate}</p>
                    <span className={`badge ${
                      task.status === 'done' ? 'badge-success' :
                      isOverdue(task.dueDate) ? 'badge-error' : 'badge-primary'
                    }`}>
                      {task.status}
                    </span>
                  </div>
                </Link>
              );
            })}
          {tasks.filter(t => {
            if (!t.dueDate) return false;
            const d = new Date(t.dueDate);
            return d.getMonth() === currentDate.getMonth() && d.getFullYear() === currentDate.getFullYear();
          }).length === 0 && (
            <div className="p-8 text-center text-secondary-500">
              No tasks scheduled for this month
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
