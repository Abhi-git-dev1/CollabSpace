import { useState, useEffect, useCallback } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import api, { getApiError } from '../api/client';
import { useWorkspace } from '../context/WorkspaceContext';
import { useToast } from '../context/ToastContext';
import Avatar, { AvatarGroup } from '../components/ui/Avatar';
import { RoleBadge } from '../components/ui/Badge';
import Modal from '../components/ui/Modal';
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

export default function WorkspaceDetailPage() {
  const { id } = useParams();
  const navigate = useNavigate();
  const { selectWorkspace, fetchWorkspaces } = useWorkspace();
  const { toast } = useToast();

  const [workspace, setWorkspace] = useState(null);
  const [projects, setProjects] = useState([]);
  const [loading, setLoading] = useState(true);

  // Modals
  const [projModalOpen, setProjModalOpen] = useState(false);
  const [inviteModalOpen, setInviteModalOpen] = useState(false);

  // Project form
  const [projName, setProjName] = useState('');
  const [projKey, setProjKey] = useState('');
  const [projDesc, setProjDesc] = useState('');
  const [projDeadline, setProjDeadline] = useState('');
  const [projStatus, setProjStatus] = useState('Active');
  const [submitting, setSubmitting] = useState(false);

  // Invite form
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
        <div className="h-8 w-64 animate-pulse rounded bg-gray-200/70" />
        <div className="h-40 animate-pulse rounded-xl bg-white border border-gray-200/70" />
      </div>
    );
  }

  return (
    <div className="space-y-6 animate-fade-in">
      <div>
        <button
          type="button"
          onClick={() => navigate('/workspaces')}
          className="mb-3 inline-flex items-center gap-1.5 text-xs font-medium text-gray-500 hover:text-gray-900"
        >
          <ArrowLeft className="h-3.5 w-3.5" />
          All Workspaces
        </button>

        <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-start">
          <div>
            <div className="flex items-center gap-2.5">
              <h1 className="text-2xl font-semibold tracking-tight text-gray-900">
                {workspace.name}
              </h1>
              <RoleBadge role={workspace.myRole} />
            </div>
            <p className="mt-1 max-w-2xl text-sm text-gray-500">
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
          <h2 className="text-sm font-semibold text-gray-900">
            Projects ({projects.length})
          </h2>
        </div>

        {projects.length === 0 ? (
          <div className="card flex flex-col items-center justify-center py-12 text-center">
            <FolderKanban className="h-8 w-8 text-gray-300" />
            <p className="mt-2 text-sm font-medium text-gray-900">No projects in this workspace</p>
            <p className="mt-1 text-xs text-gray-500">
              {canManage
                ? 'Create a project to organize tasks and Kanban columns.'
                : 'Ask a workspace Admin or Manager to create a project.'}
            </p>
            {canManage && (
              <button
                type="button"
                onClick={() => setProjModalOpen(true)}
                className="btn-primary mt-4"
              >
                <Plus className="h-4 w-4" />
                Create project
              </button>
            )}
          </div>
        ) : (
          <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
            {projects.map((proj) => (
              <div
                key={proj._id}
                onClick={() => navigate(`/projects/${proj._id}`)}
                className="card group cursor-pointer p-5 transition-all duration-150 hover:border-gray-300 hover:shadow-md"
              >
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-2">
                    <span className="rounded-md bg-gray-100 px-2 py-0.5 font-mono text-[11px] font-semibold text-gray-700">
                      {proj.key}
                    </span>
                    <span className="rounded-md bg-indigo-50 px-2 py-0.5 text-[11px] font-medium text-indigo-700">
                      {proj.status}
                    </span>
                  </div>
                  {proj.deadline && (
                    <span className="inline-flex items-center gap-1 text-xs text-gray-400">
                      <Calendar className="h-3.5 w-3.5" />
                      {formatFullDate(proj.deadline)}
                    </span>
                  )}
                </div>

                <h3 className="mt-3 text-base font-semibold text-gray-900 group-hover:text-accent-700">
                  {proj.name}
                </h3>
                <p className="mt-1 line-clamp-2 text-xs text-gray-500">
                  {proj.description || 'No description provided.'}
                </p>

                <div className="mt-4 space-y-2">
                  <div className="flex items-center justify-between text-xs text-gray-500">
                    <span>
                      {proj.completedCount}/{proj.taskCount} tasks completed
                    </span>
                    <span className="font-semibold text-gray-900">{proj.progress}%</span>
                  </div>
                  <div className="h-1.5 w-full overflow-hidden rounded-full bg-gray-100">
                    <div
                      style={{ width: `${proj.progress}%` }}
                      className="h-full rounded-full bg-accent-600 transition-all duration-500"
                    />
                  </div>
                </div>

                <div className="mt-4 flex items-center justify-between border-t border-gray-100 pt-3">
                  <AvatarGroup users={proj.members || []} max={4} size="xs" />
                  <span className="inline-flex items-center gap-1 text-xs font-medium text-accent-600">
                    Open board <ArrowRight className="h-3.5 w-3.5" />
                  </span>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>

      {/* Team Members Preview */}
      <div className="card p-5">
        <div className="mb-4 flex items-center justify-between">
          <h2 className="text-sm font-semibold text-gray-900">
            Workspace Members ({workspace.members?.length || 0})
          </h2>
          <button
            type="button"
            onClick={() => navigate('/team')}
            className="text-xs font-medium text-accent-600 hover:text-accent-700"
          >
            Manage permissions →
          </button>
        </div>

        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-3">
          {(workspace.members || []).map((m) => (
            <div
              key={m.user._id}
              className="flex items-center justify-between rounded-xl border border-gray-100 bg-gray-50/50 px-3.5 py-2.5"
            >
              <div className="flex min-w-0 items-center gap-2.5">
                <Avatar user={m.user} size="sm" />
                <div className="min-w-0">
                  <div className="truncate text-xs font-semibold text-gray-900">{m.user.name}</div>
                  <div className="truncate text-[11px] text-gray-500">{m.user.title}</div>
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
              <label className="mb-1.5 block text-xs font-medium text-gray-700">Project name</label>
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
              <label className="mb-1.5 block text-xs font-medium text-gray-700">Key</label>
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
            <label className="mb-1.5 block text-xs font-medium text-gray-700">Description</label>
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
              <label className="mb-1.5 block text-xs font-medium text-gray-700">Status</label>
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
              <label className="mb-1.5 block text-xs font-medium text-gray-700">Deadline</label>
              <input
                type="date"
                value={projDeadline}
                onChange={(e) => setProjDeadline(e.target.value)}
                className="input-field"
              />
            </div>
          </div>

          <div className="flex justify-end gap-2 border-t border-gray-100 pt-4">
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
            <label className="mb-1.5 block text-xs font-medium text-gray-700">Email address</label>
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
            <label className="mb-1.5 block text-xs font-medium text-gray-700">Workspace role</label>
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
          <div className="flex justify-end gap-2 border-t border-gray-100 pt-4">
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
