import { useState, useEffect } from 'react';
import Modal from '../ui/Modal';
import api, { getApiError } from '../../api/client';
import { useToast } from '../../context/ToastContext';
import { Plus, X } from 'lucide-react';

export default function CreateTaskModal({
  open,
  onClose,
  projects = [],
  defaultProjectId = '',
  defaultStatus = 'todo',
  members = [],
  onCreated,
}) {
  const { toast } = useToast();
  const [projectId, setProjectId] = useState(defaultProjectId);
  const [title, setTitle] = useState('');
  const [description, setDescription] = useState('');
  const [status, setStatus] = useState(defaultStatus);
  const [priority, setPriority] = useState('Medium');
  const [deadline, setDeadline] = useState('');
  const [assignees, setAssignees] = useState([]);
  const [tagsInput, setTagsInput] = useState('');
  const [checklistItem, setChecklistItem] = useState('');
  const [checklist, setChecklist] = useState([]);
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    if (open) {
      setProjectId(defaultProjectId || projects[0]?._id || '');
      setStatus(defaultStatus || 'todo');
      setTitle('');
      setDescription('');
      setPriority('Medium');
      setDeadline('');
      setAssignees([]);
      setTagsInput('');
      setChecklist([]);
      setChecklistItem('');
    }
  }, [open, defaultProjectId, defaultStatus, projects]);

  const selectedProject = projects.find((p) => p._id === projectId);
  const availableColumns = selectedProject?.columns?.length
    ? selectedProject.columns
    : [
        { id: 'todo', title: 'To Do' },
        { id: 'in_progress', title: 'In Progress' },
        { id: 'review', title: 'Review' },
        { id: 'completed', title: 'Completed' },
      ];

  const availableMembers = members.length > 0 ? members : selectedProject?.members || [];

  const toggleAssignee = (userId) => {
    setAssignees((prev) =>
      prev.includes(userId) ? prev.filter((id) => id !== userId) : [...prev, userId]
    );
  };

  const addChecklistRow = () => {
    const trimmed = checklistItem.trim();
    if (!trimmed) return;
    setChecklist((prev) => [...prev, { text: trimmed, completed: false }]);
    setChecklistItem('');
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!projectId) {
      toast('Please select a project first.', 'error');
      return;
    }
    setSubmitting(true);
    try {
      const tags = tagsInput
        .split(',')
        .map((t) => t.trim())
        .filter(Boolean);

      const { data } = await api.post('/tasks', {
        projectId,
        title,
        description,
        status,
        priority,
        deadline: deadline || null,
        assignees,
        tags,
        checklist,
      });

      toast(`Task ${data.task.taskCode} created.`, 'success');
      onCreated?.(data.task);
      onClose();
    } catch (err) {
      toast(getApiError(err, 'Failed to create task.'), 'error');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <Modal
      open={open}
      onClose={onClose}
      title="Create new task"
      subtitle="Add structured details, assignees, and subtasks."
      maxWidth="max-w-xl"
    >
      <form onSubmit={handleSubmit} className="space-y-4">
        {projects.length > 1 && (
          <div>
            <label className="mb-1.5 block text-xs font-medium text-gray-700 dark:text-gray-300">
              Project
            </label>
            <select
              value={projectId}
              onChange={(e) => setProjectId(e.target.value)}
              className="input-field"
              required
            >
              {projects.map((p) => (
                <option key={p._id} value={p._id}>
                  {p.key} — {p.name}
                </option>
              ))}
            </select>
          </div>
        )}

        <div>
          <label className="mb-1.5 block text-xs font-medium text-gray-700 dark:text-gray-300">
            Task title
          </label>
          <input
            type="text"
            value={title}
            onChange={(e) => setTitle(e.target.value)}
            placeholder="e.g., Implement mentor help-queue API"
            className="input-field"
            required
            autoFocus
          />
        </div>

        <div>
          <label className="mb-1.5 block text-xs font-medium text-gray-700 dark:text-gray-300">
            Description
          </label>
          <textarea
            rows={3}
            value={description}
            onChange={(e) => setDescription(e.target.value)}
            placeholder="Add context, acceptance criteria, or links..."
            className="input-field resize-none"
          />
        </div>

        <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
          <div>
            <label className="mb-1.5 block text-xs font-medium text-gray-700 dark:text-gray-300">
              Column / Status
            </label>
            <select
              value={status}
              onChange={(e) => setStatus(e.target.value)}
              className="input-field"
            >
              {availableColumns.map((col) => (
                <option key={col.id} value={col.id}>
                  {col.title}
                </option>
              ))}
            </select>
          </div>

          <div>
            <label className="mb-1.5 block text-xs font-medium text-gray-700 dark:text-gray-300">
              Priority
            </label>
            <select
              value={priority}
              onChange={(e) => setPriority(e.target.value)}
              className="input-field"
            >
              <option value="Low">Low</option>
              <option value="Medium">Medium</option>
              <option value="High">High</option>
              <option value="Urgent">Urgent</option>
            </select>
          </div>

          <div>
            <label className="mb-1.5 block text-xs font-medium text-gray-700 dark:text-gray-300">
              Deadline
            </label>
            <input
              type="date"
              value={deadline}
              onChange={(e) => setDeadline(e.target.value)}
              className="input-field"
            />
          </div>
        </div>

        {availableMembers.length > 0 && (
          <div>
            <label className="mb-1.5 block text-xs font-medium text-gray-700 dark:text-gray-300">
              Assignees
            </label>
            <div className="flex flex-wrap gap-1.5">
              {availableMembers.map((m) => {
                const u = m.user || m;
                const selected = assignees.includes(u._id);
                return (
                  <button
                    key={u._id}
                    type="button"
                    onClick={() => toggleAssignee(u._id)}
                    className={`inline-flex items-center gap-1.5 rounded-lg border px-2.5 py-1 text-xs font-medium transition-colors ${
                      selected
                        ? 'border-accent-500 bg-accent-50 text-accent-700 dark:border-accent-400 dark:bg-accent-500/20 dark:text-accent-300'
                        : 'border-gray-200 bg-white text-gray-600 hover:bg-gray-50 dark:border-obsidian-700 dark:bg-obsidian-900 dark:text-gray-300 dark:hover:bg-obsidian-800'
                    }`}
                  >
                    <span
                      className="h-2 w-2 rounded-full"
                      style={{ backgroundColor: u.avatarColor || '#4F46E5' }}
                    />
                    {u.name}
                  </button>
                );
              })}
            </div>
          </div>
        )}

        <div>
          <label className="mb-1.5 block text-xs font-medium text-gray-700 dark:text-gray-300">
            Tags{' '}
            <span className="font-normal text-gray-400 dark:text-gray-500">(comma-separated)</span>
          </label>
          <input
            type="text"
            value={tagsInput}
            onChange={(e) => setTagsInput(e.target.value)}
            placeholder="Frontend, Design, Operations"
            className="input-field"
          />
        </div>

        <div>
          <label className="mb-1.5 block text-xs font-medium text-gray-700 dark:text-gray-300">
            Initial checklist
          </label>
          <div className="flex gap-2">
            <input
              type="text"
              value={checklistItem}
              onChange={(e) => setChecklistItem(e.target.value)}
              onKeyDown={(e) => {
                if (e.key === 'Enter') {
                  e.preventDefault();
                  addChecklistRow();
                }
              }}
              placeholder="Add a subtask..."
              className="input-field"
            />
            <button type="button" onClick={addChecklistRow} className="btn-secondary shrink-0">
              <Plus className="h-4 w-4" />
              Add
            </button>
          </div>
          {checklist.length > 0 && (
            <ul className="mt-2 space-y-1">
              {checklist.map((item, idx) => (
                <li
                  key={idx}
                  className="flex items-center justify-between rounded-lg bg-gray-50 px-3 py-1.5 text-xs text-gray-700 dark:bg-obsidian-900 dark:text-gray-300"
                >
                  <span>{item.text}</span>
                  <button
                    type="button"
                    onClick={() => setChecklist((prev) => prev.filter((_, i) => i !== idx))}
                    className="text-gray-400 hover:text-gray-700 dark:hover:text-gray-200"
                  >
                    <X className="h-3.5 w-3.5" />
                  </button>
                </li>
              ))}
            </ul>
          )}
        </div>

        <div className="flex items-center justify-end gap-2 border-t border-gray-100 pt-4 dark:border-obsidian-700">
          <button type="button" onClick={onClose} className="btn-secondary">
            Cancel
          </button>
          <button type="submit" disabled={submitting} className="btn-primary">
            {submitting ? 'Creating...' : 'Create task'}
          </button>
        </div>
      </form>
    </Modal>
  );
}
