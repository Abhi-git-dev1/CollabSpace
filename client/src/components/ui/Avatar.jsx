import { getInitials } from '../../utils/formatters';

export default function Avatar({ user, size = 'sm', className = '' }) {
  const sizes = {
    xs: 'h-5 w-5 text-[10px]',
    sm: 'h-7 w-7 text-xs',
    md: 'h-9 w-9 text-xs',
    lg: 'h-12 w-12 text-sm',
  };

  const bg = user?.avatarColor || '#4F46E5';
  const name = user?.name || 'User';

  return (
    <span
      title={name}
      style={{ backgroundColor: bg }}
      className={`inline-flex shrink-0 items-center justify-center rounded-full font-semibold text-white ring-2 ring-white ${sizes[size]} ${className}`}
    >
      {getInitials(name)}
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
        <span className="inline-flex h-5 w-5 items-center justify-center rounded-full bg-gray-100 text-[10px] font-medium text-gray-600 ring-2 ring-white">
          +{extra}
        </span>
      )}
    </div>
  );
}
