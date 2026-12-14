import { useState, useEffect, useCallback } from 'react';
import { useNavigate } from 'react-router-dom';
import api, { getApiError } from '../api/client';
import { useWorkspace } from '../context/WorkspaceContext';
import { useToast } from '../context/ToastContext';
import KanbanBoard from '../components/kanban/KanbanBoard';
import CreateTaskModal from '../components/tasks/CreateTaskModal';
import TaskDetailModal from '../components/tasks/TaskDetailModal';
import { Plus, FolderKanban } from 'lucide-react';

export default function BoardPage() {
  const { activeWorkspace } = useWorkspace();
  const { toast } = useToast();
  const navigate = useNavigate();

  const [projects, setProjects] = useState([]);
  const [selectedProjectId, setSelectedProjectId] = useState('');
  const [project, setProject] = useState(null);
  const [tasks, setTasks] = useState([]);
  const [workspaceMembers, setWorkspaceMembers] = useState([]);
  const [loading, setLoading] = useState(true);

  const [createOpen, setCreateOpen] = useState(false);
  const [defaultColumn, setDefaultColumn] = useState('todo');
  const [selectedTaskId, setSelectedTaskId] = useState('');

  // Load projects in active workspace
  useEffect(() => {
    let mounted = true;
    setLoading(true);
    const params = activeWorkspace ? { workspaceId: activeWorkspace._id } : {};
    api
      .get('/projects', { params })
      .then(({ data }) => {
        if (!mounted) return;
        const list = data.projects || [];
        setProjects(list);
        setSelectedProjectId((prev) =>
          list.some((p) => p._id === prev) ? prev : list[0]?._id || ''
        );
      })
      .catch((err) => {
        if (mounted) toast(getApiError(err, 'Unable to load projects.'), 'error');
      })
      .finally(() => {
        if (mounted && projects.length === 0) setLoading(false);
      });
    return () => {
      mounted = false;
    };
  }, [activeWorkspace, toast]);

  const loadBoard = useCallback(async (projId) => {
    if (!projId) {
      setProject(null);
      setTasks([]);
      setLoading(false);
      return;
    }
    setLoading(true);
    try {
      const { data } = await api.get(`/projects/${projId}`);
      setProject(data.project);
      setTasks(data.tasks || []);
      setWorkspaceMembers(data.workspaceMembers || []);
    } catch (err) {
      toast(getApiError(err, 'Failed to load Kanban board.'), 'error');
    } finally {
      setLoading(false);
    }
  }, [toast]);

  useEffect(() => {
    loadBoard(selectedProjectId);
  }, [selectedProjectId, loadBoard]);

  const handleMoveTask = async (taskId, newStatus, position) => {
    const col = project.columns.find((c) => c.id === newStatus);
    const prevTasks = tasks;
    setTasks((prev) =>
      prev.map((t) =>
        t._id === taskId
          ? { ...t, status: newStatus, statusLabel: col?.title || newStatus, position }
          : t
      )
    );
    try {
      const { data } = await api.patch(`/tasks/${taskId}/move`, { status: newStatus, position });
      setTasks((prev) => prev.map((t) => (t._id === taskId ? { ...t, ...data.task } : t)));
    } catch (err) {
      setTasks(prevTasks);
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
      loadBoard(project._id);
      toast('Columns saved.', 'success');
    } catch (err) {
      setProject((p) => ({ ...p, columns: prevCols }));
      toast(getApiError(err, 'Failed to save columns.'), 'error');
    }
  };

  return (
    <div className="space-y-5 animate-fade-in">
      <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
        <div>
          <h1 className="text-xl font-semibold tracking-tight text-gray-900">Kanban Board</h1>
          <p className="mt-0.5 text-sm text-gray-500">
            Drag and drop tasks across stages or customize columns for your workflow.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          {projects.length > 0 && (
            <select
              value={selectedProjectId}
              onChange={(e) => setSelectedProjectId(e.target.value)}
              className="input-field w-auto min-w-[200px] font-medium"
            >
              {projects.map((p) => (
                <option key={p._id} value={p._id}>
                  {p.key} — {p.name}
                </option>
              ))}
            </select>
          )}
          {project && (
            <button
              type="button"
              onClick={() => {
                setDefaultColumn(project.columns?.[0]?.id || 'todo');
                setCreateOpen(true);
              }}
              className="btn-primary"
            >
              <Plus className="h-4 w-4" />
              Add task
            </button>
          )}
        </div>
      </div>

      {loading ? (
        <div className="flex gap-4 overflow-hidden">
          {[1, 2, 3, 4].map((i) => (
            <div key={i} className="h-96 w-72 shrink-0 animate-pulse rounded-2xl bg-gray-200/60" />
          ))}
        </div>
      ) : !project ? (
        <div className="card flex flex-col items-center justify-center py-16 text-center">
          <FolderKanban className="h-8 w-8 text-gray-300" />
          <p className="mt-3 text-sm font-semibold text-gray-900">No project available</p>
          <p className="mt-1 text-xs text-gray-500">
            Create a project inside a workspace to start organizing tasks on a Kanban board.
          </p>
          <button
            type="button"
            onClick={() => navigate('/workspaces')}
            className="btn-primary mt-4"
          >
            Go to Workspaces
          </button>
        </div>
      ) : (
        <KanbanBoard
          columns={project.columns || []}
          tasks={tasks}
          onMoveTask={handleMoveTask}
          onAddTask={(colId) => {
            setDefaultColumn(colId);
            setCreateOpen(true);
          }}
          onOpenTask={(tid) => setSelectedTaskId(tid)}
          onUpdateColumns={handleUpdateColumns}
        />
      )}

      {project && (
        <>
          <CreateTaskModal
            open={createOpen}
            onClose={() => setCreateOpen(false)}
            projects={projects}
            defaultProjectId={project._id}
            defaultStatus={defaultColumn}
            members={workspaceMembers}
            onCreated={(newTask) => {
              if ((newTask.project?._id || newTask.project) === project._id) {
                setTasks((prev) => [...prev, newTask]);
              }
            }}
          />

          <TaskDetailModal
            taskId={selectedTaskId}
            open={Boolean(selectedTaskId)}
            onClose={() => setSelectedTaskId('')}
            projectColumns={project.columns}
            workspaceMembers={workspaceMembers}
            onTaskUpdated={(updated) =>
              setTasks((prev) =>
                prev.map((t) => (t._id === updated._id ? { ...t, ...updated } : t))
              )
            }
            onTaskDeleted={(deletedId) =>
              setTasks((prev) => prev.filter((t) => t._id !== deletedId))
            }
          />
        </>
      )}
    </div>
  );
}
