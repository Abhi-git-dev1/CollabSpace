export function getInitials(name = '') {
  const parts = name.trim().split(/\s+/).filter(Boolean);
  if (parts.length === 0) return '?';
  if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
  return (parts[0][0] + parts[parts.length - 1][0]).toUpperCase();
}

export function formatShortDate(dateInput) {
  if (!dateInput) return 'No date';
  const date = new Date(dateInput);
  return date.toLocaleDateString('en-US', { month: 'short', day: 'numeric' });
}

export function formatFullDate(dateInput) {
  if (!dateInput) return '—';
  return new Date(dateInput).toLocaleDateString('en-US', {
    month: 'short',
    day: 'numeric',
    year: 'numeric',
  });
}

export function formatRelativeTime(dateInput) {
  if (!dateInput) return '';
  const diffMs = Date.now() - new Date(dateInput).getTime();
  const mins = Math.floor(diffMs / 60000);
  if (mins < 1) return 'just now';
  if (mins < 60) return `${mins}m ago`;
  const hours = Math.floor(mins / 60);
  if (hours < 24) return `${hours}h ago`;
  const days = Math.floor(hours / 24);
  if (days < 7) return `${days}d ago`;
  return formatShortDate(dateInput);
}

export function getDeadlineMeta(deadline, status) {
  if (!deadline) return { label: 'No deadline', tone: 'muted', isOverdue: false };
  if (status === 'completed') {
    return { label: formatShortDate(deadline), tone: 'muted', isOverdue: false };
  }
  const now = new Date();
  const target = new Date(deadline);
  const diffHours = (target - now) / (1000 * 60 * 60);

  if (diffHours < 0) {
    const daysLate = Math.ceil(Math.abs(diffHours) / 24);
    return {
      label: daysLate <= 1 ? 'Overdue' : `${daysLate}d overdue`,
      tone: 'danger',
      isOverdue: true,
    };
  }
  if (diffHours <= 48) {
    return {
      label: diffHours < 24 ? 'Due today' : 'Due tomorrow',
      tone: 'warning',
      isOverdue: false,
    };
  }
  return { label: formatShortDate(deadline), tone: 'neutral', isOverdue: false };
}

export const PRIORITY_CONFIG = {
  Urgent: {
    label: 'Urgent',
    badge:
      'bg-red-50 text-red-700 border-red-200/80 dark:bg-red-500/15 dark:text-red-300 dark:border-red-500/30',
    dot: 'bg-red-500 dark:bg-red-400',
  },
  High: {
    label: 'High',
    badge:
      'bg-amber-50 text-amber-700 border-amber-200/80 dark:bg-amber-500/15 dark:text-amber-300 dark:border-amber-500/30',
    dot: 'bg-amber-500 dark:bg-amber-400',
  },
  Medium: {
    label: 'Medium',
    badge:
      'bg-indigo-50 text-indigo-700 border-indigo-200/80 dark:bg-indigo-500/15 dark:text-indigo-300 dark:border-indigo-500/30',
    dot: 'bg-indigo-500 dark:bg-indigo-400',
  },
  Low: {
    label: 'Low',
    badge:
      'bg-gray-100 text-gray-600 border-gray-200 dark:bg-obsidian-800 dark:text-gray-300 dark:border-obsidian-700',
    dot: 'bg-gray-400 dark:bg-gray-500',
  },
};

export const ROLE_BADGE_STYLES = {
  Admin:
    'bg-indigo-50 text-indigo-700 border-indigo-200/70 dark:bg-indigo-500/15 dark:text-indigo-300 dark:border-indigo-500/30',
  Manager:
    'bg-slate-100 text-slate-700 border-slate-200 dark:bg-slate-700/40 dark:text-slate-200 dark:border-slate-600/50',
  Member:
    'bg-gray-50 text-gray-600 border-gray-200 dark:bg-obsidian-800 dark:text-gray-300 dark:border-obsidian-700',
};
