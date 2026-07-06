import { useState, useEffect } from 'react';
import {
  DndContext,
  DragOverlay,
  closestCorners,
  KeyboardSensor,
  PointerSensor,
  useSensor,
  useSensors,
  DragStartEvent,
  DragEndEvent,
  DragOverEvent,
} from '@dnd-kit/core';
import {
  SortableContext,
  sortableKeyboardCoordinates,
  useSortable,
  verticalListSortingStrategy,
} from '@dnd-kit/sortable';
import { CSS } from '@dnd-kit/utilities';
import toast from 'react-hot-toast';
import { tasksApi } from '../../lib/tasksApi';
import type { Task, TaskStatus } from '../../types';
import TaskBadge from '../shared/TaskBadge';

const COLUMNS: { id: TaskStatus; title: string; color: string }[] = [
  { id: 'todo', title: 'To Do', color: 'bg-secondary-100' },
  { id: 'in_progress', title: 'In Progress', color: 'bg-primary-100' },
  { id: 'review', title: 'Review', color: 'bg-warning-100' },
  { id: 'done', title: 'Done', color: 'bg-success-100' },
];

interface KanbanBoardProps {
  tasks: Task[];
  projectId?: string;
  onTaskUpdate: () => void;
  onTaskClick?: (task: Task) => void;
}

export default function KanbanBoard({ tasks, onTaskUpdate, onTaskClick }: KanbanBoardProps) {
  const [localTasks, setLocalTasks] = useState<Task[]>(tasks);
  const [activeTask, setActiveTask] = useState<Task | null>(null);

  const sensors = useSensors(
    useSensor(PointerSensor, {
      activationConstraint: {
        distance: 8,
      },
    }),
    useSensor(KeyboardSensor, {
      coordinateGetter: sortableKeyboardCoordinates,
    })
  );

  useEffect(() => {
    setLocalTasks(tasks);
  }, [tasks]);

  const getTasksByStatus = (status: TaskStatus) =>
    localTasks.filter((t) => t.status === status);

  function findColumnByTaskId(taskId: string): TaskStatus | undefined {
    return localTasks.find((t) => t._id === taskId)?.status;
  }

  function handleDragStart(event: DragStartEvent) {
    const { active } = event;
    const task = localTasks.find((t) => t._id === active.id);
    setActiveTask(task || null);
  }

  function handleDragOver(event: DragOverEvent) {
    const { active, over } = event;
    if (!over) return;

    const activeId = active.id as string;
    const overId = over.id as string;

    const activeStatus = findColumnByTaskId(activeId);
    let overStatus: TaskStatus | undefined;

    // Check if dropped over a column
    if (COLUMNS.some(col => col.id === overId)) {
      overStatus = overId as TaskStatus;
    } else {
      overStatus = findColumnByTaskId(overId);
    }

    if (!activeStatus || !overStatus || activeStatus === overStatus) return;

    // Optimistic update
    setLocalTasks((prev) =>
      prev.map((t) =>
        t._id === activeId ? { ...t, status: overStatus! } : t
      )
    );
  }

  async function handleDragEnd(event: DragEndEvent) {
    const { active, over } = event;
    setActiveTask(null);

    if (!over) return;

    const activeId = active.id as string;
    const overId = over.id as string;

    const activeStatus = findColumnByTaskId(activeId);
    let newStatus: TaskStatus | undefined;

    // Check if dropped over a column
    if (COLUMNS.some(col => col.id === overId)) {
      newStatus = overId as TaskStatus;
    } else {
      newStatus = findColumnByTaskId(overId);
    }

    if (!activeStatus || !newStatus || activeStatus === newStatus) return;

    // Already updated optimistically in handleDragOver
    try {
      await tasksApi.updateStatus(activeId, newStatus);
      toast.success('Task status updated');
      onTaskUpdate();
    } catch (error: any) {
      // Revert on error
      setLocalTasks(tasks);
      toast.error(error.message || 'Failed to update task');
    }
  }

  return (
    <DndContext
      sensors={sensors}
      collisionDetection={closestCorners}
      onDragStart={handleDragStart}
      onDragOver={handleDragOver}
      onDragEnd={handleDragEnd}
    >
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
        {COLUMNS.map((column) => (
          <KanbanColumn
            key={column.id}
            column={column}
            tasks={getTasksByStatus(column.id)}
            onTaskClick={onTaskClick}
          />
        ))}
      </div>

      <DragOverlay>
        {activeTask ? (
          <div className="kanban-card shadow-xl rotate-3 scale-105">
            <KanbanTaskCardContent task={activeTask} />
          </div>
        ) : null}
      </DragOverlay>
    </DndContext>
  );
}

