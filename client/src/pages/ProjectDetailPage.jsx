import { useState, useEffect, useCallback } from 'react';
import { useParams, useNavigate, useSearchParams } from 'react-router-dom';
import api, { getApiError } from '../api/client';
import { useToast } from '../context/ToastContext';
import { AvatarGroup } from '../components/ui/Avatar';
import { PriorityBadge, StatusPill } from '../components/ui/Badge';
import KanbanBoard from '../components/kanban/KanbanBoard';
import CreateTaskModal from '../components/tasks/CreateTaskModal';
import TaskDetailModal from '../components/tasks/TaskDetailModal';
import { CompletionRing } from '../components/dashboard/AnalyticsCharts';
import { formatFullDate, getDeadlineMeta } from '../utils/formatters';
import {
  ArrowLeft,
  Plus,
  LayoutGrid,
  List,
  Search,
  Calendar,
  CheckSquare,
  MessageSquare,
} from 'lucide-react';

export default function ProjectDetailPage() {
  const { id } = useParams();
  const [searchParams, setSearchParams] = useSearchParams();
  const navigate = useNavigate();
  const { toast } = useToast();

  const [project, setProject] = useState(null);
  const [tasks, setTasks] = useState([]);
  const [workspaceMembers, setWorkspaceMembers] = useState([]);
  const [loading, setLoading] = useState(true);

  const [viewMode, setViewMode] = useState('board');
  const [search, setSearch] = useState('');
  const [priorityFilter, setPriorityFilter] = useState('all');
  const [assigneeFilter, setAssigneeFilter] = useState('all');

  const [createOpen, setCreateOpen] = useState(false);
  const [defaultColumn, setDefaultColumn] = useState('todo');
  const [selectedTaskId, setSelectedTaskId] = useState(searchParams.get('task') || '');

  const loadProject = useCallback(async () => {
    setLoading(true);
    try {
      const { data } = await api.get(`/projects/${id}`);
      setProject(data.project);
      setTasks(data.tasks || []);
      setWorkspaceMembers(data.workspaceMembers || []);
    } catch (err) {
      toast(getApiError(err, 'Failed to load project.'), 'error');
      navigate('/workspaces');
    } finally {
      setLoading(false);
    }
  }, [id, navigate, toast]);

  useEffect(() => {
    loadProject();
  }, [loadProject]);

  useEffect(() => {
    const taskQuery = searchParams.get('task');
    if (taskQuery) setSelectedTaskId(taskQuery);
  }, [searchParams]);

  const handleOpenTask = (taskId) => {
    setSelectedTaskId(taskId);
    setSearchParams({ task: taskId });
  };

  const handleCloseTask = () => {
    setSelectedTaskId('');
    setSearchParams({});
  };

  const handleMoveTask = async (taskId, newStatus, position) => {
    const col = project.columns.find((c) => c.id === newStatus);
    const previousTasks = tasks;

    setTasks((prev) =>
      prev.map((t) =>
        t._id === taskId
          ? { ...t, status: newStatus, statusLabel: col?.title || newStatus, position }
          : t
      )
    );

    try {
      const { data } = await api.patch(`/tasks/${taskId}/move`, {
        status: newStatus,
        position,
      });
      setTasks((prev) => prev.map((t) => (t._id === taskId ? { ...t, ...data.task } : t)));
    } catch (err) {
      setTasks(previousTasks);
      toast(getApiError(err, 'Failed to move task.'), 'error');
    }
  };

  const handleUpdateColumns = async (nextColumns, fallbackColumnId) => {
    const prevCols = project.columns;
    setProject((p) => ({ ...p, columns: nextColumns }));

    try {
      const { data } = await api.put(`/projects/${project._id}/columns`, {
        columns: nextColumns,
        fallbackColumnId,
      });
      setProject((p) => ({ ...p, columns: data.columns }));
      loadProject();
      toast('Board columns updated.', 'success');
    } catch (err) {
      setProject((p) => ({ ...p, columns: prevCols }));
      toast(getApiError(err, 'Unable to update columns.'), 'error');
    }
  };

  const filteredTasks = tasks.filter((t) => {
    if (priorityFilter !== 'all' && t.priority !== priorityFilter) return false;
    if (assigneeFilter !== 'all') {
      const match = (t.assignees || []).some((a) => (a._id || a) === assigneeFilter);
      if (!match) return false;
    }
    if (search.trim()) {
      const q = search.trim().toLowerCase();
      if (!t.title.toLowerCase().includes(q) && !t.taskCode.toLowerCase().includes(q)) {
        return false;
      }
    }
    return true;
  });

  if (loading || !project) {
    return (
      <div className="space-y-4">
        <div className="h-24 rounded-2xl skeleton-shimmer" />
        <div className="h-96 rounded-2xl skeleton-shimmer" />
      </div>
    );
  }

  const completedCount = tasks.filter((t) => t.status === 'completed').length;
  const progressPct = tasks.length > 0 ? Math.round((completedCount / tasks.length) * 100) : 0;

  return (
    <div className="space-y-5">
      {/* Header Card */}
      <div className="card flex flex-col justify-between gap-4 p-5 sm:flex-row sm:items-center">
        <div>
          <button
            type="button"
            onClick={() => navigate(`/workspaces/${project.workspace?._id || project.workspace}`)}
            className="mb-2 inline-flex items-center gap-1.5 text-xs font-medium text-gray-500 hover:text-gray-900 dark:text-gray-400 dark:hover:text-gray-100"
          >
            <ArrowLeft className="h-3.5 w-3.5" />
            {project.workspace?.name || 'Workspace'}
          </button>
          <div className="flex flex-wrap items-center gap-2.5">
            <span className="rounded-md bg-gray-100 px-2 py-0.5 font-mono text-xs font-semibold text-gray-700 dark:bg-obsidian-800 dark:text-gray-300">
              {project.key}
            </span>
            <h1 className="text-xl font-semibold tracking-tight text-gray-900 dark:text-gray-100">
              {project.name}
            </h1>
            <span className="rounded-md bg-indigo-50 px-2 py-0.5 text-[11px] font-medium text-indigo-700 dark:bg-indigo-500/15 dark:text-indigo-300">
              {project.status}
            </span>
          </div>
          {project.description && (
            <p className="mt-1 max-w-2xl text-xs text-gray-500 dark:text-gray-400">
              {project.description}
            </p>
          )}
        </div>

        <div className="flex flex-wrap items-center gap-4">
          <div className="flex items-center gap-3">
            <AvatarGroup users={project.members || []} max={4} size="sm" />
            <div className="text-right">
              <div className="text-xs font-semibold text-gray-900 dark:text-gray-100">
                {completedCount}/{tasks.length} tasks
              </div>
              <div className="text-[11px] text-gray-400 dark:text-gray-500">
                {project.deadline ? `Due ${formatFullDate(project.deadline)}` : 'No deadline'}
              </div>
            </div>
            <CompletionRing percentage={progressPct} size={52} strokeWidth={5} />
          </div>

          <button
            type="button"
            onClick={() => {
              setDefaultColumn(project.columns?.[0]?.id || 'todo');
              setCreateOpen(true);
            }}
            className="btn-primary"
          >
            <Plus className="h-4 w-4" />
            New task
          </button>
        </div>
      </div>

      {/* Filters & View Switcher Toolbar */}
      <div className="flex flex-col justify-between gap-3 sm:flex-row sm:items-center">
        <div className="flex flex-wrap items-center gap-2">
          <div className="relative">
            <Search className="pointer-events-none absolute left-2.5 top-2.5 h-3.5 w-3.5 text-gray-400" />
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Filter tasks..."
              className="input-field w-48 py-1.5 pl-8 text-xs"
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

          <select
            value={assigneeFilter}
            onChange={(e) => setAssigneeFilter(e.target.value)}
            className="input-field w-auto py-1.5 text-xs"
          >
            <option value="all">All assignees</option>
            {workspaceMembers.map((m) => (
              <option key={m.user._id} value={m.user._id}>
                {m.user.name}
              </option>
            ))}
          </select>
        </div>

        <div className="inline-flex self-start rounded-xl border border-gray-200 bg-white p-1 shadow-card dark:border-obsidian-700 dark:bg-obsidian-850">
          <button
            type="button"
            onClick={() => setViewMode('board')}
            className={`inline-flex items-center gap-1.5 rounded-lg px-3 py-1 text-xs font-medium transition-colors ${
              viewMode === 'board'
                ? 'bg-accent-50 text-accent-700 dark:bg-accent-500/15 dark:text-accent-400'
                : 'text-gray-600 hover:text-gray-900 dark:text-gray-400 dark:hover:text-gray-200'
            }`}
          >
            <LayoutGrid className="h-3.5 w-3.5" />
            Board
          </button>
          <button
            type="button"
            onClick={() => setViewMode('list')}
            className={`inline-flex items-center gap-1.5 rounded-lg px-3 py-1 text-xs font-medium transition-colors ${
              viewMode === 'list'
                ? 'bg-accent-50 text-accent-700 dark:bg-accent-500/15 dark:text-accent-400'
                : 'text-gray-600 hover:text-gray-900 dark:text-gray-400 dark:hover:text-gray-200'
            }`}
          >
            <List className="h-3.5 w-3.5" />
            List
          </button>
        </div>
      </div>

      {/* Board or List View */}
      {viewMode === 'board' ? (
        <KanbanBoard
          columns={project.columns || []}
          tasks={filteredTasks}
          onMoveTask={handleMoveTask}
          onAddTask={(colId) => {
            setDefaultColumn(colId);
            setCreateOpen(true);
          }}
          onOpenTask={handleOpenTask}
          onUpdateColumns={handleUpdateColumns}
        />
      ) : (
        <div className="card overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead className="border-b border-gray-200 bg-gray-50/70 text-[11px] font-semibold uppercase tracking-wider text-gray-500 dark:border-obsidian-700 dark:bg-obsidian-900/70 dark:text-gray-400">
                <tr>
                  <th className="px-4 py-3">Task</th>
                  <th className="px-4 py-3">Status</th>
                  <th className="px-4 py-3">Priority</th>
                  <th className="px-4 py-3">Assignees</th>
                  <th className="px-4 py-3">Checklist</th>
                  <th className="px-4 py-3">Deadline</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-100 dark:divide-obsidian-700">
                {filteredTasks.length === 0 ? (
                  <tr>
                    <td colSpan={6} className="py-10 text-center text-gray-400 dark:text-gray-500">
                      No tasks match your filters.
                    </td>
                  </tr>
                ) : (
                  filteredTasks.map((task) => {
                    const done = task.checklist?.filter((c) => c.completed).length || 0;
                    const total = task.checklist?.length || 0;
                    const meta = getDeadlineMeta(task.deadline, task.status);
                    return (
                      <tr
                        key={task._id}
                        onClick={() => handleOpenTask(task._id)}
                        className="cursor-pointer transition-colors hover:bg-gray-50/80 dark:hover:bg-obsidian-800/60"
                      >
                        <td className="px-4 py-3">
                          <div className="flex items-center gap-2">
                            <span className="font-mono text-[11px] text-gray-400">
                              {task.taskCode}
                            </span>
                            <span className="font-medium text-gray-900 dark:text-gray-100">
                              {task.title}
                            </span>
                            {task.commentCount > 0 && (
                              <span className="inline-flex items-center gap-0.5 text-[11px] text-gray-400">
                                <MessageSquare className="h-3 w-3" />
                                {task.commentCount}
                              </span>
                            )}
                          </div>
                        </td>
                        <td className="px-4 py-3">
                          <StatusPill status={task.status} label={task.statusLabel} />
                        </td>
                        <td className="px-4 py-3">
                          <PriorityBadge priority={task.priority} />
                        </td>
                        <td className="px-4 py-3">
                          <AvatarGroup users={task.assignees || []} max={3} size="xs" />
                        </td>
                        <td className="px-4 py-3 text-gray-500 dark:text-gray-400">
                          {total > 0 ? (
                            <span className="inline-flex items-center gap-1">
                              <CheckSquare className="h-3.5 w-3.5 text-gray-400" />
                              {done}/{total}
                            </span>
                          ) : (
                            '—'
                          )}
                        </td>
                        <td className="px-4 py-3">
                          <span
                            className={`inline-flex items-center gap-1 ${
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
                        </td>
                      </tr>
                    );
                  })
                )}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* Modals */}
      <CreateTaskModal
        open={createOpen}
        onClose={() => setCreateOpen(false)}
        projects={[project]}
        defaultProjectId={project._id}
        defaultStatus={defaultColumn}
        members={workspaceMembers}
        onCreated={(newTask) => setTasks((prev) => [...prev, newTask])}
      />

      <TaskDetailModal
        taskId={selectedTaskId}
        open={Boolean(selectedTaskId)}
        onClose={handleCloseTask}
        projectColumns={project.columns}
        workspaceMembers={workspaceMembers}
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
