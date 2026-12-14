import { useState, useEffect, useCallback } from 'react';
import api, { getApiError } from '../api/client';
import { useToast } from '../context/ToastContext';
import { PriorityBadge } from '../components/ui/Badge';
import TaskDetailModal from '../components/tasks/TaskDetailModal';
import CreateTaskModal from '../components/tasks/CreateTaskModal';
import EmptyState from '../components/ui/EmptyState';
import { getDeadlineMeta } from '../utils/formatters';
import {
  Plus,
  CheckCircle2,
  Circle,
  Calendar,
  CheckSquare,
  Search,
} from 'lucide-react';

export default function MyTasksPage() {
  const { toast } = useToast();

  const [tasks, setTasks] = useState([]);
  const [projects, setProjects] = useState([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');
  const [priorityFilter, setPriorityFilter] = useState('all');
  const [showCompleted, setShowCompleted] = useState(true);

  const [selectedTaskId, setSelectedTaskId] = useState('');
  const [createOpen, setCreateOpen] = useState(false);

  const loadMyTasks = useCallback(async () => {
    setLoading(true);
    try {
      const [tasksRes, projRes] = await Promise.all([
        api.get('/tasks', { params: { assignedToMe: 'true' } }),
        api.get('/projects'),
      ]);
      setTasks(tasksRes.data.tasks || []);
      setProjects(projRes.data.projects || []);
    } catch (err) {
      toast(getApiError(err, 'Failed to load your tasks.'), 'error');
    } finally {
      setLoading(false);
    }
  }, [toast]);

  useEffect(() => {
    loadMyTasks();
  }, [loadMyTasks]);

  const handleToggleDone = async (e, task) => {
    e.stopPropagation();
    const nextStatus = task.status === 'completed' ? 'todo' : 'completed';
    try {
      const { data } = await api.patch(`/tasks/${task._id}`, { status: nextStatus });
      setTasks((prev) => prev.map((t) => (t._id === task._id ? { ...t, ...data.task } : t)));
      toast(
        nextStatus === 'completed'
          ? `${task.taskCode} marked complete.`
          : `${task.taskCode} reopened.`,
        'success'
      );
    } catch (err) {
      toast(getApiError(err, 'Failed to update status.'), 'error');
    }
  };

  const filtered = tasks.filter((t) => {
    if (!showCompleted && t.status === 'completed') return false;
    if (priorityFilter !== 'all' && t.priority !== priorityFilter) return false;
    if (search.trim()) {
      const q = search.trim().toLowerCase();
      if (!t.title.toLowerCase().includes(q) && !t.taskCode.toLowerCase().includes(q)) return false;
    }
    return true;
  });

  const groups = [
    {
      key: 'in_progress',
      title: 'In Progress',
      items: filtered.filter((t) => t.status === 'in_progress'),
    },
    { key: 'review', title: 'In Review', items: filtered.filter((t) => t.status === 'review') },
    {
      key: 'todo',
      title: 'To Do & Other Open',
      items: filtered.filter((t) => !['in_progress', 'review', 'completed'].includes(t.status)),
    },
    ...(showCompleted
      ? [
          {
            key: 'completed',
            title: 'Completed',
            items: filtered.filter((t) => t.status === 'completed'),
          },
        ]
      : []),
  ];

  const selectedTaskObj = tasks.find((t) => t._id === selectedTaskId);
  const selectedProject = projects.find(
    (p) => p._id === (selectedTaskObj?.project?._id || selectedTaskObj?.project)
  );

  return (
    <div className="space-y-6">
      <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
        <div>
          <h1 className="text-xl font-semibold tracking-tight text-gray-900 dark:text-gray-100">
            My Tasks
          </h1>
          <p className="mt-0.5 text-sm text-gray-500 dark:text-gray-400">
            All tasks assigned to you across your active workspaces.
          </p>
        </div>

        <button
          type="button"
          onClick={() => setCreateOpen(true)}
          disabled={projects.length === 0}
          className="btn-primary"
        >
          <Plus className="h-4 w-4" />
          New task
        </button>
      </div>

      {/* Filter Bar */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex flex-wrap items-center gap-2">
          <div className="relative">
            <Search className="pointer-events-none absolute left-2.5 top-2.5 h-3.5 w-3.5 text-gray-400" />
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search my tasks..."
              className="input-field w-52 py-1.5 pl-8 text-xs"
            />
          </div>
          <select
            value={priorityFilter}
            onChange={(e) => setPriorityFilter(e.target.value)}
            className="input-field w-auto py-1.5 text-xs"
          >
            <option value="all">All priorities</option>
            <option value="Urgent">Urgent</option>
            <option value="High">High</option>
            <option value="Medium">Medium</option>
            <option value="Low">Low</option>
          </select>
        </div>

        <label className="inline-flex cursor-pointer items-center gap-2 text-xs text-gray-600 dark:text-gray-400">
          <input
            type="checkbox"
            checked={showCompleted}
            onChange={(e) => setShowCompleted(e.target.checked)}
            className="rounded border-gray-300 text-accent-600 focus:ring-accent-500 dark:border-obsidian-700 dark:bg-obsidian-900"
          />
          Show completed
        </label>
      </div>

      {loading ? (
        <div className="space-y-3">
          {[1, 2, 3].map((i) => (
            <div
              key={i}
              className="h-16 rounded-xl border border-gray-200 skeleton-shimmer dark:border-obsidian-700"
            />
          ))}
        </div>
      ) : filtered.length === 0 ? (
        <EmptyState
          title="No tasks found"
          description="Tasks assigned to you across your workspaces will appear here grouped by status."
          icon={CheckCircle2}
          action={
            projects.length > 0 && (
              <button
                type="button"
                onClick={() => setCreateOpen(true)}
                className="btn-primary text-xs"
              >
                <Plus className="h-4 w-4" />
                Create a task
              </button>
            )
          }
        />
      ) : (
        <div className="space-y-6">
          {groups.map(
            (group) =>
              group.items.length > 0 && (
                <div key={group.key} className="space-y-2">
                  <div className="flex items-center gap-2 px-1">
                    <h2 className="text-xs font-semibold uppercase tracking-wider text-gray-500 dark:text-gray-400">
                      {group.title}
                    </h2>
                    <span className="rounded-full bg-gray-200/70 px-2 py-0.5 text-[11px] font-medium text-gray-600 dark:bg-obsidian-800 dark:text-gray-300">
                      {group.items.length}
                    </span>
                  </div>

                  <div className="card divide-y divide-gray-100 overflow-hidden dark:divide-obsidian-700">
                    {group.items.map((task) => {
                      const done = task.checklist?.filter((c) => c.completed).length || 0;
                      const total = task.checklist?.length || 0;
                      const meta = getDeadlineMeta(task.deadline, task.status);
                      const isDone = task.status === 'completed';

                      return (
                        <div
                          key={task._id}
                          onClick={() => setSelectedTaskId(task._id)}
                          className="flex cursor-pointer flex-wrap items-center justify-between gap-3 px-4 py-3 transition-colors hover:bg-gray-50/70 dark:hover:bg-obsidian-800/60"
                        >
                          <div className="flex min-w-0 flex-1 items-center gap-3">
                            <button
                              type="button"
                              onClick={(e) => handleToggleDone(e, task)}
                              className="shrink-0 text-gray-400 transition-colors hover:text-accent-600 dark:text-gray-500 dark:hover:text-accent-400"
                              title={isDone ? 'Reopen task' : 'Mark completed'}
                            >
                              {isDone ? (
                                <CheckCircle2 className="h-4.5 w-4.5 text-emerald-600 dark:text-emerald-400" />
                              ) : (
                                <Circle className="h-4.5 w-4.5" />
                              )}
                            </button>
                            <span className="shrink-0 font-mono text-[11px] font-medium text-gray-400 dark:text-gray-500">
                              {task.taskCode}
                            </span>
                            <span
                              className={`truncate text-sm font-medium ${
                                isDone
                                  ? 'text-gray-400 line-through dark:text-gray-500'
                                  : 'text-gray-900 dark:text-gray-100'
                              }`}
                            >
                              {task.title}
                            </span>
                            <span className="hidden rounded bg-gray-100 px-2 py-0.5 text-[11px] text-gray-500 dark:bg-obsidian-800 dark:text-gray-400 sm:inline">
                              {task.project?.name}
                            </span>
                          </div>

                          <div className="flex items-center gap-3 text-xs">
                            {total > 0 && (
                              <span className="inline-flex items-center gap-1 text-[11px] text-gray-500 dark:text-gray-400">
                                <CheckSquare className="h-3.5 w-3.5 text-gray-400" />
                                {done}/{total}
                              </span>
                            )}
                            <PriorityBadge priority={task.priority} />
                            {task.deadline && (
                              <span
                                className={`inline-flex items-center gap-1 text-[11px] ${
                                  meta.tone === 'danger'
                                    ? 'font-medium text-red-600 dark:text-red-400'
                                    : meta.tone === 'warning'
                                    ? 'font-medium text-amber-600 dark:text-amber-400'
                                    : 'text-gray-500 dark:text-gray-400'
                                }`}
                              >
                                <Calendar className="h-3.5 w-3.5" />
                                {meta.label}
                              </span>
                            )}
                          </div>
                        </div>
                      );
                    })}
                  </div>
                </div>
              )
          )}
        </div>
      )}

      <CreateTaskModal
        open={createOpen}
        onClose={() => setCreateOpen(false)}
        projects={projects}
        onCreated={() => loadMyTasks()}
      />

      <TaskDetailModal
        taskId={selectedTaskId}
        open={Boolean(selectedTaskId)}
        onClose={() => setSelectedTaskId('')}
        projectColumns={selectedProject?.columns || []}
        workspaceMembers={selectedProject?.members || []}
        onTaskUpdated={(updated) =>
          setTasks((prev) => prev.map((t) => (t._id === updated._id ? { ...t, ...updated } : t)))
        }
        onTaskDeleted={(deletedId) =>
          setTasks((prev) => prev.filter((t) => t._id !== deletedId))
        }
      />
    </div>
  );
}
