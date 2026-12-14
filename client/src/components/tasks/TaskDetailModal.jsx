import { useState, useEffect } from 'react';
import Modal from '../ui/Modal';
import Avatar from '../ui/Avatar';
import { PriorityBadge } from '../ui/Badge';
import api, { getApiError } from '../../api/client';
import { useAuth } from '../../context/AuthContext';
import { useToast } from '../../context/ToastContext';
import { formatRelativeTime, getDeadlineMeta } from '../../utils/formatters';
import {
  CheckSquare,
  MessageSquare,
  History,
  Trash2,
  Plus,
  Send,
  Calendar,
  UserPlus,
  Check,
  X,
} from 'lucide-react';

export default function TaskDetailModal({
  taskId,
  open,
  onClose,
  projectColumns = [],
  workspaceMembers = [],
  onTaskUpdated,
  onTaskDeleted,
}) {
  const { user } = useAuth();
  const { toast } = useToast();

  const [task, setTask] = useState(null);
  const [comments, setComments] = useState([]);
  const [loading, setLoading] = useState(false);
  const [activeTab, setActiveTab] = useState('comments');

  // Editable fields
  const [editingTitle, setEditingTitle] = useState(false);
  const [titleDraft, setTitleDraft] = useState('');
  const [descriptionDraft, setDescriptionDraft] = useState('');
  const [savingDesc, setSavingDesc] = useState(false);

  // Subtasks & comments
  const [newCheckItem, setNewCheckItem] = useState('');
  const [commentBody, setCommentBody] = useState('');
  const [postingComment, setPostingComment] = useState(false);

  useEffect(() => {
    if (!open || !taskId) return;
    let mounted = true;
    setLoading(true);
    api
      .get(`/tasks/${taskId}`)
      .then(({ data }) => {
        if (!mounted) return;
        setTask(data.task);
        setComments(data.comments || []);
        setTitleDraft(data.task.title);
        setDescriptionDraft(data.task.description || '');
      })
      .catch((err) => {
        toast(getApiError(err, 'Unable to load task details.'), 'error');
        onClose();
      })
      .finally(() => {
        if (mounted) setLoading(false);
      });
    return () => {
      mounted = false;
    };
  }, [open, taskId, onClose, toast]);

  const columns =
    projectColumns.length > 0
      ? projectColumns
      : task?.project?.columns?.length
      ? task.project.columns
      : [
          { id: 'todo', title: 'To Do' },
          { id: 'in_progress', title: 'In Progress' },
          { id: 'review', title: 'Review' },
          { id: 'completed', title: 'Completed' },
        ];

  const patchTask = async (payload, silent = false) => {
    try {
      const { data } = await api.patch(`/tasks/${task._id}`, payload);
      setTask(data.task);
      onTaskUpdated?.(data.task);
      if (!silent) toast('Task updated.', 'success');
    } catch (err) {
      toast(getApiError(err, 'Failed to update task.'), 'error');
    }
  };

  const handleTitleSave = async () => {
    setEditingTitle(false);
    if (!titleDraft.trim() || titleDraft.trim() === task.title) {
      setTitleDraft(task.title);
      return;
    }
    await patchTask({ title: titleDraft.trim() }, true);
  };

  const handleDescriptionSave = async () => {
    if (descriptionDraft === (task.description || '')) return;
    setSavingDesc(true);
    await patchTask({ description: descriptionDraft }, true);
    setSavingDesc(false);
  };

  const toggleAssignee = async (memberId) => {
    const currentIds = (task.assignees || []).map((a) => a._id || a);
    const exists = currentIds.includes(memberId);
    const nextIds = exists
      ? currentIds.filter((id) => id !== memberId)
      : [...currentIds, memberId];
    await patchTask({ assignees: nextIds }, true);
  };

  const handleAddChecklist = async (e) => {
    e.preventDefault();
    if (!newCheckItem.trim()) return;
    try {
      const { data } = await api.post(`/tasks/${task._id}/checklist`, {
        text: newCheckItem.trim(),
      });
      setTask(data.task);
      setNewCheckItem('');
      onTaskUpdated?.(data.task);
    } catch (err) {
      toast(getApiError(err, 'Failed to add checklist item.'), 'error');
    }
  };

  const handleToggleChecklist = async (itemId) => {
    try {
      const { data } = await api.patch(`/tasks/${task._id}/checklist/${itemId}`);
      setTask(data.task);
      onTaskUpdated?.(data.task);
    } catch (err) {
      toast(getApiError(err, 'Failed to update checklist.'), 'error');
    }
  };

  const handleDeleteChecklist = async (itemId) => {
    try {
      const { data } = await api.delete(`/tasks/${task._id}/checklist/${itemId}`);
      setTask(data.task);
      onTaskUpdated?.(data.task);
    } catch (err) {
      toast(getApiError(err, 'Failed to remove checklist item.'), 'error');
    }
  };

  const handlePostComment = async (e) => {
    e.preventDefault();
    if (!commentBody.trim()) return;
    setPostingComment(true);
    try {
      const { data } = await api.post(`/comments/task/${task._id}`, {
        body: commentBody.trim(),
      });
      setComments((prev) => [...prev, data.comment]);
      setCommentBody('');
      // Refresh task activity
      const refreshed = await api.get(`/tasks/${task._id}`);
      setTask(refreshed.data.task);
      onTaskUpdated?.({ ...refreshed.data.task, commentCount: comments.length + 1 });
    } catch (err) {
      toast(getApiError(err, 'Failed to post comment.'), 'error');
    } finally {
      setPostingComment(false);
    }
  };

  const handleDeleteComment = async (commentId) => {
    try {
      await api.delete(`/comments/${commentId}`);
      setComments((prev) => prev.filter((c) => c._id !== commentId));
    } catch (err) {
      toast(getApiError(err, 'Failed to delete comment.'), 'error');
    }
  };

  const handleDeleteTask = async () => {
    if (!window.confirm(`Delete task ${task.taskCode}? This action cannot be undone.`)) return;
    try {
      await api.delete(`/tasks/${task._id}`);
      toast(`Task ${task.taskCode} deleted.`, 'info');
      onTaskDeleted?.(task._id);
      onClose();
    } catch (err) {
      toast(getApiError(err, 'Unable to delete task.'), 'error');
    }
  };

  const checklistTotal = task?.checklist?.length || 0;
  const checklistDone = task?.checklist?.filter((c) => c.completed).length || 0;
  const checklistPct = checklistTotal > 0 ? Math.round((checklistDone / checklistTotal) * 100) : 0;
  const deadlineMeta = task ? getDeadlineMeta(task.deadline, task.status) : null;

  return (
    <Modal open={open} onClose={onClose} maxWidth="max-w-3xl">
      {loading || !task ? (
        <div className="space-y-4 py-8">
          <div className="h-5 w-28 animate-pulse rounded bg-gray-100" />
          <div className="h-7 w-3/4 animate-pulse rounded bg-gray-100" />
          <div className="h-24 w-full animate-pulse rounded-xl bg-gray-100" />
        </div>
      ) : (
        <div className="-mt-2 space-y-6">
          {/* Top Bar */}
          <div className="flex flex-wrap items-center justify-between gap-3 border-b border-gray-100 pb-3">
            <div className="flex items-center gap-2.5">
              <span className="rounded-md bg-gray-100 px-2 py-0.5 font-mono text-xs font-medium text-gray-700">
                {task.taskCode}
              </span>
              <span className="text-xs text-gray-400">in</span>
              <span className="text-xs font-medium text-gray-700">{task.project?.name}</span>
            </div>
            <div className="flex items-center gap-2">
              <PriorityBadge priority={task.priority} />
              <button
                type="button"
                onClick={handleDeleteTask}
                title="Delete task"
                className="rounded-lg p-1.5 text-gray-400 transition-colors hover:bg-red-50 hover:text-red-600"
              >
                <Trash2 className="h-4 w-4" />
              </button>
            </div>
          </div>

          {/* Title & Description + Metadata grid */}
          <div className="grid grid-cols-1 gap-6 lg:grid-cols-3">
            <div className="space-y-5 lg:col-span-2">
              {/* Title */}
              <div>
                {editingTitle ? (
                  <input
                    type="text"
                    value={titleDraft}
                    onChange={(e) => setTitleDraft(e.target.value)}
                    onBlur={handleTitleSave}
                    onKeyDown={(e) => {
                      if (e.key === 'Enter') handleTitleSave();
                    }}
                    className="input-field text-base font-semibold"
                    autoFocus
                  />
                ) : (
                  <h2
                    onClick={() => setEditingTitle(true)}
                    className="cursor-pointer rounded-lg px-1 py-0.5 text-lg font-semibold leading-snug text-gray-900 transition-colors hover:bg-gray-50"
                  >
                    {task.title}
                  </h2>
                )}
              </div>

              {/* Description */}
              <div>
                <div className="mb-1.5 flex items-center justify-between">
                  <label className="text-xs font-medium text-gray-500">Description</label>
                  {savingDesc && <span className="text-[11px] text-gray-400">Saving...</span>}
                </div>
                <textarea
                  rows={3}
                  value={descriptionDraft}
                  onChange={(e) => setDescriptionDraft(e.target.value)}
                  onBlur={handleDescriptionSave}
                  placeholder="Add task details, deliverables, or links..."
                  className="input-field resize-none bg-gray-50/50 text-sm focus:bg-white"
                />
              </div>

              {/* Checklist */}
              <div className="rounded-xl border border-gray-200/80 bg-gray-50/40 p-4">
                <div className="mb-3 flex items-center justify-between">
                  <div className="flex items-center gap-2">
                    <CheckSquare className="h-4 w-4 text-gray-500" />
                    <h4 className="text-xs font-semibold uppercase tracking-wider text-gray-600">
                      Checklist
                    </h4>
                  </div>
                  <span className="font-mono text-xs text-gray-500">
                    {checklistDone}/{checklistTotal} ({checklistPct}%)
                  </span>
                </div>

                {checklistTotal > 0 && (
                  <div className="mb-3 h-1.5 w-full overflow-hidden rounded-full bg-gray-200">
                    <div
                      style={{ width: `${checklistPct}%` }}
                      className="h-full rounded-full bg-accent-600 transition-all duration-300"
                    />
                  </div>
                )}

                <div className="space-y-1.5">
                  {(task.checklist || []).map((item) => (
                    <div
                      key={item._id}
                      className="group flex items-center justify-between rounded-lg bg-white px-3 py-2 text-sm shadow-sm ring-1 ring-gray-200/60"
                    >
                      <button
                        type="button"
                        onClick={() => handleToggleChecklist(item._id)}
                        className="flex flex-1 items-center gap-2.5 text-left"
                      >
                        <span
                          className={`flex h-4 w-4 shrink-0 items-center justify-center rounded border transition-colors ${
                            item.completed
                              ? 'border-accent-600 bg-accent-600 text-white'
                              : 'border-gray-300 bg-white'
                          }`}
                        >
                          {item.completed && <Check className="h-3 w-3" />}
                        </span>
                        <span
                          className={`text-xs ${
                            item.completed ? 'text-gray-400 line-through' : 'text-gray-700'
                          }`}
                        >
                          {item.text}
                        </span>
                      </button>
                      <button
                        type="button"
                        onClick={() => handleDeleteChecklist(item._id)}
                        className="opacity-0 transition-opacity group-hover:opacity-100 text-gray-400 hover:text-red-500"
                      >
                        <X className="h-3.5 w-3.5" />
                      </button>
                    </div>
                  ))}
                </div>

                <form onSubmit={handleAddChecklist} className="mt-3 flex gap-2">
                  <input
                    type="text"
                    value={newCheckItem}
                    onChange={(e) => setNewCheckItem(e.target.value)}
                    placeholder="Add a subtask..."
                    className="input-field bg-white py-1.5 text-xs"
                  />
                  <button type="submit" className="btn-secondary shrink-0 py-1.5 text-xs">
                    <Plus className="h-3.5 w-3.5" />
                    Add
                  </button>
                </form>
              </div>

              {/* Comments & Activity Tabs */}
              <div>
                <div className="mb-3 flex items-center gap-4 border-b border-gray-200">
                  <button
                    type="button"
                    onClick={() => setActiveTab('comments')}
                    className={`inline-flex items-center gap-1.5 border-b-2 pb-2 text-xs font-medium transition-colors ${
                      activeTab === 'comments'
                        ? 'border-accent-600 text-gray-900'
                        : 'border-transparent text-gray-500 hover:text-gray-800'
                    }`}
                  >
                    <MessageSquare className="h-3.5 w-3.5" />
                    Discussion ({comments.length})
                  </button>
                  <button
                    type="button"
                    onClick={() => setActiveTab('activity')}
                    className={`inline-flex items-center gap-1.5 border-b-2 pb-2 text-xs font-medium transition-colors ${
                      activeTab === 'activity'
                        ? 'border-accent-600 text-gray-900'
                        : 'border-transparent text-gray-500 hover:text-gray-800'
                    }`}
                  >
                    <History className="h-3.5 w-3.5" />
                    Activity ({task.activity?.length || 0})
                  </button>
                </div>

                {activeTab === 'comments' ? (
                  <div className="space-y-4">
                    <div className="max-h-56 space-y-3 overflow-y-auto pr-1">
                      {comments.length === 0 ? (
                        <p className="py-4 text-center text-xs text-gray-400">
                          No comments yet. Start the discussion below.
                        </p>
                      ) : (
                        comments.map((c) => (
                          <div key={c._id} className="group flex gap-2.5">
                            <Avatar user={c.author} size="sm" />
                            <div className="flex-1 rounded-xl border border-gray-100 bg-gray-50/70 px-3.5 py-2.5">
                              <div className="flex items-center justify-between gap-2">
                                <span className="text-xs font-semibold text-gray-900">
                                  {c.author?.name}
                                </span>
                                <div className="flex items-center gap-2">
                                  <span className="text-[11px] text-gray-400">
                                    {formatRelativeTime(c.createdAt)}
                                  </span>
                                  {c.author?._id === user?._id && (
                                    <button
                                      type="button"
                                      onClick={() => handleDeleteComment(c._id)}
                                      className="opacity-0 text-gray-400 hover:text-red-500 group-hover:opacity-100"
                                    >
                                      <Trash2 className="h-3 w-3" />
                                    </button>
                                  )}
                                </div>
                              </div>
                              <p className="mt-1 whitespace-pre-wrap text-xs leading-relaxed text-gray-700">
                                {c.body}
                              </p>
                            </div>
                          </div>
                        ))
                      )}
                    </div>

                    <form onSubmit={handlePostComment} className="flex gap-2">
                      <Avatar user={user} size="sm" />
                      <input
                        type="text"
                        value={commentBody}
                        onChange={(e) => setCommentBody(e.target.value)}
                        placeholder="Write an update or @mention a teammate..."
                        className="input-field py-1.5 text-xs"
                      />
                      <button
                        type="submit"
                        disabled={postingComment || !commentBody.trim()}
                        className="btn-primary shrink-0 py-1.5 text-xs"
                      >
                        <Send className="h-3.5 w-3.5" />
                        Post
                      </button>
                    </form>
                  </div>
                ) : (
                  <div className="max-h-60 space-y-2.5 overflow-y-auto pr-1">
                    {[...(task.activity || [])].reverse().map((act, idx) => (
                      <div key={idx} className="flex items-start gap-2.5 text-xs">
                        <Avatar user={act.actor} size="xs" />
                        <div className="flex-1 text-gray-600">
                          <span className="font-medium text-gray-900">
                            {act.actor?.name || 'Teammate'}
                          </span>{' '}
                          {act.action}
                          {act.details ? (
                            <span className="text-gray-500"> — {act.details}</span>
                          ) : null}
                        </div>
                        <span className="shrink-0 text-[11px] text-gray-400">
                          {formatRelativeTime(act.createdAt)}
                        </span>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            </div>

            {/* Right Metadata Sidebar */}
            <div className="space-y-4 rounded-xl border border-gray-200/80 bg-gray-50/50 p-4 h-fit">
              <div>
                <label className="mb-1.5 block text-[11px] font-semibold uppercase tracking-wider text-gray-500">
                  Status
                </label>
                <select
                  value={task.status}
                  onChange={(e) => patchTask({ status: e.target.value })}
                  className="input-field bg-white py-1.5 text-xs font-medium"
                >
                  {columns.map((c) => (
                    <option key={c.id} value={c.id}>
                      {c.title}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label className="mb-1.5 block text-[11px] font-semibold uppercase tracking-wider text-gray-500">
                  Priority
                </label>
                <select
                  value={task.priority}
                  onChange={(e) => patchTask({ priority: e.target.value })}
                  className="input-field bg-white py-1.5 text-xs font-medium"
                >
                  <option value="Low">Low</option>
                  <option value="Medium">Medium</option>
                  <option value="High">High</option>
                  <option value="Urgent">Urgent</option>
                </select>
              </div>

              <div>
                <label className="mb-1.5 flex items-center justify-between text-[11px] font-semibold uppercase tracking-wider text-gray-500">
                  <span className="inline-flex items-center gap-1">
                    <Calendar className="h-3 w-3" />
                    Deadline
                  </span>
                  {deadlineMeta?.isOverdue && (
                    <span className="text-[10px] font-medium text-red-600">
                      {deadlineMeta.label}
                    </span>
                  )}
                </label>
                <input
                  type="date"
                  value={task.deadline ? new Date(task.deadline).toISOString().split('T')[0] : ''}
                  onChange={(e) => patchTask({ deadline: e.target.value || null })}
                  className="input-field bg-white py-1.5 text-xs"
                />
              </div>

              <div>
                <label className="mb-2 flex items-center gap-1 text-[11px] font-semibold uppercase tracking-wider text-gray-500">
                  <UserPlus className="h-3 w-3" />
                  Assignees
                </label>
                <div className="space-y-1.5">
                  {workspaceMembers.map((m) => {
                    const u = m.user || m;
                    const assigned = (task.assignees || []).some((a) => (a._id || a) === u._id);
                    return (
                      <button
                        key={u._id}
                        type="button"
                        onClick={() => toggleAssignee(u._id)}
                        className={`flex w-full items-center justify-between rounded-lg border px-2.5 py-1.5 text-left text-xs transition-colors ${
                          assigned
                            ? 'border-accent-500/60 bg-accent-50/70 text-accent-800'
                            : 'border-gray-200 bg-white text-gray-700 hover:bg-gray-50'
                        }`}
                      >
                        <span className="flex items-center gap-2 truncate">
                          <Avatar user={u} size="xs" />
                          <span className="truncate font-medium">{u.name}</span>
                        </span>
                        {assigned && <Check className="h-3.5 w-3.5 shrink-0 text-accent-600" />}
                      </button>
                    );
                  })}
                </div>
              </div>

              {task.tags?.length > 0 && (
                <div>
                  <label className="mb-1.5 block text-[11px] font-semibold uppercase tracking-wider text-gray-500">
                    Tags
                  </label>
                  <div className="flex flex-wrap gap-1.5">
                    {task.tags.map((tag) => (
                      <span
                        key={tag}
                        className="rounded-md border border-gray-200 bg-white px-2 py-0.5 text-[11px] text-gray-600"
                      >
                        {tag}
                      </span>
                    ))}
                  </div>
                </div>
              )}

              <div className="border-t border-gray-200 pt-3 text-[11px] text-gray-400">
                <div>Reporter: {task.reporter?.name || '—'}</div>
                <div className="mt-0.5">Created {formatRelativeTime(task.createdAt)}</div>
              </div>
            </div>
          </div>
        </div>
      )}
    </Modal>
  );
}
