import {
  ResponsiveContainer,
  BarChart,
  Bar,
  XAxis,
  YAxis,
  Tooltip,
  CartesianGrid,
  PieChart,
  Pie,
  Cell,
  AreaChart,
  Area,
  Legend,
} from 'recharts';
import { useTheme } from '../../context/ThemeContext';

function CustomTooltip({ active, payload, label }) {
  if (!active || !payload || payload.length === 0) return null;
  return (
    <div className="rounded-xl border border-gray-200 bg-white/95 px-3 py-2 text-xs shadow-elevated backdrop-blur-sm dark:border-obsidian-700 dark:bg-obsidian-850/95 dark:shadow-elevated-dark">
      {label && (
        <div className="mb-1 font-semibold text-gray-900 dark:text-gray-100">{label}</div>
      )}
      <div className="space-y-1">
        {payload.map((entry, idx) => (
          <div key={idx} className="flex items-center justify-between gap-4">
            <span className="flex items-center gap-1.5 text-gray-600 dark:text-gray-300">
              <span
                className="h-2 w-2 rounded-full"
                style={{ backgroundColor: entry.color || entry.payload?.color }}
              />
              {entry.name}
            </span>
            <span className="font-mono font-semibold text-gray-900 dark:text-gray-100">
              {entry.value}
            </span>
          </div>
        ))}
      </div>
    </div>
  );
}

export function CompletionRing({ percentage = 0, size = 92, strokeWidth = 8 }) {
  const { isDark } = useTheme();
  const radius = (size - strokeWidth) / 2;
  const circumference = 2 * Math.PI * radius;
  const offset = circumference - (Math.min(100, Math.max(0, percentage)) / 100) * circumference;

  return (
    <div className="relative inline-flex items-center justify-center" style={{ width: size, height: size }}>
      <svg width={size} height={size} className="-rotate-90">
        <circle
          cx={size / 2}
          cy={size / 2}
          r={radius}
          fill="transparent"
          stroke={isDark ? '#232938' : '#E4E7EC'}
          strokeWidth={strokeWidth}
        />
        <circle
          cx={size / 2}
          cy={size / 2}
          r={radius}
          fill="transparent"
          stroke={isDark ? '#818CF8' : '#4F46E5'}
          strokeWidth={strokeWidth}
          strokeDasharray={circumference}
          strokeDashoffset={offset}
          strokeLinecap="round"
          className="transition-all duration-700 ease-out"
        />
      </svg>
      <div className="absolute inset-0 flex flex-col items-center justify-center">
        <span className="text-lg font-semibold tracking-tight text-gray-900 dark:text-gray-100">
          {percentage}%
        </span>
      </div>
    </div>
  );
}

export function WeeklyVelocityChart({ data = [] }) {
  const { isDark } = useTheme();
  const hasData = data.some((d) => (d.created || 0) > 0 || (d.completed || 0) > 0);

  if (!hasData) {
    return (
      <div className="flex h-52 items-center justify-center rounded-xl border border-dashed border-gray-200 text-xs text-gray-400 dark:border-obsidian-700 dark:text-gray-500">
        No task activity recorded in the last 7 days.
      </div>
    );
  }

  return (
    <div className="h-52 w-full">
      <ResponsiveContainer width="100%" height="100%">
        <BarChart data={data} margin={{ top: 8, right: 8, left: -24, bottom: 0 }} barGap={4}>
          <CartesianGrid
            strokeDasharray="3 3"
            vertical={false}
            stroke={isDark ? '#232938' : '#ECEEF2'}
          />
          <XAxis
            dataKey="day"
            axisLine={false}
            tickLine={false}
            tick={{ fill: isDark ? '#9CA3AF' : '#667085', fontSize: 11 }}
          />
          <YAxis
            allowDecimals={false}
            axisLine={false}
            tickLine={false}
            tick={{ fill: isDark ? '#9CA3AF' : '#667085', fontSize: 11 }}
          />
          <Tooltip
            content={<CustomTooltip />}
            cursor={{ fill: isDark ? 'rgba(255,255,255,0.04)' : 'rgba(16,24,40,0.03)' }}
          />
          <Legend
            iconType="circle"
            iconSize={7}
            wrapperStyle={{ fontSize: 11, paddingTop: 6 }}
          />
          <Bar
            dataKey="created"
            name="Created"
            fill={isDark ? '#334155' : '#D0D5DD'}
            radius={[4, 4, 0, 0]}
            maxBarSize={18}
            animationDuration={700}
          />
          <Bar
            dataKey="completed"
            name="Completed"
            fill={isDark ? '#818CF8' : '#4F46E5'}
            radius={[4, 4, 0, 0]}
            maxBarSize={18}
            animationDuration={850}
          />
        </BarChart>
      </ResponsiveContainer>
    </div>
  );
}

