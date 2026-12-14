import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { motion } from 'framer-motion';
import api, { getApiError } from '../api/client';
import { useWorkspace } from '../context/WorkspaceContext';
import { useToast } from '../context/ToastContext';
import { AvatarGroup } from '../components/ui/Avatar';
import { RoleBadge } from '../components/ui/Badge';
import Modal from '../components/ui/Modal';
import EmptyState from '../components/ui/EmptyState';
import { Plus, KeyRound, FolderKanban, ArrowRight, Layers } from 'lucide-react';

const CATEGORY_TINTS = {
  Hackathon: 'from-indigo-500/10 via-violet-500/5 to-transparent dark:from-indigo-500/15 dark:via-violet-500/5',
  Product: 'from-sky-500/10 via-indigo-500/5 to-transparent dark:from-sky-500/15 dark:via-indigo-500/5',
  Engineering: 'from-emerald-500/10 via-teal-500/5 to-transparent dark:from-emerald-500/15 dark:via-teal-500/5',
  'Campus Event': 'from-amber-500/10 via-orange-500/5 to-transparent dark:from-amber-500/15 dark:via-orange-500/5',
  Operations: 'from-slate-500/10 via-gray-500/5 to-transparent dark:from-slate-500/15 dark:via-gray-500/5',
  General: 'from-indigo-500/10 via-slate-500/5 to-transparent dark:from-indigo-500/15 dark:via-slate-500/5',
};

export default function WorkspacesPage() {
  const { workspaces, selectWorkspace, fetchWorkspaces, loadingWorkspaces } = useWorkspace();
  const { toast } = useToast();
  const navigate = useNavigate();

  const [createOpen, setCreateOpen] = useState(false);
  const [joinOpen, setJoinOpen] = useState(false);

  const [name, setName] = useState('');
  const [category, setCategory] = useState('Hackathon');
  const [description, setDescription] = useState('');
  const [submitting, setSubmitting] = useState(false);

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
    <div className="space-y-6">
      <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
        <div>
          <h1 className="text-xl font-semibold tracking-tight text-gray-900 dark:text-gray-100">
            Workspaces
          </h1>
          <p className="mt-0.5 text-sm text-gray-500 dark:text-gray-400">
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
            <div
              key={i}
              className="h-48 rounded-xl border border-gray-200 skeleton-shimmer dark:border-obsidian-700"
            />
          ))}
        </div>
      ) : workspaces.length === 0 ? (
        <EmptyState
          title="No workspaces yet"
          description="Create your first workspace for a team project or hackathon, or join an existing one using an invite code."
          icon={Layers}
          action={
            <button type="button" onClick={() => setCreateOpen(true)} className="btn-primary">
              <Plus className="h-4 w-4" />
              Create workspace
            </button>
          }
        />
      ) : (
        <div className="grid grid-cols-1 gap-4 md:grid-cols-2 lg:grid-cols-3">
          {workspaces.map((ws, idx) => {
            const pct =
              ws.taskCount > 0 ? Math.round((ws.completedTaskCount / ws.taskCount) * 100) : 0;
            const gradient = CATEGORY_TINTS[ws.category] || CATEGORY_TINTS.General;

            return (
              <motion.div
                key={ws._id}
                initial={{ opacity: 0, y: 8 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ duration: 0.22, delay: idx * 0.04 }}
                whileHover={{ y: -3 }}
                onClick={() => {
                  selectWorkspace(ws._id);
                  navigate(`/workspaces/${ws._id}`);
                }}
                className="card group relative flex cursor-pointer flex-col justify-between overflow-hidden transition-shadow hover:border-gray-300 hover:shadow-md dark:hover:border-gray-600"
              >
                {/* Subtle abstract header cover */}
                <div className={`relative h-14 w-full bg-gradient-to-br ${gradient} px-5 pt-4`}>
                  <div className="flex items-center justify-between gap-2">
                    <span className="rounded-md bg-white/90 px-2 py-0.5 text-[11px] font-medium text-gray-700 ring-1 ring-gray-200/70 dark:bg-obsidian-800/90 dark:text-gray-300 dark:ring-obsidian-700">
                      {ws.category}
                    </span>
                    <RoleBadge role={ws.myRole} />
                  </div>
                </div>

                <div className="flex flex-1 flex-col justify-between px-5 pb-5 pt-3">
                  <div>
                    <h2 className="text-base font-semibold text-gray-900 transition-colors group-hover:text-accent-600 dark:text-gray-100 dark:group-hover:text-accent-400">
                      {ws.name}
                    </h2>
                    <p className="mt-1 line-clamp-2 text-xs leading-relaxed text-gray-500 dark:text-gray-400">
                      {ws.description || 'No workspace description added yet.'}
                    </p>
                  </div>

                  <div className="mt-5 space-y-3 border-t border-gray-100 pt-4 dark:border-obsidian-700">
                    <div className="flex items-center justify-between text-xs text-gray-500 dark:text-gray-400">
                      <span className="inline-flex items-center gap-1.5">
                        <FolderKanban className="h-3.5 w-3.5 text-gray-400" />
                        {ws.projectCount} projects
                      </span>
                      <span>
                        {ws.completedTaskCount}/{ws.taskCount} tasks ({pct}%)
                      </span>
                    </div>
                    <div className="h-1.5 w-full overflow-hidden rounded-full bg-gray-100 dark:bg-obsidian-800">
                      <div
                        style={{ width: `${pct}%` }}
                        className="h-full rounded-full bg-accent-600 transition-all duration-500 dark:bg-accent-400"
                      />
                    </div>
                    <div className="flex items-center justify-between pt-0.5">
                      <AvatarGroup users={(ws.members || []).map((m) => m.user)} max={4} size="xs" />
                      <span className="inline-flex items-center gap-1 text-xs font-medium text-accent-600 opacity-0 transition-opacity group-hover:opacity-100 dark:text-accent-400">
                        Open <ArrowRight className="h-3.5 w-3.5" />
                      </span>
                    </div>
                  </div>
                </div>
              </motion.div>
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
            <label className="mb-1.5 block text-xs font-medium text-gray-700 dark:text-gray-300">
              Workspace name
            </label>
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
            <label className="mb-1.5 block text-xs font-medium text-gray-700 dark:text-gray-300">
              Category
            </label>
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
            <label className="mb-1.5 block text-xs font-medium text-gray-700 dark:text-gray-300">
              Description
            </label>
            <textarea
              rows={3}
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              placeholder="What will your team coordinate here?"
              className="input-field resize-none"
            />
          </div>
          <div className="flex justify-end gap-2 border-t border-gray-100 pt-4 dark:border-obsidian-700">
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
            <label className="mb-1.5 block text-xs font-medium text-gray-700 dark:text-gray-300">
              Invite code
            </label>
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
          <div className="flex justify-end gap-2 border-t border-gray-100 pt-4 dark:border-obsidian-700">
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
