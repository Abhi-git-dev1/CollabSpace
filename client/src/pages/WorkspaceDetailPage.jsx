import { useState, useEffect, useCallback } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { motion } from 'framer-motion';
import api, { getApiError } from '../api/client';
import { useWorkspace } from '../context/WorkspaceContext';
import { useToast } from '../context/ToastContext';
import Avatar, { AvatarGroup } from '../components/ui/Avatar';
import { RoleBadge } from '../components/ui/Badge';
import Modal from '../components/ui/Modal';
import EmptyState from '../components/ui/EmptyState';
import { formatFullDate } from '../utils/formatters';
import {
  Plus,
  Copy,
  UserPlus,
  ArrowLeft,
  Calendar,
  ArrowRight,
  FolderKanban,
} from 'lucide-react';

const PROJECT_STATUS_STYLES = {
  Active:
    'bg-indigo-50 text-indigo-700 dark:bg-indigo-500/15 dark:text-indigo-300',
  Planning:
    'bg-sky-50 text-sky-700 dark:bg-sky-500/15 dark:text-sky-300',
  'On Hold':
    'bg-amber-50 text-amber-700 dark:bg-amber-500/15 dark:text-amber-300',
  Completed:
    'bg-emerald-50 text-emerald-700 dark:bg-emerald-500/15 dark:text-emerald-300',
};

