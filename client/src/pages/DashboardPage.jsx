import { useState, useEffect, useMemo } from 'react';
import { useNavigate } from 'react-router-dom';
import { motion } from 'framer-motion';
import api, { getApiError } from '../api/client';
import { useAuth } from '../context/AuthContext';
import { useWorkspace } from '../context/WorkspaceContext';
import { useToast } from '../context/ToastContext';
import Avatar, { AvatarGroup } from '../components/ui/Avatar';
import { PriorityBadge } from '../components/ui/Badge';
import AnimatedCounter from '../components/ui/AnimatedCounter';
import EmptyState from '../components/ui/EmptyState';
import {
  CompletionRing,
  WeeklyVelocityChart,
  TaskDistributionDonut,
  CompletionTrendChart,
  ProjectStatusDistribution,
} from '../components/dashboard/AnalyticsCharts';
import { formatShortDate, formatRelativeTime, getDeadlineMeta } from '../utils/formatters';
import {
  CheckCircle2,
  ArrowUpRight,
  Calendar,
  FolderKanban,
  Activity,
  Users,
  Layers,
  Zap,
  Sparkles,
} from 'lucide-react';

function getGreeting() {
  const hour = new Date().getHours();
  if (hour < 12) return 'Good morning';
  if (hour < 17) return 'Good afternoon';
  return 'Good evening';
}

