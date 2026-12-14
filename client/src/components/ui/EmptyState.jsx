export default function EmptyState({ title, description, action, icon: Icon }) {
  return (
    <div className="card relative overflow-hidden flex flex-col items-center justify-center px-6 py-14 text-center">
      {/* Subtle geometric SVG grid illustration */}
      <svg
        className="pointer-events-none absolute inset-0 h-full w-full opacity-[0.35] dark:opacity-[0.15]"
        xmlns="http://www.w3.org/2000/svg"
      >
        <defs>
          <pattern id="empty-grid" width="28" height="28" patternUnits="userSpaceOnUse">
            <path
              d="M 28 0 L 0 0 0 28"
              fill="none"
              stroke="currentColor"
              strokeWidth="0.6"
              className="text-gray-200 dark:text-obsidian-700"
            />
          </pattern>
        </defs>
        <rect width="100%" height="100%" fill="url(#empty-grid)" />
      </svg>

      <div className="relative z-10 flex flex-col items-center">
        <div className="flex h-12 w-12 items-center justify-center rounded-2xl border border-gray-200/80 bg-white shadow-card dark:border-obsidian-700 dark:bg-obsidian-800">
          {Icon ? (
            <Icon className="h-5 w-5 text-accent-600 dark:text-accent-400" />
          ) : (
            <svg viewBox="0 0 24 24" className="h-5 w-5 text-accent-600 dark:text-accent-400" fill="none" stroke="currentColor" strokeWidth="1.8">
              <rect x="3" y="4" width="18" height="16" rx="3" />
              <path d="M8 9h8M8 13h5" strokeLinecap="round" />
            </svg>
          )}
        </div>
        <h3 className="mt-4 text-sm font-semibold text-gray-900 dark:text-gray-100">{title}</h3>
        {description && (
          <p className="mt-1 max-w-sm text-xs leading-relaxed text-gray-500 dark:text-gray-400">
            {description}
          </p>
        )}
        {action && <div className="mt-5">{action}</div>}
      </div>
    </div>
  );
}