export default function WorkspaceDetailPage() {
  const { id } = useParams();
  const navigate = useNavigate();
  const { selectWorkspace, fetchWorkspaces } = useWorkspace();
  const { toast } = useToast();

  const [workspace, setWorkspace] = useState(null);
  const [projects, setProjects] = useState([]);
  const [loading, setLoading] = useState(true);

  const [projModalOpen, setProjModalOpen] = useState(false);
  const [inviteModalOpen, setInviteModalOpen] = useState(false);

  const [projName, setProjName] = useState('');
  const [projKey, setProjKey] = useState('');
  const [projDesc, setProjDesc] = useState('');
  const [projDeadline, setProjDeadline] = useState('');
  const [projStatus, setProjStatus] = useState('Active');
  const [submitting, setSubmitting] = useState(false);

  const [inviteEmail, setInviteEmail] = useState('');
  const [inviteRole, setInviteRole] = useState('Member');

  const loadWorkspace = useCallback(async () => {
    setLoading(true);
    try {
      const { data } = await api.get(`/workspaces/${id}`);
      setWorkspace(data.workspace);
      setProjects(data.projects);
      selectWorkspace(data.workspace._id);
    } catch (err) {
      toast(getApiError(err, 'Unable to load workspace.'), 'error');
      navigate('/workspaces');
    } finally {
      setLoading(false);
    }
  }, [id, navigate, selectWorkspace, toast]);

  useEffect(() => {
    loadWorkspace();
  }, [loadWorkspace]);

  const canManage = workspace && ['Admin', 'Manager'].includes(workspace.myRole);

  const handleCopyInvite = () => {
    if (!workspace?.inviteCode) return;
    navigator.clipboard.writeText(workspace.inviteCode);
    toast(`Invite code ${workspace.inviteCode} copied.`, 'success');
  };

  const handleCreateProject = async (e) => {
    e.preventDefault();
    setSubmitting(true);
    try {
      const { data } = await api.post('/projects', {
        workspaceId: workspace._id,
        name: projName,
        key: projKey || undefined,
        description: projDesc,
        status: projStatus,
        deadline: projDeadline || null,
        members: workspace.members.map((m) => m.user._id),
      });
      toast(`Project "${data.project.name}" created.`, 'success');
      setProjects((prev) => [data.project, ...prev]);
      await fetchWorkspaces();
      setProjModalOpen(false);
      setProjName('');
      setProjKey('');
      setProjDesc('');
      setProjDeadline('');
    } catch (err) {
      toast(getApiError(err, 'Could not create project.'), 'error');
    } finally {
      setSubmitting(false);
    }
  };

  const handleInviteMember = async (e) => {
    e.preventDefault();
    setSubmitting(true);
    try {
      const { data } = await api.post(`/workspaces/${workspace._id}/members`, {
        email: inviteEmail,
        role: inviteRole,
      });
      setWorkspace((prev) => ({ ...prev, members: data.members }));
      toast('Member added to workspace.', 'success');
      setInviteModalOpen(false);
      setInviteEmail('');
    } catch (err) {
      toast(getApiError(err, 'Unable to invite member.'), 'error');
    } finally {
      setSubmitting(false);
    }
  };

  if (loading || !workspace) {
    return (
      <div className="space-y-4">
        <div className="h-24 rounded-2xl skeleton-shimmer" />
        <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
          <div className="h-44 rounded-xl skeleton-shimmer" />
          <div className="h-44 rounded-xl skeleton-shimmer" />
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <div className="card relative overflow-hidden p-6">
        <div className="pointer-events-none absolute right-0 top-0 h-full w-1/3 opacity-50 dark:opacity-25">
          <svg viewBox="0 0 240 120" className="h-full w-full" fill="none">
            <circle cx="200" cy="20" r="70" stroke="currentColor" strokeWidth="1" className="text-accent-500/20" />
            <circle cx="200" cy="20" r="40" stroke="currentColor" strokeWidth="1" strokeDasharray="3 3" className="text-accent-500/25" />
          </svg>
        </div>

        <button
          type="button"
          onClick={() => navigate('/workspaces')}
          className="mb-3 inline-flex items-center gap-1.5 text-xs font-medium text-gray-500 hover:text-gray-900 dark:text-gray-400 dark:hover:text-gray-100"
        >
          <ArrowLeft className="h-3.5 w-3.5" />
          All Workspaces
        </button>

        <div className="relative z-10 flex flex-col justify-between gap-4 sm:flex-row sm:items-start">
          <div>
            <div className="flex flex-wrap items-center gap-2.5">
              <h1 className="text-2xl font-semibold tracking-tight text-gray-900 dark:text-gray-100">
                {workspace.name}
              </h1>
              <RoleBadge role={workspace.myRole} />
            </div>
            <p className="mt-1 max-w-2xl text-sm text-gray-500 dark:text-gray-400">
              {workspace.description || 'Coordinate team projects, milestones, and deliverables.'}
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={handleCopyInvite}
              className="btn-secondary font-mono text-xs"
              title="Copy workspace invite code"
            >
              <Copy className="h-3.5 w-3.5" />
              Code: {workspace.inviteCode}
            </button>
            {canManage && (
              <>
                <button
                  type="button"
                  onClick={() => setInviteModalOpen(true)}
                  className="btn-secondary"
                >
                  <UserPlus className="h-4 w-4" />
                  Invite
                </button>
                <button
                  type="button"
                  onClick={() => setProjModalOpen(true)}
                  className="btn-primary"
                >
                  <Plus className="h-4 w-4" />
                  New project
                </button>
              </>
            )}
          </div>
        </div>
      </div>

      {/* Projects Grid */}
      <div className="space-y-3">
        <div className="flex items-center justify-between">
          <h2 className="text-sm font-semibold text-gray-900 dark:text-gray-100">
            Projects ({projects.length})
          </h2>
        </div>

        {projects.length === 0 ? (
          <EmptyState
            title="No projects in this workspace"
            description={
              canManage
                ? 'Create a project to organize tasks, milestones, and Kanban columns.'
                : 'Ask a workspace Admin or Manager to create a project.'
            }
            icon={FolderKanban}
            action={
              canManage && (
                <button
                  type="button"
                  onClick={() => setProjModalOpen(true)}
                  className="btn-primary"
                >
                  <Plus className="h-4 w-4" />
                  Create project
                </button>
              )
            }
          />
        ) : (
          <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
            {projects.map((proj, idx) => (
              <motion.div
                key={proj._id}
                initial={{ opacity: 0, y: 8 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ duration: 0.22, delay: idx * 0.04 }}
                whileHover={{ y: -2 }}
                onClick={() => navigate(`/projects/${proj._id}`)}
                className="card group cursor-pointer overflow-hidden transition-shadow hover:border-gray-300 hover:shadow-md dark:hover:border-gray-600"
              >
                <div className="h-1.5 w-full bg-gradient-to-r from-accent-500/80 via-indigo-400/60 to-transparent" />
                <div className="p-5">
                  <div className="flex items-center justify-between">
                    <div className="flex items-center gap-2">
                      <span className="rounded-md bg-gray-100 px-2 py-0.5 font-mono text-[11px] font-semibold text-gray-700 dark:bg-obsidian-800 dark:text-gray-300">
                        {proj.key}
                      </span>
                      <span
                        className={`rounded-md px-2 py-0.5 text-[11px] font-medium ${
                          PROJECT_STATUS_STYLES[proj.status] || PROJECT_STATUS_STYLES.Active
                        }`}
                      >
                        {proj.status}
                      </span>
                    </div>
                    {proj.deadline && (
                      <span className="inline-flex items-center gap-1 text-xs text-gray-400 dark:text-gray-500">
                        <Calendar className="h-3.5 w-3.5" />
                        {formatFullDate(proj.deadline)}
                      </span>
                    )}
                  </div>

                  <h3 className="mt-3 text-base font-semibold text-gray-900 group-hover:text-accent-600 dark:text-gray-100 dark:group-hover:text-accent-400">
                    {proj.name}
                  </h3>
                  <p className="mt-1 line-clamp-2 text-xs text-gray-500 dark:text-gray-400">
                    {proj.description || 'No description provided.'}
                  </p>

                  <div className="mt-4 space-y-2">
                    <div className="flex items-center justify-between text-xs text-gray-500 dark:text-gray-400">
                      <span>
                        {proj.completedCount}/{proj.taskCount} tasks completed
                      </span>
                      <span className="font-semibold text-gray-900 dark:text-gray-100">
                        {proj.progress}%
                      </span>
                    </div>
                    <div className="h-1.5 w-full overflow-hidden rounded-full bg-gray-100 dark:bg-obsidian-800">
                      <div
                        style={{ width: `${proj.progress}%` }}
                        className="h-full rounded-full bg-accent-600 transition-all duration-500 dark:bg-accent-400"
                      />
                    </div>
                  </div>

                  <div className="mt-4 flex items-center justify-between border-t border-gray-100 pt-3 dark:border-obsidian-700">
                    <AvatarGroup users={proj.members || []} max={4} size="xs" />
                    <span className="inline-flex items-center gap-1 text-xs font-medium text-accent-600 dark:text-accent-400">
                      Open board <ArrowRight className="h-3.5 w-3.5" />
                    </span>
                  </div>
                </div>
              </motion.div>
            ))}
          </div>
        )}
      </div>

      {/* Team Members Preview */}
      <div className="card p-5">
        <div className="mb-4 flex items-center justify-between">
          <h2 className="text-sm font-semibold text-gray-900 dark:text-gray-100">
            Workspace Members ({workspace.members?.length || 0})
          </h2>
          <button
            type="button"
            onClick={() => navigate('/team')}
            className="text-xs font-medium text-accent-600 hover:text-accent-700 dark:text-accent-400"
          >
            Manage permissions →
          </button>
        </div>

        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-3">
          {(workspace.members || []).map((m) => (
            <div
              key={m.user._id}
              className="flex items-center justify-between rounded-xl border border-gray-100 bg-gray-50/60 px-3.5 py-2.5 dark:border-obsidian-700 dark:bg-obsidian-900/60"
            >
              <div className="flex min-w-0 items-center gap-2.5">
                <Avatar user={m.user} size="sm" online />
                <div className="min-w-0">
                  <div className="truncate text-xs font-semibold text-gray-900 dark:text-gray-100">
                    {m.user.name}
                  </div>
                  <div className="truncate text-[11px] text-gray-500 dark:text-gray-400">
                    {m.user.title}
                  </div>
                </div>
              </div>
              <RoleBadge role={m.role} />
            </div>
          ))}
        </div>
      </div>

      {/* Create Project Modal */}
      <Modal
        open={projModalOpen}
        onClose={() => setProjModalOpen(false)}
        title="Create project"
        subtitle={`Add a new project inside ${workspace.name}.`}
      >
        <form onSubmit={handleCreateProject} className="space-y-4">
          <div className="grid grid-cols-3 gap-3">
            <div className="col-span-2">
              <label className="mb-1.5 block text-xs font-medium text-gray-700 dark:text-gray-300">
                Project name
              </label>
              <input
                type="text"
                value={projName}
                onChange={(e) => setProjName(e.target.value)}
                placeholder="e.g., Judging Portal"
                className="input-field"
                required
                autoFocus
              />
            </div>
            <div>
              <label className="mb-1.5 block text-xs font-medium text-gray-700 dark:text-gray-300">
                Key
              </label>
              <input
                type="text"
                value={projKey}
                onChange={(e) => setProjKey(e.target.value.toUpperCase())}
                placeholder="AUTO"
                maxLength={6}
                className="input-field font-mono uppercase"
              />
            </div>
          </div>

          <div>
            <label className="mb-1.5 block text-xs font-medium text-gray-700 dark:text-gray-300">
              Description
            </label>
            <textarea
              rows={3}
              value={projDesc}
              onChange={(e) => setProjDesc(e.target.value)}
              placeholder="Scope, goals, and deliverables..."
              className="input-field resize-none"
            />
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="mb-1.5 block text-xs font-medium text-gray-700 dark:text-gray-300">
                Status
              </label>
              <select
                value={projStatus}
                onChange={(e) => setProjStatus(e.target.value)}
                className="input-field"
              >
                <option value="Planning">Planning</option>
                <option value="Active">Active</option>
                <option value="On Hold">On Hold</option>
                <option value="Completed">Completed</option>
              </select>
            </div>
            <div>
              <label className="mb-1.5 block text-xs font-medium text-gray-700 dark:text-gray-300">
                Deadline
              </label>
              <input
                type="date"
                value={projDeadline}
                onChange={(e) => setProjDeadline(e.target.value)}
                className="input-field"
              />
            </div>
          </div>

          <div className="flex justify-end gap-2 border-t border-gray-100 pt-4 dark:border-obsidian-700">
            <button type="button" onClick={() => setProjModalOpen(false)} className="btn-secondary">
              Cancel
            </button>
            <button type="submit" disabled={submitting} className="btn-primary">
              {submitting ? 'Creating...' : 'Create project'}
            </button>
          </div>
        </form>
      </Modal>

      {/* Invite Member Modal */}
      <Modal
        open={inviteModalOpen}
        onClose={() => setInviteModalOpen(false)}
        title="Invite team member"
        subtitle="Add an existing CollabSpace user by email."
      >
        <form onSubmit={handleInviteMember} className="space-y-4">
          <div>
            <label className="mb-1.5 block text-xs font-medium text-gray-700 dark:text-gray-300">
              Email address
            </label>
            <input
              type="email"
              value={inviteEmail}
              onChange={(e) => setInviteEmail(e.target.value)}
              placeholder="teammate@collabspace.io"
              className="input-field"
              required
              autoFocus
            />
          </div>
          <div>
            <label className="mb-1.5 block text-xs font-medium text-gray-700 dark:text-gray-300">
              Workspace role
            </label>
            <select
              value={inviteRole}
              onChange={(e) => setInviteRole(e.target.value)}
              className="input-field"
            >
              <option value="Member">Member</option>
              {workspace.myRole === 'Admin' && (
                <>
                  <option value="Manager">Manager</option>
                  <option value="Admin">Admin</option>
                </>
              )}
            </select>
          </div>
          <div className="flex justify-end gap-2 border-t border-gray-100 pt-4 dark:border-obsidian-700">
            <button
              type="button"
              onClick={() => setInviteModalOpen(false)}
              className="btn-secondary"
            >
              Cancel
            </button>
            <button type="submit" disabled={submitting} className="btn-primary">
              {submitting ? 'Inviting...' : 'Send invite'}
            </button>
          </div>
        </form>
      </Modal>
    </div>
  );
}