export function TaskDistributionDonut({ items = [], total = 0 }) {
  const { isDark } = useTheme();
  const nonZero = items.filter((i) => i.count > 0);

  return (
    <div className="flex flex-col gap-5 sm:flex-row sm:items-center">
      <div className="relative mx-auto h-44 w-44 shrink-0">
        {total === 0 ? (
          <div className="flex h-full w-full items-center justify-center rounded-full border-8 border-gray-100 text-xs text-gray-400 dark:border-obsidian-800 dark:text-gray-500">
            0 tasks
          </div>
        ) : (
          <ResponsiveContainer width="100%" height="100%">
            <PieChart>
              <Pie
                data={nonZero}
                dataKey="count"
                nameKey="label"
                cx="50%"
                cy="50%"
                innerRadius={50}
                outerRadius={72}
                paddingAngle={3}
                stroke={isDark ? '#151923' : '#FFFFFF'}
                strokeWidth={2}
                animationDuration={750}
              >
                {nonZero.map((entry) => (
                  <Cell key={entry.key} fill={entry.color} />
                ))}
              </Pie>
              <Tooltip content={<CustomTooltip />} />
            </PieChart>
          </ResponsiveContainer>
        )}
        {total > 0 && (
          <div className="pointer-events-none absolute inset-0 flex flex-col items-center justify-center">
            <span className="text-xl font-semibold tracking-tight text-gray-900 dark:text-gray-100">
              {total}
            </span>
            <span className="text-[10px] font-medium uppercase tracking-wider text-gray-400 dark:text-gray-500">
              Tasks
            </span>
          </div>
        )}
      </div>

      <div className="grid flex-1 grid-cols-2 gap-2.5">
        {items.map((item) => {
          const pct = total > 0 ? Math.round((item.count / total) * 100) : 0;
          return (
            <div
              key={item.key}
              className="flex items-center justify-between rounded-xl border border-gray-100 bg-gray-50/70 px-3 py-2.5 transition-colors dark:border-obsidian-700 dark:bg-obsidian-900/60"
            >
              <div className="flex items-center gap-2">
                <span
                  className="h-2.5 w-2.5 rounded-full"
                  style={{ backgroundColor: item.color }}
                />
                <span className="text-xs font-medium text-gray-700 dark:text-gray-300">
                  {item.label}
                </span>
              </div>
              <div className="flex items-baseline gap-1.5">
                <span className="text-xs font-semibold text-gray-900 dark:text-gray-100">
                  {item.count}
                </span>
                <span className="text-[10px] text-gray-400 dark:text-gray-500">{pct}%</span>
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}

export function CompletionTrendChart({ data = [] }) {
  const { isDark } = useTheme();

  let runningCompleted = 0;
  const trendData = data.map((d) => {
    runningCompleted += d.completed || 0;
    return {
      day: d.day,
      completed: d.completed || 0,
      cumulative: runningCompleted,
    };
  });

  const hasAny = trendData.some((d) => d.cumulative > 0);
  if (!hasAny) {
    return (
      <div className="flex h-48 items-center justify-center rounded-xl border border-dashed border-gray-200 text-xs text-gray-400 dark:border-obsidian-700 dark:text-gray-500">
        Complete tasks to see cumulative progress over time.
      </div>
    );
  }

  return (
    <div className="h-48 w-full">
      <ResponsiveContainer width="100%" height="100%">
        <AreaChart data={trendData} margin={{ top: 8, right: 10, left: -24, bottom: 0 }}>
          <defs>
            <linearGradient id="trendGrad" x1="0" y1="0" x2="0" y2="1">
              <stop offset="5%" stopColor={isDark ? '#818CF8' : '#4F46E5'} stopOpacity={0.28} />
              <stop offset="95%" stopColor={isDark ? '#818CF8' : '#4F46E5'} stopOpacity={0} />
            </linearGradient>
          </defs>
          <CartesianGrid
            strokeDasharray="3 3"
            vertical={false}
            stroke={isDark ? '#232938' : '#ECEEF2'}
          />
          <XAxis
            dataKey="day"
            axisLine={false}
            tickLine={false}
            tick={{ fill: isDark ? '#9CA3AF' : '#667085', fontSize: 11 }}
          />
          <YAxis
            allowDecimals={false}
            axisLine={false}
            tickLine={false}
            tick={{ fill: isDark ? '#9CA3AF' : '#667085', fontSize: 11 }}
          />
          <Tooltip content={<CustomTooltip />} />
          <Area
            type="monotone"
            dataKey="cumulative"
            name="Cumulative Completed"
            stroke={isDark ? '#818CF8' : '#4F46E5'}
            strokeWidth={2}
            fill="url(#trendGrad)"
            animationDuration={850}
          />
        </AreaChart>
      </ResponsiveContainer>
    </div>
  );
}

export function ProjectStatusDistribution({ projects = [] }) {
  const { isDark } = useTheme();
  const counts = [
    { label: 'Active', count: projects.filter((p) => p.status === 'Active').length, color: isDark ? '#818CF8' : '#4F46E5' },
    { label: 'Planning', count: projects.filter((p) => p.status === 'Planning').length, color: '#0EA5E9' },
    { label: 'On Hold', count: projects.filter((p) => p.status === 'On Hold').length, color: '#D97706' },
    { label: 'Completed', count: projects.filter((p) => p.status === 'Completed').length, color: '#059669' },
  ];

  const total = projects.length;

  if (total === 0) {
    return (
      <div className="flex h-48 items-center justify-center rounded-xl border border-dashed border-gray-200 text-xs text-gray-400 dark:border-obsidian-700 dark:text-gray-500">
        No projects created yet.
      </div>
    );
  }

  return (
    <div className="space-y-3.5 pt-1">
      {counts.map((item) => {
        const pct = total > 0 ? Math.round((item.count / total) * 100) : 0;
        return (
          <div key={item.label} className="space-y-1.5">
            <div className="flex items-center justify-between text-xs">
              <div className="flex items-center gap-2">
                <span className="h-2 w-2 rounded-full" style={{ backgroundColor: item.color }} />
                <span className="font-medium text-gray-700 dark:text-gray-300">{item.label}</span>
              </div>
              <span className="font-mono text-xs text-gray-500 dark:text-gray-400">
                {item.count} ({pct}%)
              </span>
            </div>
            <div className="h-2 w-full overflow-hidden rounded-full bg-gray-100 dark:bg-obsidian-800">
              <div
                style={{ width: `${pct}%`, backgroundColor: item.color }}
                className="h-full rounded-full transition-all duration-700 ease-out"
              />
            </div>
          </div>
        );
      })}
    </div>
  );
}
