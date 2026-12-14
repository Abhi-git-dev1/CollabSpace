import { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import api, { getApiError } from '../api/client';
import { useAuth } from '../context/AuthContext';
import { useWorkspace } from '../context/WorkspaceContext';
import { useToast } from '../context/ToastContext';
import Avatar, { AvatarGroup } from '../components/ui/Avatar';
import { PriorityBadge } from '../components/ui/Badge';
import {
  CompletionRing,
  WeeklyVelocityChart,
  StatusBreakdownBar,
} from '../components/dashboard/AnalyticsCharts';
import { formatShortDate, formatRelativeTime, getDeadlineMeta } from '../utils/formatters';
import {
  CheckCircle2,
  Clock,
  ListTodo,
  AlertCircle,
  ArrowUpRight,
  Calendar,
  FolderKanban,
  Activity,
} from 'lucide-react';

export default function DashboardPage() {
  const { user } = useAuth();
  const { activeWorkspace } = useWorkspace();
  const { toast } = useToast();
  const navigate = useNavigate();

  const [scope, setScope] = useState('all'); // 'all' | 'workspace'
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let mounted = true;
    setLoading(true);
    const params = scope === 'workspace' && activeWorkspace ? { workspaceId: activeWorkspace._id } : {};
    api
      .get('/dashboard/overview', { params })
      .then((res) => {
        if (mounted) setData(res.data);
      })
      .catch((err) => {
        if (mounted) toast(getApiError(err, 'Failed to load dashboard.'), 'error');
      })
      .finally(() => {
        if (mounted) setLoading(false);
      });
    return () => {
      mounted = false;
    };
  }, [scope, activeWorkspace, toast]);

  const firstName = user?.name?.split(' ')[0] || 'there';

  if (loading) {
    return (
      <div className="space-y-6 animate-fade-in">
        <div className="h-8 w-56 animate-pulse rounded-lg bg-gray-200/70" />
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
          {[1, 2, 3, 4].map((i) => (
            <div key={i} className="h-28 animate-pulse rounded-xl bg-white border border-gray-200/70" />
          ))}
        </div>
        <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
          <div className="h-64 animate-pulse rounded-xl bg-white border border-gray-200/70" />
          <div className="h-64 animate-pulse rounded-xl bg-white border border-gray-200/70" />
        </div>
      </div>
    );
  }

  const metrics = data?.metrics || {};
  const statCards = [
    {
      label: 'Assigned to me',
      value: metrics.assignedToMe ?? 0,
      sub: `${metrics.myPending ?? 0} active`,
      icon: ListTodo,
      onClick: () => navigate('/my-tasks'),
    },
    {
      label: 'Pending work',
      value: metrics.pendingTasks ?? 0,
      sub: `Across ${metrics.projectCount ?? 0} projects`,
      icon: Clock,
      onClick: () => navigate('/board'),
    },
    {
      label: 'Completed tasks',
      value: metrics.completedTasks ?? 0,
      sub: `${metrics.completionRate ?? 0}% overall rate`,
      icon: CheckCircle2,
      onClick: () => navigate('/board'),
    },
    {
      label: 'Due within 5 days',
      value: metrics.dueSoonCount ?? 0,
      sub: 'Requires attention',
      icon: AlertCircle,
      onClick: () => navigate('/my-tasks'),
    },
  ];

  return (
    <div className="space-y-6 animate-fade-in">
      {/* Header */}
      <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
        <div>
          <h1 className="text-xl font-semibold tracking-tight text-gray-900">
            Good evening, {firstName}
          </h1>
          <p className="mt-0.5 text-sm text-gray-500">
            Here is your workspace overview, upcoming deadlines, and team velocity.
          </p>
        </div>

        <div className="inline-flex rounded-xl border border-gray-200 bg-white p-1 shadow-card">
          <button
            type="button"
            onClick={() => setScope('all')}
            className={`rounded-lg px-3 py-1.5 text-xs font-medium transition-colors ${
              scope === 'all' ? 'bg-accent-50 text-accent-700' : 'text-gray-600 hover:text-gray-900'
            }`}
          >
            All Workspaces
          </button>
          {activeWorkspace && (
            <button
              type="button"
              onClick={() => setScope('workspace')}
              className={`rounded-lg px-3 py-1.5 text-xs font-medium transition-colors ${
                scope === 'workspace'
                  ? 'bg-accent-50 text-accent-700'
                  : 'text-gray-600 hover:text-gray-900'
              }`}
            >
              {activeWorkspace.name}
            </button>
          )}
        </div>
      </div>

      {/* KPI Row */}
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
        {statCards.map((card) => {
          const Icon = card.icon;
          return (
            <button
              key={card.label}
              type="button"
              onClick={card.onClick}
              className="card group flex flex-col justify-between p-5 text-left transition-all duration-150 hover:border-gray-300 hover:shadow-md"
            >
              <div className="flex items-center justify-between">
                <span className="text-xs font-medium text-gray-500">{card.label}</span>
                <span className="rounded-lg bg-gray-50 p-1.5 text-gray-400 transition-colors group-hover:bg-accent-50 group-hover:text-accent-600">
                  <Icon className="h-4 w-4" />
                </span>
              </div>
              <div className="mt-3 flex items-baseline justify-between">
                <span className="text-2xl font-semibold tracking-tight text-gray-900">
                  {card.value}
                </span>
                <span className="text-[11px] text-gray-400">{card.sub}</span>
              </div>
            </button>
          );
        })}
      </div>

      {/* Analytics Row */}
      <div className="grid grid-cols-1 gap-4 lg:grid-cols-5">
        {/* Progress & Distribution */}
        <div className="card p-5 lg:col-span-3">
          <div className="mb-5 flex items-center justify-between">
            <div>
              <h2 className="text-sm font-semibold text-gray-900">Workspace Progress & Status</h2>
              <p className="text-xs text-gray-500">Task distribution across workflow stages</p>
            </div>
            <span className="rounded-md bg-gray-100 px-2.5 py-1 text-xs font-medium text-gray-600">
              {metrics.totalTasks ?? 0} total tasks
            </span>
          </div>

          <div className="flex flex-col gap-6 sm:flex-row sm:items-center">
            <div className="flex flex-col items-center justify-center rounded-xl border border-gray-100 bg-gray-50/50 px-6 py-4">
              <CompletionRing percentage={metrics.completionRate ?? 0} />
              <span className="mt-2 text-xs font-medium text-gray-600">Completion rate</span>
            </div>
            <div className="flex-1">
              <StatusBreakdownBar
                items={data?.statusDistribution || []}
                total={metrics.totalTasks ?? 0}
              />
            </div>
          </div>
        </div>

        {/* 7-day Velocity */}
        <div className="card p-5 lg:col-span-2">
          <div className="mb-2">
            <h2 className="text-sm font-semibold text-gray-900">7-Day Task Velocity</h2>
            <p className="text-xs text-gray-500">Daily tasks created vs. completed</p>
          </div>
          <WeeklyVelocityChart data={data?.weeklyTrend || []} />
        </div>
      </div>

      {/* Project Progress + Deadlines + Activity */}
      <div className="grid grid-cols-1 gap-4 lg:grid-cols-3">
        {/* Projects Progress */}
        <div className="card p-5 lg:col-span-2">
          <div className="mb-4 flex items-center justify-between">
            <div className="flex items-center gap-2">
              <FolderKanban className="h-4 w-4 text-gray-400" />
              <h2 className="text-sm font-semibold text-gray-900">Active Projects</h2>
            </div>
            <button
              type="button"
              onClick={() => navigate('/workspaces')}
              className="inline-flex items-center gap-1 text-xs font-medium text-accent-600 hover:text-accent-700"
            >
              View all
              <ArrowUpRight className="h-3.5 w-3.5" />
            </button>
          </div>

          {(data?.projectProgress || []).length === 0 ? (
            <div className="rounded-xl border border-dashed border-gray-200 py-10 text-center text-xs text-gray-400">
              No projects yet. Create one inside a workspace to get started.
            </div>
          ) : (
            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
              {(data?.projectProgress || []).slice(0, 4).map((proj) => (
                <button
                  key={proj._id}
                  type="button"
                  onClick={() => navigate(`/projects/${proj._id}`)}
                  className="group rounded-xl border border-gray-200/80 bg-gray-50/40 p-4 text-left transition-all hover:border-gray-300 hover:bg-white hover:shadow-card"
                >
                  <div className="flex items-center justify-between gap-2">
                    <span className="rounded bg-white px-2 py-0.5 font-mono text-[11px] font-medium text-gray-600 ring-1 ring-gray-200">
                      {proj.key}
                    </span>
                    <span className="text-[11px] text-gray-400">{proj.workspaceName}</span>
                  </div>
                  <h3 className="mt-2.5 truncate text-sm font-semibold text-gray-900 group-hover:text-accent-700">
                    {proj.name}
                  </h3>
                  <div className="mt-3 flex items-center justify-between text-xs text-gray-500">
                    <span>
                      {proj.completedTasks}/{proj.totalTasks} tasks
                    </span>
                    <span className="font-medium text-gray-900">{proj.progress}%</span>
                  </div>
                  <div className="mt-1.5 h-1.5 w-full overflow-hidden rounded-full bg-gray-200">
                    <div
                      style={{ width: `${proj.progress}%` }}
                      className="h-full rounded-full bg-accent-600 transition-all duration-500"
                    />
                  </div>
                  <div className="mt-3 flex items-center justify-between">
                    <AvatarGroup users={proj.members || []} max={3} size="xs" />
                    <span className="text-[11px] text-gray-400">
                      {proj.deadline ? `Due ${formatShortDate(proj.deadline)}` : 'No deadline'}
                    </span>
                  </div>
                </button>
              ))}
            </div>
          )}
        </div>

        {/* Upcoming Deadlines */}
        <div className="card p-5">
          <div className="mb-4 flex items-center gap-2">
            <Calendar className="h-4 w-4 text-gray-400" />
            <h2 className="text-sm font-semibold text-gray-900">Upcoming Deadlines</h2>
          </div>
          {(data?.upcomingDeadlines || []).length === 0 ? (
            <p className="py-8 text-center text-xs text-gray-400">No upcoming deadlines.</p>
          ) : (
            <div className="space-y-2.5">
              {(data?.upcomingDeadlines || []).map((task) => {
                const meta = getDeadlineMeta(task.deadline, task.status);
                return (
                  <button
                    key={task._id}
                    type="button"
                    onClick={() =>
                      navigate(`/projects/${task.project?._id || task.project}?task=${task._id}`)
                    }
                    className="flex w-full items-start justify-between gap-3 rounded-xl border border-gray-100 bg-gray-50/50 p-3 text-left transition-colors hover:border-gray-200 hover:bg-white"
                  >
                    <div className="min-w-0">
                      <div className="flex items-center gap-1.5">
                        <span className="font-mono text-[10px] font-medium text-gray-400">
                          {task.taskCode}
                        </span>
                        <PriorityBadge priority={task.priority} />
                      </div>
                      <p className="mt-1 truncate text-xs font-medium text-gray-900">
                        {task.title}
                      </p>
                    </div>
                    <span
                      className={`shrink-0 rounded-md px-2 py-0.5 text-[11px] font-medium ${
                        meta.tone === 'danger'
                          ? 'bg-red-50 text-red-700'
                          : meta.tone === 'warning'
                          ? 'bg-amber-50 text-amber-700'
                          : 'bg-gray-100 text-gray-600'
                      }`}
                    >
                      {meta.label}
                    </span>
                  </button>
                );
              })}
            </div>
          )}
        </div>
      </div>

      {/* Recent Team Activity */}
      <div className="card p-5">
        <div className="mb-4 flex items-center gap-2">
          <Activity className="h-4 w-4 text-gray-400" />
          <h2 className="text-sm font-semibold text-gray-900">Recent Team Activity</h2>
        </div>

        {(data?.recentActivity || []).length === 0 ? (
          <p className="py-6 text-center text-xs text-gray-400">No recent activity recorded.</p>
        ) : (
          <div className="divide-y divide-gray-100">
            {(data?.recentActivity || []).slice(0, 6).map((act, idx) => (
              <div key={idx} className="flex items-center justify-between gap-4 py-2.5 text-xs">
                <div className="flex min-w-0 items-center gap-3">
                  <Avatar user={act.actor} size="xs" />
                  <p className="truncate text-gray-600">
                    <span className="font-medium text-gray-900">
                      {act.actor?.name || 'Teammate'}
                    </span>{' '}
                    {act.action} on{' '}
                    <button
                      type="button"
                      onClick={() => navigate(`/projects/${act.projectId}?task=${act.taskId}`)}
                      className="font-mono font-medium text-accent-600 hover:underline"
                    >
                      {act.taskCode}
                    </button>{' '}
                    <span className="text-gray-500">({act.taskTitle})</span>
                  </p>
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
  );
}