interface KanbanColumnProps {
  column: typeof COLUMNS[0];
  tasks: Task[];
  onTaskClick?: (task: Task) => void;
}

function KanbanColumn({ column, tasks, onTaskClick }: KanbanColumnProps) {
  const { setNodeRef } = useSortable({
    id: column.id,
    data: {
      type: 'column',
      column,
    },
  });

  return (
    <div className="flex flex-col h-full">
      <div className={`px-3 py-2 rounded-t-xl ${column.color}`}>
        <div className="flex items-center justify-between">
          <h3 className="font-semibold text-secondary-700">{column.title}</h3>
          <span className="text-xs text-secondary-600 bg-white px-2.5 py-1 rounded-full font-medium shadow-sm">
            {tasks.length}
          </span>
        </div>
      </div>
      <SortableContext items={tasks.map(t => t._id)} strategy={verticalListSortingStrategy}>
        <div
          ref={setNodeRef}
          className="flex-1 p-2 rounded-b-xl bg-secondary-50 min-h-[200px] space-y-2"
        >
          {tasks.map((task) => (
            <SortableTaskCard
              key={task._id}
              task={task}
              onClick={() => onTaskClick?.(task)}
            />
          ))}
          {tasks.length === 0 && (
            <div className="flex items-center justify-center h-20 text-secondary-400 text-sm border-2 border-dashed border-secondary-200 rounded-lg">
              No tasks
            </div>
          )}
        </div>
      </SortableContext>
    </div>
  );
}

interface SortableTaskCardProps {
  task: Task;
  onClick: () => void;
}

function SortableTaskCard({ task, onClick }: SortableTaskCardProps) {
  const {
    attributes,
    listeners,
    setNodeRef,
    transform,
    transition,
    isDragging,
  } = useSortable({
    id: task._id,
    data: {
      type: 'task',
      task,
    },
  });

  const style = {
    transform: CSS.Transform.toString(transform),
    transition,
    opacity: isDragging ? 0.5 : 1,
  };

  return (
    <div
      ref={setNodeRef}
      style={style}
      {...attributes}
      {...listeners}
      onClick={onClick}
      className={`kanban-card cursor-grab active:cursor-grabbing transition-all ${
        isDragging ? 'shadow-lg' : 'hover:shadow-md'
      }`}
    >
      <KanbanTaskCardContent task={task} />
    </div>
  );
}

function KanbanTaskCardContent({ task }: { task: Task }) {
  const assigneeData = task.assignee as any;
  const projectData = task.project as any;

  return (
    <div className="space-y-2">
      <div className="flex items-start justify-between gap-2">
        <h4 className="font-medium text-secondary-900 text-sm line-clamp-2">{task.title}</h4>
        <TaskBadge priority={task.priority} size="sm" />
      </div>

      {projectData?.name && (
        <p className="text-xs text-primary-600 font-medium">{projectData.name}</p>
      )}

      {task.description && (
        <p className="text-xs text-secondary-500 line-clamp-2">{task.description}</p>
      )}

      <div className="flex items-center justify-between pt-2 border-t border-secondary-100">
        <div className="flex items-center gap-1 flex-wrap">
          {task.labels?.slice(0, 2).map((label, i) => (
            <span key={i} className="px-1.5 py-0.5 text-xs bg-secondary-100 text-secondary-600 rounded">
              {label}
            </span>
          ))}
          {task.labels && task.labels.length > 2 && (
            <span className="text-xs text-secondary-400">+{task.labels.length - 2}</span>
          )}
        </div>
        {assigneeData ? (
          <div
            className="w-6 h-6 rounded-full bg-gradient-to-br from-primary-400 to-primary-600 flex items-center justify-center text-white text-xs font-medium"
            title={assigneeData.name}
          >
            {assigneeData.name?.charAt(0)?.toUpperCase()}
          </div>
        ) : (
          <div className="w-6 h-6 rounded-full bg-secondary-200 flex items-center justify-center text-secondary-400 text-xs">
            ?
          </div>
        )}
      </div>
    </div>
  );
}
