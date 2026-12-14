import { getInitials } from '../../utils/formatters';

export default function Avatar({ user, size = 'sm', online = false, className = '' }) {
  const sizes = {
    xs: 'h-5 w-5 text-[10px]',
    sm: 'h-7 w-7 text-xs',
    md: 'h-9 w-9 text-xs',
    lg: 'h-12 w-12 text-sm',
  };

  const dotSizes = {
    xs: 'h-1.5 w-1.5',
    sm: 'h-2 w-2',
    md: 'h-2.5 w-2.5',
    lg: 'h-3 w-3',
  };

  const bg = user?.avatarColor || '#4F46E5';
  const name = user?.name || 'User';

  return (
    <span className={`relative inline-flex shrink-0 ${className}`}>
      <span
        title={name}
        style={{ backgroundColor: bg }}
        className={`inline-flex items-center justify-center rounded-full font-semibold text-white ring-2 ring-white dark:ring-obsidian-850 ${sizes[size]}`}
      >
        {getInitials(name)}
      </span>
      {online && (
        <span
          title="Active"
          className={`absolute bottom-0 right-0 rounded-full bg-emerald-500 ring-2 ring-white dark:ring-obsidian-850 ${dotSizes[size]}`}
        />
      )}
    </span>
  );
}

export function AvatarGroup({ users = [], max = 3, size = 'xs' }) {
  const visible = users.slice(0, max);
  const extra = users.length - visible.length;

  return (
    <div className="flex items-center -space-x-1.5">
      {visible.map((u) => (
        <Avatar key={u._id || u.email} user={u} size={size} />
      ))}
      {extra > 0 && (
        <span className="inline-flex h-5 w-5 items-center justify-center rounded-full bg-gray-100 text-[10px] font-medium text-gray-600 ring-2 ring-white dark:bg-obsidian-800 dark:text-gray-300 dark:ring-obsidian-850">
          +{extra}
        </span>
      )}
    </div>
  );
}
