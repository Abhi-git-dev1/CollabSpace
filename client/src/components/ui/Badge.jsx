import { PRIORITY_CONFIG, ROLE_BADGE_STYLES } from '../../utils/formatters';

export function PriorityBadge({ priority }) {
  const cfg = PRIORITY_CONFIG[priority] || PRIORITY_CONFIG.Medium;
  return (
    <span
      className={`inline-flex items-center gap-1.5 rounded-md border px-2 py-0.5 text-[11px] font-medium ${cfg.badge}`}
    >
      <span className={`h-1.5 w-1.5 rounded-full ${cfg.dot}`} />
      {cfg.label}
    </span>
  );
}

export function RoleBadge({ role }) {
  const style = ROLE_BADGE_STYLES[role] || ROLE_BADGE_STYLES.Member;
  return (
    <span className={`inline-flex items-center rounded-md border px-2 py-0.5 text-[11px] font-medium ${style}`}>
      {role}
    </span>
  );
}

export function StatusPill({ status, label }) {
  const styles = {
    todo: 'bg-gray-100 text-gray-700 border-gray-200',
    in_progress: 'bg-indigo-50 text-indigo-700 border-indigo-200/80',
    review: 'bg-amber-50 text-amber-700 border-amber-200/80',
    completed: 'bg-emerald-50 text-emerald-700 border-emerald-200/80',
  };
  const cls = styles[status] || 'bg-slate-100 text-slate-700 border-slate-200';
  return (
    <span className={`inline-flex items-center rounded-md border px-2 py-0.5 text-[11px] font-medium ${cls}`}>
      {label || status}
    </span>
  );
}
