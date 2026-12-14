import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import api, { getApiError } from '../api/client';
import { useWorkspace } from '../context/WorkspaceContext';
import { useToast } from '../context/ToastContext';
import { AvatarGroup } from '../components/ui/Avatar';
import { RoleBadge } from '../components/ui/Badge';
import Modal from '../components/ui/Modal';
import { Plus, KeyRound, FolderKanban, ArrowRight, Layers } from 'lucide-react';

export default function WorkspacesPage() {
  const { workspaces, selectWorkspace, fetchWorkspaces, loadingWorkspaces } = useWorkspace();
  const { toast } = useToast();
  const navigate = useNavigate();

  const [createOpen, setCreateOpen] = useState(false);
  const [joinOpen, setJoinOpen] = useState(false);

  // Create form
  const [name, setName] = useState('');
  const [category, setCategory] = useState('Hackathon');
  const [description, setDescription] = useState('');
  const [submitting, setSubmitting] = useState(false);

  // Join form
  const [inviteCode, setInviteCode] = useState('');

  const handleCreate = async (e) => {
    e.preventDefault();
    setSubmitting(true);
    try {
      const { data } = await api.post('/workspaces', { name, category, description });
      toast(`Workspace "${data.workspace.name}" created.`, 'success');
      await fetchWorkspaces();
      selectWorkspace(data.workspace._id);
      setCreateOpen(false);
      setName('');
      setDescription('');
      navigate(`/workspaces/${data.workspace._id}`);
    } catch (err) {
      toast(getApiError(err, 'Failed to create workspace.'), 'error');
    } finally {
      setSubmitting(false);
    }
  };

  const handleJoin = async (e) => {
    e.preventDefault();
    setSubmitting(true);
    try {
      const { data } = await api.post('/workspaces/join', { inviteCode });
      toast(`Joined "${data.workspace.name}".`, 'success');
      await fetchWorkspaces();
      selectWorkspace(data.workspace._id);
      setJoinOpen(false);
      setInviteCode('');
      navigate(`/workspaces/${data.workspace._id}`);
    } catch (err) {
      toast(getApiError(err, 'Invalid invite code.'), 'error');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="space-y-6 animate-fade-in">
      <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
        <div>
          <h1 className="text-xl font-semibold tracking-tight text-gray-900">Workspaces</h1>
          <p className="mt-0.5 text-sm text-gray-500">
            Organize teams, hackathons, college events, and operations into dedicated workspaces.
          </p>
        </div>

        <div className="flex items-center gap-2.5">
          <button type="button" onClick={() => setJoinOpen(true)} className="btn-secondary">
            <KeyRound className="h-4 w-4" />
            Join with code
          </button>
          <button type="button" onClick={() => setCreateOpen(true)} className="btn-primary">
            <Plus className="h-4 w-4" />
            New workspace
          </button>
        </div>
      </div>

      {loadingWorkspaces ? (
        <div className="grid grid-cols-1 gap-4 md:grid-cols-2 lg:grid-cols-3">
          {[1, 2, 3].map((i) => (
            <div key={i} className="h-44 animate-pulse rounded-xl border border-gray-200 bg-white" />
          ))}
        </div>
      ) : workspaces.length === 0 ? (
        <div className="card flex flex-col items-center justify-center py-14 text-center">
          <Layers className="h-8 w-8 text-gray-300" />
          <h3 className="mt-3 text-sm font-semibold text-gray-900">No workspaces yet</h3>
          <p className="mt-1 max-w-sm text-xs text-gray-500">
            Create your first workspace for a team project or hackathon, or join an existing one
            using an invite code.
          </p>
          <button type="button" onClick={() => setCreateOpen(true)} className="btn-primary mt-4">
            <Plus className="h-4 w-4" />
            Create workspace
          </button>
        </div>
      ) : (
        <div className="grid grid-cols-1 gap-4 md:grid-cols-2 lg:grid-cols-3">
          {workspaces.map((ws) => {
            const pct = ws.taskCount > 0 ? Math.round((ws.completedTaskCount / ws.taskCount) * 100) : 0;
            return (
              <div
                key={ws._id}
                onClick={() => {
                  selectWorkspace(ws._id);
                  navigate(`/workspaces/${ws._id}`);
                }}
                className="card group flex cursor-pointer flex-col justify-between p-5 transition-all duration-150 hover:border-gray-300 hover:shadow-md"
              >
                <div>
                  <div className="flex items-center justify-between gap-2">
                    <span className="rounded-md bg-gray-100 px-2 py-0.5 text-[11px] font-medium text-gray-600">
                      {ws.category}
                    </span>
                    <RoleBadge role={ws.myRole} />
                  </div>
                  <h2 className="mt-3 text-base font-semibold text-gray-900 group-hover:text-accent-700">
                    {ws.name}
                  </h2>
                  <p className="mt-1 line-clamp-2 text-xs leading-relaxed text-gray-500">
                    {ws.description || 'No workspace description added yet.'}
                  </p>
                </div>

                <div className="mt-5 space-y-3 border-t border-gray-100 pt-4">
                  <div className="flex items-center justify-between text-xs text-gray-500">
                    <span className="inline-flex items-center gap-1.5">
                      <FolderKanban className="h-3.5 w-3.5 text-gray-400" />
                      {ws.projectCount} projects
                    </span>
                    <span>
                      {ws.completedTaskCount}/{ws.taskCount} tasks ({pct}%)
                    </span>
                  </div>
                  <div className="flex items-center justify-between">
                    <AvatarGroup users={(ws.members || []).map((m) => m.user)} max={4} size="xs" />
                    <span className="inline-flex items-center gap-1 text-xs font-medium text-accent-600 opacity-0 transition-opacity group-hover:opacity-100">
                      Open <ArrowRight className="h-3.5 w-3.5" />
                    </span>
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      )}

      {/* Create Workspace Modal */}
      <Modal
        open={createOpen}
        onClose={() => setCreateOpen(false)}
        title="Create workspace"
        subtitle="Set up a shared home for projects, members, and boards."
      >
        <form onSubmit={handleCreate} className="space-y-4">
          <div>
            <label className="mb-1.5 block text-xs font-medium text-gray-700">Workspace name</label>
            <input
              type="text"
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder="e.g., Spring Hackathon 2026"
              className="input-field"
              required
              autoFocus
            />
          </div>
          <div>
            <label className="mb-1.5 block text-xs font-medium text-gray-700">Category</label>
            <select
              value={category}
              onChange={(e) => setCategory(e.target.value)}
              className="input-field"
            >
              <option value="Hackathon">Hackathon</option>
              <option value="Engineering">Engineering</option>
              <option value="Product">Product</option>
              <option value="Campus Event">Campus Event</option>
              <option value="Operations">Operations</option>
              <option value="General">General</option>
            </select>
          </div>
          <div>
            <label className="mb-1.5 block text-xs font-medium text-gray-700">Description</label>
            <textarea
              rows={3}
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              placeholder="What will your team coordinate here?"
              className="input-field resize-none"
            />
          </div>
          <div className="flex justify-end gap-2 border-t border-gray-100 pt-4">
            <button type="button" onClick={() => setCreateOpen(false)} className="btn-secondary">
              Cancel
            </button>
            <button type="submit" disabled={submitting} className="btn-primary">
              {submitting ? 'Creating...' : 'Create workspace'}
            </button>
          </div>
        </form>
      </Modal>

      {/* Join Workspace Modal */}
      <Modal
        open={joinOpen}
        onClose={() => setJoinOpen(false)}
        title="Join a workspace"
        subtitle="Enter an invite code shared by your workspace Admin."
      >
        <form onSubmit={handleJoin} className="space-y-4">
          <div>
            <label className="mb-1.5 block text-xs font-medium text-gray-700">Invite code</label>
            <input
              type="text"
              value={inviteCode}
              onChange={(e) => setInviteCode(e.target.value.toUpperCase())}
              placeholder="e.g., NEXUS26A"
              className="input-field font-mono uppercase"
              required
              autoFocus
            />
          </div>
          <div className="flex justify-end gap-2 border-t border-gray-100 pt-4">
            <button type="button" onClick={() => setJoinOpen(false)} className="btn-secondary">
              Cancel
            </button>
            <button type="submit" disabled={submitting} className="btn-primary">
              {submitting ? 'Joining...' : 'Join workspace'}
            </button>
          </div>
        </form>
      </Modal>
    </div>
  );
}
