import { useState, useEffect, useCallback } from 'react';
import { motion } from 'framer-motion';
import api, { getApiError } from '../api/client';
import { useAuth } from '../context/AuthContext';
import { useWorkspace } from '../context/WorkspaceContext';
import { useToast } from '../context/ToastContext';
import Avatar from '../components/ui/Avatar';
import { RoleBadge } from '../components/ui/Badge';
import Modal from '../components/ui/Modal';
import EmptyState from '../components/ui/EmptyState';
import { UserPlus, Copy, Trash2, Shield, Users, Mail } from 'lucide-react';

export default function TeamMembersPage() {
  const { user } = useAuth();
  const { activeWorkspace, workspaces, selectWorkspace, fetchWorkspaces } = useWorkspace();
  const { toast } = useToast();

  const [members, setMembers] = useState([]);
  const [tasks, setTasks] = useState([]);
  const [myRole, setMyRole] = useState('Member');
  const [loading, setLoading] = useState(true);

  const [inviteOpen, setInviteOpen] = useState(false);
  const [inviteEmail, setInviteEmail] = useState('');
  const [inviteRole, setInviteRole] = useState('Member');
  const [submitting, setSubmitting] = useState(false);

  const loadTeam = useCallback(async () => {
    if (!activeWorkspace?._id) {
      setLoading(false);
      return;
    }
    setLoading(true);
    try {
      const [wsRes, tasksRes] = await Promise.all([
        api.get(`/workspaces/${activeWorkspace._id}`),
        api.get('/tasks', { params: { workspaceId: activeWorkspace._id } }),
      ]);
      setMembers(wsRes.data.workspace.members || []);
      setMyRole(wsRes.data.workspace.myRole || 'Member');
      setTasks(tasksRes.data.tasks || []);
    } catch (err) {
      toast(getApiError(err, 'Unable to load team members.'), 'error');
    } finally {
      setLoading(false);
    }
  }, [activeWorkspace, toast]);

  useEffect(() => {
    loadTeam();
  }, [loadTeam]);

  const canInvite = ['Admin', 'Manager'].includes(myRole);
  const isAdmin = myRole === 'Admin';

  const handleCopyCode = () => {
    if (!activeWorkspace?.inviteCode) return;
    navigator.clipboard.writeText(activeWorkspace.inviteCode);
    toast(`Invite code ${activeWorkspace.inviteCode} copied.`, 'success');
  };

  const handleInvite = async (e) => {
    e.preventDefault();
    setSubmitting(true);
    try {
      const { data } = await api.post(`/workspaces/${activeWorkspace._id}/members`, {
        email: inviteEmail,
        role: inviteRole,
      });
      setMembers(data.members);
      await fetchWorkspaces();
      toast('Member added to workspace.', 'success');
      setInviteOpen(false);
      setInviteEmail('');
    } catch (err) {
      toast(getApiError(err, 'Failed to invite member.'), 'error');
    } finally {
      setSubmitting(false);
    }
  };

  const handleRoleChange = async (memberId, nextRole) => {
    try {
      const { data } = await api.patch(
        `/workspaces/${activeWorkspace._id}/members/${memberId}`,
        { role: nextRole }
      );
      setMembers(data.members);
      await fetchWorkspaces();
      toast('Member role updated.', 'success');
    } catch (err) {
      toast(getApiError(err, 'Unable to change role.'), 'error');
    }
  };

  const handleRemove = async (memberId, memberName) => {
    if (!window.confirm(`Remove ${memberName} from ${activeWorkspace.name}?`)) return;
    try {
      const { data } = await api.delete(
        `/workspaces/${activeWorkspace._id}/members/${memberId}`
      );
      setMembers(data.members);
      await fetchWorkspaces();
      toast(`${memberName} removed from workspace.`, 'info');
    } catch (err) {
      toast(getApiError(err, 'Unable to remove member.'), 'error');
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
        <div>
          <h1 className="text-xl font-semibold tracking-tight text-gray-900 dark:text-gray-100">
            Team Members
          </h1>
          <p className="mt-0.5 text-sm text-gray-500 dark:text-gray-400">
            Manage collaborators, workspace roles (Admin, Manager, Member), and workload.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          {workspaces.length > 0 && (
            <select
              value={activeWorkspace?._id || ''}
              onChange={(e) => selectWorkspace(e.target.value)}
              className="input-field w-auto font-medium"
            >
              {workspaces.map((ws) => (
                <option key={ws._id} value={ws._id}>
                  {ws.name}
                </option>
              ))}
            </select>
          )}

          {activeWorkspace && (
            <button type="button" onClick={handleCopyCode} className="btn-secondary font-mono text-xs">
              <Copy className="h-3.5 w-3.5" />
              {activeWorkspace.inviteCode}
            </button>
          )}

          {canInvite && (
            <button type="button" onClick={() => setInviteOpen(true)} className="btn-primary">
              <UserPlus className="h-4 w-4" />
              Invite member
            </button>
          )}
        </div>
      </div>

      {/* Role Legend */}
      <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
        {[
          {
            role: 'Admin',
            desc: 'Full control over workspace settings, member roles, projects, and tasks.',
          },
          {
            role: 'Manager',
            desc: 'Create & manage projects, Kanban columns, tasks, and invite Members.',
          },
          {
            role: 'Member',
            desc: 'Collaborate on tasks, update checklists, move cards, and join discussions.',
          },
        ].map((item) => (
          <div key={item.role} className="card flex items-start gap-3 p-4">
            <Shield className="mt-0.5 h-4 w-4 shrink-0 text-gray-400 dark:text-gray-500" />
            <div>
              <RoleBadge role={item.role} />
              <p className="mt-1.5 text-xs leading-relaxed text-gray-500 dark:text-gray-400">
                {item.desc}
              </p>
            </div>
          </div>
        ))}
      </div>

      {/* Member Cards Grid */}
      {loading ? (
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {[1, 2, 3].map((i) => (
            <div key={i} className="h-40 rounded-xl skeleton-shimmer" />
          ))}
        </div>
      ) : !activeWorkspace ? (
        <EmptyState
          title="No active workspace"
          description="Join or create a workspace to collaborate with team members."
          icon={Users}
        />
      ) : (
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {members.map((m, idx) => {
            const u = m.user;
            const memberTasks = tasks.filter((t) =>
              (t.assignees || []).some((a) => (a._id || a) === u._id)
            );
            const openCount = memberTasks.filter((t) => t.status !== 'completed').length;
            const doneCount = memberTasks.filter((t) => t.status === 'completed').length;
            const totalCount = openCount + doneCount;
            const completionPct = totalCount > 0 ? Math.round((doneCount / totalCount) * 100) : 0;

            const canRemove =
              (isAdmin && u._id !== user._id) ||
              (myRole === 'Manager' && m.role === 'Member' && u._id !== user._id);

            return (
              <motion.div
                key={u._id}
                initial={{ opacity: 0, y: 8 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ duration: 0.2, delay: idx * 0.04 }}
                className="card flex flex-col justify-between p-5"
              >
                <div>
                  <div className="flex items-start justify-between gap-3">
                    <div className="flex min-w-0 items-center gap-3">
                      <Avatar user={u} size="md" online={u._id === user._id} />
                      <div className="min-w-0">
                        <div className="flex items-center gap-1.5">
                          <span className="truncate text-sm font-semibold text-gray-900 dark:text-gray-100">
                            {u.name}
                          </span>
                          {u._id === user._id && (
                            <span className="rounded bg-gray-100 px-1.5 py-0.5 text-[10px] font-medium text-gray-500 dark:bg-obsidian-800 dark:text-gray-400">
                              You
                            </span>
                          )}
                        </div>
                        <div className="truncate text-xs text-gray-500 dark:text-gray-400">
                          {u.title || 'Team Contributor'}
                        </div>
                      </div>
                    </div>

                    {canRemove && (
                      <button
                        type="button"
                        onClick={() => handleRemove(u._id, u.name)}
                        className="rounded-lg p-1.5 text-gray-400 transition-colors hover:bg-red-50 hover:text-red-600 dark:hover:bg-red-500/15 dark:hover:text-red-400"
                        title="Remove member"
                      >
                        <Trash2 className="h-3.5 w-3.5" />
                      </button>
                    )}
                  </div>

                  <div className="mt-3 flex items-center gap-1.5 text-xs text-gray-500 dark:text-gray-400">
                    <Mail className="h-3.5 w-3.5 shrink-0 text-gray-400" />
                    <span className="truncate">{u.email}</span>
                  </div>
                </div>

                <div className="mt-4 space-y-3 border-t border-gray-100 pt-3.5 dark:border-obsidian-700">
                  <div className="flex items-center justify-between text-xs">
                    <span className="text-gray-500 dark:text-gray-400">
                      <strong className="font-semibold text-gray-900 dark:text-gray-100">
                        {openCount}
                      </strong>{' '}
                      open ·{' '}
                      <strong className="font-semibold text-emerald-600 dark:text-emerald-400">
                        {doneCount}
                      </strong>{' '}
                      done
                    </span>

                    {isAdmin && u._id !== user._id ? (
                      <select
                        value={m.role}
                        onChange={(e) => handleRoleChange(u._id, e.target.value)}
                        className="rounded-lg border border-gray-200 bg-white px-2 py-1 text-[11px] font-medium text-gray-700 focus:border-accent-500 focus:outline-none dark:border-obsidian-700 dark:bg-obsidian-900 dark:text-gray-200"
                      >
                        <option value="Admin">Admin</option>
                        <option value="Manager">Manager</option>
                        <option value="Member">Member</option>
                      </select>
                    ) : (
                      <RoleBadge role={m.role} />
                    )}
                  </div>

                  <div className="h-1.5 w-full overflow-hidden rounded-full bg-gray-100 dark:bg-obsidian-800">
                    <div
                      style={{ width: `${completionPct}%` }}
                      className="h-full rounded-full bg-accent-600 transition-all duration-500 dark:bg-accent-400"
                    />
                  </div>
                </div>
              </motion.div>
            );
          })}
        </div>
      )}

      {/* Invite Modal */}
      <Modal
        open={inviteOpen}
        onClose={() => setInviteOpen(false)}
        title={`Invite to ${activeWorkspace?.name || 'Workspace'}`}
        subtitle="Add an existing user by their registered email."
      >
        <form onSubmit={handleInvite} className="space-y-4">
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
              Role
            </label>
            <select
              value={inviteRole}
              onChange={(e) => setInviteRole(e.target.value)}
              className="input-field"
            >
              <option value="Member">Member</option>
              {isAdmin && (
                <>
                  <option value="Manager">Manager</option>
                  <option value="Admin">Admin</option>
                </>
              )}
            </select>
          </div>
          <div className="flex justify-end gap-2 border-t border-gray-100 pt-4 dark:border-obsidian-700">
            <button type="button" onClick={() => setInviteOpen(false)} className="btn-secondary">
              Cancel
            </button>
            <button type="submit" disabled={submitting} className="btn-primary">
              {submitting ? 'Adding...' : 'Add member'}
            </button>
          </div>
        </form>
      </Modal>
    </div>
  );
}
