/**
 * Minimalist SVG Analytics Charts for CollabSpace Dashboard
 */

export function CompletionRing({ percentage = 0, size = 84, strokeWidth = 8 }) {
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
          stroke="#F3F4F6"
          strokeWidth={strokeWidth}
        />
        <circle
          cx={size / 2}
          cy={size / 2}
          r={radius}
          fill="transparent"
          stroke="#4F46E5"
          strokeWidth={strokeWidth}
          strokeDasharray={circumference}
          strokeDashoffset={offset}
          strokeLinecap="round"
          className="transition-all duration-700 ease-out"
        />
      </svg>
      <div className="absolute inset-0 flex flex-col items-center justify-center">
        <span className="text-base font-semibold tracking-tight text-gray-900">{percentage}%</span>
      </div>
    </div>
  );
}

export function WeeklyVelocityChart({ data = [] }) {
  const maxVal = Math.max(
    3,
    ...data.map((d) => Math.max(d.created || 0, d.completed || 0))
  );

  return (
    <div className="flex h-44 flex-col justify-between">
      <div className="flex flex-1 items-end gap-3 pt-4">
        {data.map((item) => {
          const createdPct = Math.round(((item.created || 0) / maxVal) * 100);
          const completedPct = Math.round(((item.completed || 0) / maxVal) * 100);
          return (
            <div key={item.day} className="group flex flex-1 flex-col items-center gap-2">
              <div className="relative flex h-28 w-full items-end justify-center gap-1">
                <div
                  title={`Created: ${item.created}`}
                  style={{ height: `${Math.max(createdPct, item.created > 0 ? 12 : 4)}%` }}
                  className="w-2.5 rounded-t-sm bg-gray-200 transition-all duration-500 group-hover:bg-gray-300"
                />
                <div
                  title={`Completed: ${item.completed}`}
                  style={{ height: `${Math.max(completedPct, item.completed > 0 ? 12 : 4)}%` }}
                  className="w-2.5 rounded-t-sm bg-accent-600 transition-all duration-500 group-hover:bg-accent-700"
                />
              </div>
              <span className="text-[11px] font-medium text-gray-500">{item.day}</span>
            </div>
          );
        })}
      </div>
      <div className="mt-3 flex items-center justify-end gap-4 border-t border-gray-100 pt-2.5 text-[11px] text-gray-500">
        <span className="inline-flex items-center gap-1.5">
          <span className="h-2 w-2 rounded-sm bg-gray-200" />
          Created
        </span>
        <span className="inline-flex items-center gap-1.5">
          <span className="h-2 w-2 rounded-sm bg-accent-600" />
          Completed
        </span>
      </div>
    </div>
  );
}

export function StatusBreakdownBar({ items = [], total = 0 }) {
  return (
    <div className="space-y-4">
      <div className="flex h-2.5 w-full overflow-hidden rounded-full bg-gray-100">
        {items.map((item) => {
          const pct = total > 0 ? (item.count / total) * 100 : 0;
          if (pct <= 0) return null;
          return (
            <div
              key={item.key}
              style={{ width: `${pct}%`, backgroundColor: item.color }}
              title={`${item.label}: ${item.count}`}
              className="h-full transition-all duration-500 first:rounded-l-full last:rounded-r-full"
            />
          );
        })}
      </div>
      <div className="grid grid-cols-2 gap-3">
        {items.map((item) => {
          const pct = total > 0 ? Math.round((item.count / total) * 100) : 0;
          return (
            <div
              key={item.key}
              className="flex items-center justify-between rounded-lg border border-gray-100 bg-gray-50/60 px-3 py-2"
            >
              <div className="flex items-center gap-2">
                <span
                  className="h-2 w-2 rounded-full"
                  style={{ backgroundColor: item.color }}
                />
                <span className="text-xs font-medium text-gray-700">{item.label}</span>
              </div>
              <div className="flex items-baseline gap-1.5">
                <span className="text-xs font-semibold text-gray-900">{item.count}</span>
                <span className="text-[10px] text-gray-400">{pct}%</span>
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}