export default function DashboardPage() {
  const { user } = useAuth();
  const { workspaces, activeWorkspace } = useWorkspace();
  const { toast } = useToast();
  const navigate = useNavigate();

  const [scope, setScope] = useState('all'); // 'all' | 'workspace'
  const [data, setData] = useState(null);
  const [tasks, setTasks] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let mounted = true;
    setLoading(true);
    const params =
      scope === 'workspace' && activeWorkspace ? { workspaceId: activeWorkspace._id } : {};

    Promise.all([
      api.get('/dashboard/overview', { params }),
      api.get('/tasks', { params }),
    ])
      .then(([overviewRes, tasksRes]) => {
        if (!mounted) return;
        setData(overviewRes.data);
        setTasks(tasksRes.data.tasks || []);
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

  // Real team members count & productivity computed from workspaces + tasks
  const { uniqueMembersCount, teamProductivity } = useMemo(() => {
    const targetWorkspaces =
      scope === 'workspace' && activeWorkspace ? [activeWorkspace] : workspaces;
    const memberMap = new Map();

    for (const ws of targetWorkspaces) {
      for (const m of ws.members || []) {
        const u = m.user;
        if (u && u._id && !memberMap.has(u._id)) {
          memberMap.set(u._id, {
            user: u,
            role: m.role,
            assigned: 0,
            completed: 0,
          });
        }
      }
    }

    for (const t of tasks) {
      for (const a of t.assignees || []) {
        const uid = a._id || a;
        if (!memberMap.has(uid) && a.name) {
          memberMap.set(uid, { user: a, role: 'Member', assigned: 0, completed: 0 });
        }
        const entry = memberMap.get(uid);
        if (entry) {
          entry.assigned += 1;
          if (t.status === 'completed') entry.completed += 1;
        }
      }
    }

    const list = Array.from(memberMap.values()).sort(
      (a, b) => b.completed - a.completed || b.assigned - a.assigned
    );

    return {
      uniqueMembersCount: memberMap.size,
      teamProductivity: list.slice(0, 5),
    };
  }, [workspaces, activeWorkspace, scope, tasks]);

  const firstName = user?.name?.split(' ')[0] || 'there';
  const metrics = data?.metrics || {};

  if (loading) {
    return (
      <div className="space-y-6">
        <div className="h-24 w-full rounded-2xl skeleton-shimmer" />
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
          {[1, 2, 3, 4].map((i) => (
            <div key={i} className="h-28 rounded-xl border border-gray-200/70 skeleton-shimmer dark:border-obsidian-700" />
          ))}
        </div>
        <div className="grid grid-cols-1 gap-4 lg:grid-cols-5">
          <div className="h-64 rounded-xl border border-gray-200/70 skeleton-shimmer dark:border-obsidian-700 lg:col-span-3" />
          <div className="h-64 rounded-xl border border-gray-200/70 skeleton-shimmer dark:border-obsidian-700 lg:col-span-2" />
        </div>
      </div>
    );
  }

  const statCards = [
    {
      label: 'Total Projects',
      value: metrics.projectCount ?? 0,
      sub: `Across ${scope === 'workspace' ? 1 : metrics.workspaceCount ?? 0} workspace(s)`,
      icon: Layers,
      accent: 'text-indigo-600 bg-indigo-50 dark:text-indigo-400 dark:bg-indigo-500/15',
      onClick: () => navigate('/workspaces'),
    },
    {
      label: 'Active Tasks',
      value: metrics.pendingTasks ?? 0,
      sub: `${metrics.dueSoonCount ?? 0} due within 5 days`,
      icon: Zap,
      accent: 'text-amber-600 bg-amber-50 dark:text-amber-400 dark:bg-amber-500/15',
      onClick: () => navigate('/board'),
    },
    {
      label: 'Completed Tasks',
      value: metrics.completedTasks ?? 0,
      sub: `${metrics.completionRate ?? 0}% completion rate`,
      icon: CheckCircle2,
      accent: 'text-emerald-600 bg-emerald-50 dark:text-emerald-400 dark:bg-emerald-500/15',
      onClick: () => navigate('/my-tasks'),
    },
    {
      label: 'Team Members',
      value: uniqueMembersCount,
      sub: `${metrics.assignedToMe ?? 0} tasks assigned to you`,
      icon: Users,
      accent: 'text-sky-600 bg-sky-50 dark:text-sky-400 dark:bg-sky-500/15',
      onClick: () => navigate('/team'),
    },
  ];

  return (
    <div className="space-y-6">
      {/* Welcome Banner with Subtle Abstract Graphic */}
      <div className="card relative overflow-hidden p-6">
        <div className="pointer-events-none absolute right-0 top-0 h-full w-1/2 overflow-hidden opacity-60 dark:opacity-35">
          <svg viewBox="0 0 400 160" className="h-full w-full" fill="none">
            <circle cx="340" cy="30" r="95" stroke="currentColor" strokeWidth="1" className="text-accent-500/15" />
            <circle cx="340" cy="30" r="60" stroke="currentColor" strokeWidth="1" strokeDasharray="4 4" className="text-accent-500/20" />
            <circle cx="250" cy="130" r="70" fill="url(#welcomeGlow)" />
            <defs>
              <radialGradient id="welcomeGlow" cx="0.5" cy="0.5" r="0.5">
                <stop offset="0%" stopColor="#6366F1" stopOpacity="0.14" />
                <stop offset="100%" stopColor="#6366F1" stopOpacity="0" />
              </radialGradient>
            </defs>
          </svg>
        </div>

        <div className="relative z-10 flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
          <div>
            <div className="inline-flex items-center gap-1.5 rounded-full border border-gray-200/80 bg-gray-50 px-2.5 py-0.5 text-[11px] font-medium text-gray-600 dark:border-obsidian-700 dark:bg-obsidian-800 dark:text-gray-300">
              <Sparkles className="h-3 w-3 text-accent-600 dark:text-accent-400" />
              Workspace Pulse
            </div>
            <h1 className="mt-2 text-2xl font-semibold tracking-tight text-gray-900 dark:text-gray-100">
              {getGreeting()}, {firstName}
            </h1>
            <p className="mt-0.5 text-sm text-gray-500 dark:text-gray-400">
              You have{' '}
              <span className="font-medium text-gray-900 dark:text-gray-200">
                {metrics.myPending ?? 0} open tasks
              </span>{' '}
              and{' '}
              <span className="font-medium text-gray-900 dark:text-gray-200">
                {metrics.dueSoonCount ?? 0} upcoming deadlines
              </span>{' '}
              requiring attention.
            </p>
          </div>

          <div className="inline-flex self-start rounded-xl border border-gray-200 bg-gray-50/80 p-1 shadow-card dark:border-obsidian-700 dark:bg-obsidian-900">
            <button
              type="button"
              onClick={() => setScope('all')}
              className={`rounded-lg px-3 py-1.5 text-xs font-medium transition-all ${
                scope === 'all'
                  ? 'bg-white text-accent-700 shadow-sm dark:bg-obsidian-800 dark:text-accent-400'
                  : 'text-gray-600 hover:text-gray-900 dark:text-gray-400 dark:hover:text-gray-200'
              }`}
            >
              All Workspaces
            </button>
            {activeWorkspace && (
              <button
                type="button"
                onClick={() => setScope('workspace')}
                className={`rounded-lg px-3 py-1.5 text-xs font-medium transition-all ${
                  scope === 'workspace'
                    ? 'bg-white text-accent-700 shadow-sm dark:bg-obsidian-800 dark:text-accent-400'
                    : 'text-gray-600 hover:text-gray-900 dark:text-gray-400 dark:hover:text-gray-200'
                }`}
              >
                {activeWorkspace.name}
              </button>
            )}
          </div>
        </div>
      </div>

      {/* KPI Row with Animated Counters */}
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
        {statCards.map((card, idx) => {
          const Icon = card.icon;
          return (
            <motion.button
              key={card.label}
              type="button"
              onClick={card.onClick}
              initial={{ opacity: 0, y: 8 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.25, delay: idx * 0.05 }}
              whileHover={{ y: -2 }}
              className="card group flex flex-col justify-between p-5 text-left transition-shadow hover:border-gray-300 hover:shadow-md dark:hover:border-gray-600"
            >
              <div className="flex items-center justify-between">
                <span className="text-xs font-medium text-gray-500 dark:text-gray-400">
                  {card.label}
                </span>
                <span className={`rounded-lg p-2 transition-transform group-hover:scale-105 ${card.accent}`}>
                  <Icon className="h-4 w-4" />
                </span>
              </div>
              <div className="mt-3 flex items-baseline justify-between gap-2">
                <span className="text-2xl font-semibold tracking-tight text-gray-900 dark:text-gray-100">
                  <AnimatedCounter value={card.value} />
                </span>
                <span className="truncate text-[11px] text-gray-400 dark:text-gray-500">
                  {card.sub}
                </span>
              </div>
            </motion.button>
          );
        })}
      </div>

      {/* Primary Charts Row */}
      <div className="grid grid-cols-1 gap-4 lg:grid-cols-5">
        <div className="card p-5 lg:col-span-3">
          <div className="mb-4 flex items-center justify-between">
            <div>
              <h2 className="text-sm font-semibold text-gray-900 dark:text-gray-100">
                Task Distribution & Completion
              </h2>
              <p className="text-xs text-gray-500 dark:text-gray-400">
                Real-time breakdown across workflow stages
              </p>
            </div>
            <div className="flex items-center gap-2 rounded-lg bg-gray-50 px-2.5 py-1 text-xs font-medium text-gray-600 dark:bg-obsidian-800 dark:text-gray-300">
              <span>{metrics.completionRate ?? 0}% done</span>
            </div>
          </div>
          <TaskDistributionDonut
            items={data?.statusDistribution || []}
            total={metrics.totalTasks ?? 0}
          />
        </div>

        <div className="card p-5 lg:col-span-2">
          <div className="mb-2">
            <h2 className="text-sm font-semibold text-gray-900 dark:text-gray-100">
              Weekly Productivity
            </h2>
            <p className="text-xs text-gray-500 dark:text-gray-400">
              Tasks created vs. completed (7 days)
            </p>
          </div>
          <WeeklyVelocityChart data={data?.weeklyTrend || []} />
        </div>
      </div>

      {/* Secondary Analytics Row: Trend + Project Status + Overall Ring */}
      <div className="grid grid-cols-1 gap-4 lg:grid-cols-3">
        <div className="card p-5">
          <div className="mb-3">
            <h2 className="text-sm font-semibold text-gray-900 dark:text-gray-100">
              Completion Trend
            </h2>
            <p className="text-xs text-gray-500 dark:text-gray-400">
              Cumulative completed tasks over 7 days
            </p>
          </div>
          <CompletionTrendChart data={data?.weeklyTrend || []} />
        </div>

        <div className="card p-5">
          <div className="mb-3">
            <h2 className="text-sm font-semibold text-gray-900 dark:text-gray-100">
              Project Status Distribution
            </h2>
            <p className="text-xs text-gray-500 dark:text-gray-400">
              Breakdown across {data?.projectProgress?.length || 0} project(s)
            </p>
          </div>
          <ProjectStatusDistribution projects={data?.projectProgress || []} />
        </div>

        <div className="card flex flex-col justify-between p-5">
          <div>
            <h2 className="text-sm font-semibold text-gray-900 dark:text-gray-100">
              Team Productivity
            </h2>
            <p className="text-xs text-gray-500 dark:text-gray-400">
              Completed vs. assigned tasks per member
            </p>
          </div>

          {teamProductivity.length === 0 ? (
            <div className="my-auto py-8 text-center text-xs text-gray-400 dark:text-gray-500">
              No member assignments yet.
            </div>
          ) : (
            <div className="mt-4 space-y-3">
              {teamProductivity.map((entry) => {
                const pct =
                  entry.assigned > 0 ? Math.round((entry.completed / entry.assigned) * 100) : 0;
                return (
                  <div key={entry.user._id} className="space-y-1">
                    <div className="flex items-center justify-between text-xs">
                      <div className="flex min-w-0 items-center gap-2">
                        <Avatar user={entry.user} size="xs" />
                        <span className="truncate font-medium text-gray-800 dark:text-gray-200">
                          {entry.user.name}
                        </span>
                      </div>
                      <span className="shrink-0 font-mono text-[11px] text-gray-500 dark:text-gray-400">
                        {entry.completed}/{entry.assigned}
                      </span>
                    </div>
                    <div className="h-1.5 w-full overflow-hidden rounded-full bg-gray-100 dark:bg-obsidian-800">
                      <div
                        style={{ width: `${pct}%` }}
                        className="h-full rounded-full bg-accent-600 transition-all duration-700 dark:bg-accent-400"
                      />
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>
      </div>

      {/* Active Projects + Upcoming Deadlines */}
      <div className="grid grid-cols-1 gap-4 lg:grid-cols-3">
        <div className="card p-5 lg:col-span-2">
          <div className="mb-4 flex items-center justify-between">
            <div className="flex items-center gap-2">
              <FolderKanban className="h-4 w-4 text-gray-400" />
              <h2 className="text-sm font-semibold text-gray-900 dark:text-gray-100">
                Active Projects
              </h2>
            </div>
            <button
              type="button"
              onClick={() => navigate('/workspaces')}
              className="inline-flex items-center gap-1 text-xs font-medium text-accent-600 hover:text-accent-700 dark:text-accent-400"
            >
              View all
              <ArrowUpRight className="h-3.5 w-3.5" />
            </button>
          </div>

          {(data?.projectProgress || []).length === 0 ? (
            <EmptyState
              title="No projects yet"
              description="Create a project inside your workspace to start tracking milestones and tasks."
              icon={FolderKanban}
              action={
                <button
                  type="button"
                  onClick={() => navigate('/workspaces')}
                  className="btn-primary text-xs"
                >
                  Open Workspaces
                </button>
              }
            />
          ) : (
            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
              {(data?.projectProgress || []).slice(0, 4).map((proj) => (
                <motion.button
                  key={proj._id}
                  type="button"
                  whileHover={{ y: -2 }}
                  onClick={() => navigate(`/projects/${proj._id}`)}
                  className="group rounded-xl border border-gray-200/80 bg-gray-50/50 p-4 text-left transition-all hover:border-gray-300 hover:bg-white hover:shadow-card dark:border-obsidian-700 dark:bg-obsidian-900/60 dark:hover:border-gray-600 dark:hover:bg-obsidian-800/80"
                >
                  <div className="flex items-center justify-between gap-2">
                    <span className="rounded bg-white px-2 py-0.5 font-mono text-[11px] font-medium text-gray-600 ring-1 ring-gray-200 dark:bg-obsidian-800 dark:text-gray-300 dark:ring-obsidian-700">
                      {proj.key}
                    </span>
                    <span className="text-[11px] text-gray-400 dark:text-gray-500">
                      {proj.workspaceName}
                    </span>
                  </div>
                  <h3 className="mt-2.5 truncate text-sm font-semibold text-gray-900 group-hover:text-accent-700 dark:text-gray-100 dark:group-hover:text-accent-400">
                    {proj.name}
                  </h3>
                  <div className="mt-3 flex items-center justify-between text-xs text-gray-500 dark:text-gray-400">
                    <span>
                      {proj.completedTasks}/{proj.totalTasks} tasks
                    </span>
                    <span className="font-semibold text-gray-900 dark:text-gray-100">
                      {proj.progress}%
                    </span>
                  </div>
                  <div className="mt-1.5 h-1.5 w-full overflow-hidden rounded-full bg-gray-200 dark:bg-obsidian-700">
                    <div
                      style={{ width: `${proj.progress}%` }}
                      className="h-full rounded-full bg-accent-600 transition-all duration-700 dark:bg-accent-400"
                    />
                  </div>
                  <div className="mt-3 flex items-center justify-between">
                    <AvatarGroup users={proj.members || []} max={3} size="xs" />
                    <span className="text-[11px] text-gray-400 dark:text-gray-500">
                      {proj.deadline ? `Due ${formatShortDate(proj.deadline)}` : 'No deadline'}
                    </span>
                  </div>
                </motion.button>
              ))}
            </div>
          )}
        </div>

        {/* Upcoming Deadlines + Overall Ring */}
        <div className="space-y-4">
          <div className="card flex items-center justify-between p-5">
            <div>
              <h2 className="text-sm font-semibold text-gray-900 dark:text-gray-100">
                Overall Health
              </h2>
              <p className="mt-0.5 text-xs text-gray-500 dark:text-gray-400">
                {metrics.completedTasks ?? 0} of {metrics.totalTasks ?? 0} tasks done
              </p>
            </div>
            <CompletionRing percentage={metrics.completionRate ?? 0} size={76} strokeWidth={7} />
          </div>

          <div className="card p-5">
            <div className="mb-3 flex items-center gap-2">
              <Calendar className="h-4 w-4 text-gray-400" />
              <h2 className="text-sm font-semibold text-gray-900 dark:text-gray-100">
                Upcoming Deadlines
              </h2>
            </div>
            {(data?.upcomingDeadlines || []).length === 0 ? (
              <p className="py-6 text-center text-xs text-gray-400 dark:text-gray-500">
                No upcoming deadlines.
              </p>
            ) : (
              <div className="space-y-2.5">
                {(data?.upcomingDeadlines || []).slice(0, 4).map((task) => {
                  const meta = getDeadlineMeta(task.deadline, task.status);
                  return (
                    <button
                      key={task._id}
                      type="button"
                      onClick={() =>
                        navigate(`/projects/${task.project?._id || task.project}?task=${task._id}`)
                      }
                      className="flex w-full items-start justify-between gap-3 rounded-xl border border-gray-100 bg-gray-50/50 p-3 text-left transition-colors hover:border-gray-200 hover:bg-white dark:border-obsidian-700 dark:bg-obsidian-900/60 dark:hover:border-gray-600 dark:hover:bg-obsidian-800"
                    >
                      <div className="min-w-0">
                        <div className="flex items-center gap-1.5">
                          <span className="font-mono text-[10px] font-medium text-gray-400">
                            {task.taskCode}
                          </span>
                          <PriorityBadge priority={task.priority} />
                        </div>
                        <p className="mt-1 truncate text-xs font-medium text-gray-900 dark:text-gray-100">
                          {task.title}
                        </p>
                      </div>
                      <span
                        className={`shrink-0 rounded-md px-2 py-0.5 text-[11px] font-medium ${
                          meta.tone === 'danger'
                            ? 'bg-red-50 text-red-700 dark:bg-red-500/15 dark:text-red-300'
                            : meta.tone === 'warning'
                            ? 'bg-amber-50 text-amber-700 dark:bg-amber-500/15 dark:text-amber-300'
                            : 'bg-gray-100 text-gray-600 dark:bg-obsidian-800 dark:text-gray-300'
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
      </div>

      {/* Recent Team Activity Timeline */}
      <div className="card p-5">
        <div className="mb-4 flex items-center gap-2">
          <Activity className="h-4 w-4 text-gray-400" />
          <h2 className="text-sm font-semibold text-gray-900 dark:text-gray-100">
            Recent Team Activity
          </h2>
        </div>

        {(data?.recentActivity || []).length === 0 ? (
          <p className="py-6 text-center text-xs text-gray-400 dark:text-gray-500">
            No recent activity recorded.
          </p>
        ) : (
          <div className="divide-y divide-gray-100 dark:divide-obsidian-700">
            {(data?.recentActivity || []).slice(0, 6).map((act, idx) => (
              <div key={idx} className="flex items-center justify-between gap-4 py-2.5 text-xs">
                <div className="flex min-w-0 items-center gap-3">
                  <Avatar user={act.actor} size="xs" />
                  <p className="truncate text-gray-600 dark:text-gray-300">
                    <span className="font-medium text-gray-900 dark:text-gray-100">
                      {act.actor?.name || 'Teammate'}
                    </span>{' '}
                    {act.action} on{' '}
                    <button
                      type="button"
                      onClick={() => navigate(`/projects/${act.projectId}?task=${act.taskId}`)}
                      className="font-mono font-medium text-accent-600 hover:underline dark:text-accent-400"
                    >
                      {act.taskCode}
                    </button>{' '}
                    <span className="text-gray-500 dark:text-gray-400">({act.taskTitle})</span>
                  </p>
                </div>
                <span className="shrink-0 text-[11px] text-gray-400 dark:text-gray-500">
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
