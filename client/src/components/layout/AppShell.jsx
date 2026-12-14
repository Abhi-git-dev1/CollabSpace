import { useState, useEffect, useRef } from 'react';
import { NavLink, Outlet, useNavigate } from 'react-router-dom';
import { useAuth } from '../../context/AuthContext';
import { useWorkspace } from '../../context/WorkspaceContext';
import Avatar from '../ui/Avatar';
import { RoleBadge } from '../ui/Badge';
import api from '../../api/client';
import { formatRelativeTime } from '../../utils/formatters';
import {
  LayoutDashboard,
  CheckCircle2,
  FolderKanban,
  Layers,
  Users,
  Settings,
  Bell,
  Search,
  LogOut,
  ChevronDown,
  Menu,
  X,
  CheckCheck,
} from 'lucide-react';

const NAV_ITEMS = [
  { to: '/', label: 'Dashboard', icon: LayoutDashboard, end: true },
  { to: '/my-tasks', label: 'My Tasks', icon: CheckCircle2 },
  { to: '/workspaces', label: 'Workspaces', icon: Layers },
  { to: '/board', label: 'Kanban Board', icon: FolderKanban },
  { to: '/team', label: 'Team Members', icon: Users },
  { to: '/settings', label: 'Settings', icon: Settings },
];

export default function AppShell() {
  const { user, logout } = useAuth();
  const {
    workspaces,
    activeWorkspace,
    selectWorkspace,
    notifications,
    unreadCount,
    markNotificationRead,
    markAllNotificationsRead,
  } = useWorkspace();

  const navigate = useNavigate();
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const [wsDropdownOpen, setWsDropdownOpen] = useState(false);
  const [notifOpen, setNotifOpen] = useState(false);
  const [searchOpen, setSearchOpen] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');
  const [searchResults, setSearchResults] = useState([]);
  const searchInputRef = useRef(null);

  useEffect(() => {
    const onKeyDown = (e) => {
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'k') {
        e.preventDefault();
        setSearchOpen(true);
      }
      if (e.key === 'Escape') {
        setSearchOpen(false);
        setNotifOpen(false);
        setWsDropdownOpen(false);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, []);

  useEffect(() => {
    if (searchOpen) {
      setTimeout(() => searchInputRef.current?.focus(), 50);
    }
  }, [searchOpen]);

  useEffect(() => {
    if (!searchOpen || !searchQuery.trim()) {
      setSearchResults([]);
      return;
    }
    const timer = setTimeout(async () => {
      try {
        const { data } = await api.get('/tasks', {
          params: { search: searchQuery.trim() },
        });
        setSearchResults((data.tasks || []).slice(0, 8));
      } catch {
        setSearchResults([]);
      }
    }, 200);
    return () => clearTimeout(timer);
  }, [searchQuery, searchOpen]);

  const handleNotificationClick = async (n) => {
    if (!n.read) await markNotificationRead(n._id);
    setNotifOpen(false);
    if (n.link) navigate(n.link);
  };

  const SidebarContent = () => (
    <div className="flex h-full flex-col justify-between bg-white">
      <div>
        {/* Brand Header */}
        <div className="flex h-14 items-center justify-between border-b border-gray-100 px-4">
          <button
            type="button"
            onClick={() => navigate('/')}
            className="flex items-center gap-2.5 text-left"
          >
            <span className="flex h-7 w-7 items-center justify-center rounded-lg bg-accent-600 text-xs font-bold text-white shadow-sm">
              C
            </span>
            <span className="text-sm font-semibold tracking-tight text-gray-900">
              CollabSpace
            </span>
          </button>
          <button
            type="button"
            onClick={() => setSidebarOpen(false)}
            className="rounded-lg p-1 text-gray-400 hover:bg-gray-100 lg:hidden"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        {/* Workspace Switcher */}
        <div className="relative px-3 pt-4 pb-2">
          <button
            type="button"
            onClick={() => setWsDropdownOpen((o) => !o)}
            className="flex w-full items-center justify-between rounded-xl border border-gray-200/80 bg-gray-50/70 px-3 py-2 text-left transition-colors hover:bg-gray-100/80"
          >
            <div className="min-w-0">
              <div className="text-[10px] font-medium uppercase tracking-wider text-gray-400">
                Workspace
              </div>
              <div className="truncate text-xs font-semibold text-gray-900">
                {activeWorkspace?.name || 'No Workspace'}
              </div>
            </div>
            <ChevronDown className="h-3.5 w-3.5 shrink-0 text-gray-400" />
          </button>

          {wsDropdownOpen && (
            <div
              onMouseLeave={() => setWsDropdownOpen(false)}
              className="absolute left-3 right-3 top-[68px] z-30 rounded-xl border border-gray-200 bg-white p-1.5 shadow-elevated"
            >
              <div className="px-2 py-1 text-[10px] font-semibold uppercase tracking-wider text-gray-400">
                Switch workspace
              </div>
              {workspaces.map((ws) => (
                <button
                  key={ws._id}
                  type="button"
                  onClick={() => {
                    selectWorkspace(ws._id);
                    setWsDropdownOpen(false);
                  }}
                  className={`flex w-full items-center justify-between rounded-lg px-2.5 py-2 text-left text-xs transition-colors ${
                    ws._id === activeWorkspace?._id
                      ? 'bg-accent-50 font-medium text-accent-700'
                      : 'text-gray-700 hover:bg-gray-50'
                  }`}
                >
                  <span className="truncate">{ws.name}</span>
                  <RoleBadge role={ws.myRole} />
                </button>
              ))}
              <div className="mt-1 border-t border-gray-100 pt-1">
                <button
                  type="button"
                  onClick={() => {
                    setWsDropdownOpen(false);
                    navigate('/workspaces');
                  }}
                  className="w-full rounded-lg px-2.5 py-1.5 text-left text-xs font-medium text-accent-600 hover:bg-accent-50"
                >
                  Manage all workspaces →
                </button>
              </div>
            </div>
          )}
        </div>

        {/* Navigation Links */}
        <nav className="mt-2 space-y-0.5 px-3">
          {NAV_ITEMS.map((item) => {
            const Icon = item.icon;
            return (
              <NavLink
                key={item.to}
                to={item.to}
                end={item.end}
                onClick={() => setSidebarOpen(false)}
                className={({ isActive }) =>
                  `flex items-center gap-2.5 rounded-lg px-3 py-2 text-[13px] font-medium transition-all duration-150 ${
                    isActive
                      ? 'bg-accent-50 text-accent-700'
                      : 'text-gray-600 hover:bg-gray-100/80 hover:text-gray-900'
                  }`
                }
              >
                <Icon className="h-4 w-4 shrink-0" />
                {item.label}
              </NavLink>
            );
          })}
        </nav>
      </div>

      {/* Bottom User Card */}
      <div className="border-t border-gray-100 p-3">
        <div className="flex items-center justify-between rounded-xl px-2 py-2">
          <button
            type="button"
            onClick={() => {
              setSidebarOpen(false);
              navigate('/settings');
            }}
            className="flex min-w-0 items-center gap-2.5 text-left"
          >
            <Avatar user={user} size="sm" />
            <div className="min-w-0">
              <div className="truncate text-xs font-semibold text-gray-900">{user?.name}</div>
              <div className="truncate text-[11px] text-gray-500">{user?.title || user?.email}</div>
            </div>
          </button>
          <button
            type="button"
            onClick={logout}
            title="Log out"
            className="rounded-lg p-1.5 text-gray-400 transition-colors hover:bg-gray-100 hover:text-gray-700"
          >
            <LogOut className="h-4 w-4" />
          </button>
        </div>
      </div>
    </div>
  );

  return (
    <div className="flex min-h-screen bg-canvas text-charcoal">
      {/* Desktop Sidebar */}
      <aside className="hidden w-60 shrink-0 border-r border-gray-200/80 bg-white lg:block">
        <div className="sticky top-0 h-screen">
          <SidebarContent />
        </div>
      </aside>

      {/* Mobile Sidebar Drawer */}
      {sidebarOpen && (
        <div className="fixed inset-0 z-50 flex lg:hidden">
          <div
            className="fixed inset-0 bg-gray-900/30 backdrop-blur-[1px]"
            onClick={() => setSidebarOpen(false)}
          />
          <div className="relative z-10 w-64 border-r border-gray-200 bg-white shadow-elevated">
            <SidebarContent />
          </div>
        </div>
      )}

      {/* Main Content Area */}
      <div className="flex min-w-0 flex-1 flex-col">
        {/* Top Bar */}
        <header className="sticky top-0 z-30 flex h-14 items-center justify-between border-b border-gray-200/80 bg-white/85 px-4 backdrop-blur-md sm:px-6">
          <div className="flex items-center gap-3">
            <button
              type="button"
              onClick={() => setSidebarOpen(true)}
              className="rounded-lg p-1.5 text-gray-500 hover:bg-gray-100 lg:hidden"
            >
              <Menu className="h-5 w-5" />
            </button>

            <button
              type="button"
              onClick={() => setSearchOpen(true)}
              className="flex items-center gap-2 rounded-lg border border-gray-200 bg-gray-50/70 px-3 py-1.5 text-xs text-gray-500 transition-colors hover:border-gray-300 hover:bg-white sm:w-64"
            >
              <Search className="h-3.5 w-3.5 text-gray-400" />
              <span className="flex-1 text-left">Search tasks...</span>
              <kbd className="hidden rounded border border-gray-200 bg-white px-1.5 py-0.5 font-mono text-[10px] text-gray-400 sm:inline">
                Ctrl K
              </kbd>
            </button>
          </div>

          <div className="flex items-center gap-2">
            {activeWorkspace && (
              <button
                type="button"
                onClick={() => navigate(`/workspaces/${activeWorkspace._id}`)}
                className="hidden items-center gap-1.5 rounded-lg border border-gray-200 bg-white px-2.5 py-1 text-xs font-medium text-gray-600 transition-colors hover:bg-gray-50 sm:inline-flex"
              >
                <span className="h-1.5 w-1.5 rounded-full bg-accent-600" />
                {activeWorkspace.name}
              </button>
            )}

            {/* Notifications Bell */}
            <div className="relative">
              <button
                type="button"
                onClick={() => setNotifOpen((o) => !o)}
                className="relative rounded-lg p-2 text-gray-500 transition-colors hover:bg-gray-100 hover:text-gray-900"
                title="Notifications"
              >
                <Bell className="h-4 w-4" />
                {unreadCount > 0 && (
                  <span className="absolute right-1.5 top-1.5 flex h-2 w-2">
                    <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-accent-400 opacity-75" />
                    <span className="relative inline-flex h-2 w-2 rounded-full bg-accent-600" />
                  </span>
                )}
              </button>

              {notifOpen && (
                <div className="absolute right-0 top-11 z-40 w-80 overflow-hidden rounded-2xl border border-gray-200 bg-white shadow-elevated sm:w-96">
                  <div className="flex items-center justify-between border-b border-gray-100 px-4 py-3">
                    <span className="text-xs font-semibold text-gray-900">
                      Notifications {unreadCount > 0 && `(${unreadCount})`}
                    </span>
                    {unreadCount > 0 && (
                      <button
                        type="button"
                        onClick={markAllNotificationsRead}
                        className="inline-flex items-center gap-1 text-[11px] font-medium text-accent-600 hover:text-accent-700"
                      >
                        <CheckCheck className="h-3.5 w-3.5" />
                        Mark all read
                      </button>
                    )}
                  </div>
                  <div className="max-h-80 divide-y divide-gray-100 overflow-y-auto">
                    {notifications.length === 0 ? (
                      <div className="py-8 text-center text-xs text-gray-400">
                        You are all caught up.
                      </div>
                    ) : (
                      notifications.map((n) => (
                        <button
                          key={n._id}
                          type="button"
                          onClick={() => handleNotificationClick(n)}
                          className={`flex w-full items-start gap-3 px-4 py-3 text-left transition-colors hover:bg-gray-50 ${
                            !n.read ? 'bg-accent-50/30' : ''
                          }`}
                        >
                          <span
                            className={`mt-1.5 h-2 w-2 shrink-0 rounded-full ${
                              !n.read ? 'bg-accent-600' : 'bg-transparent'
                            }`}
                          />
                          <div className="min-w-0 flex-1">
                            <div className="flex items-center justify-between gap-2">
                              <span className="truncate text-xs font-semibold text-gray-900">
                                {n.title}
                              </span>
                              <span className="shrink-0 text-[10px] text-gray-400">
                                {formatRelativeTime(n.createdAt)}
                              </span>
                            </div>
                            <p className="mt-0.5 line-clamp-2 text-xs text-gray-600">{n.message}</p>
                          </div>
                        </button>
                      ))
                    )}
                  </div>
                </div>
              )}
            </div>
          </div>
        </header>

        {/* Page Outlet */}
        <main className="mx-auto w-full max-w-7xl flex-1 px-4 py-6 sm:px-6 lg:px-8">
          <Outlet />
        </main>
      </div>

      {/* Command Search Modal */}
      {searchOpen && (
        <div className="fixed inset-0 z-50 flex items-start justify-center pt-20 px-4">
          <div
            className="fixed inset-0 bg-gray-900/30 backdrop-blur-[2px]"
            onClick={() => setSearchOpen(false)}
          />
          <div className="relative z-10 w-full max-w-lg animate-fade-in overflow-hidden rounded-2xl border border-gray-200 bg-white shadow-elevated">
            <div className="flex items-center gap-2.5 border-b border-gray-100 px-4 py-3">
              <Search className="h-4 w-4 text-gray-400" />
              <input
                ref={searchInputRef}
                type="text"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Search tasks by title or code (e.g., NEX-3)..."
                className="w-full text-sm text-gray-900 placeholder:text-gray-400 focus:outline-none"
              />
              <button
                type="button"
                onClick={() => setSearchOpen(false)}
                className="text-xs text-gray-400 hover:text-gray-700"
              >
                ESC
              </button>
            </div>
            <div className="max-h-72 overflow-y-auto p-2">
              {!searchQuery.trim() ? (
                <p className="py-6 text-center text-xs text-gray-400">
                  Type to search across all accessible workspaces and tasks.
                </p>
              ) : searchResults.length === 0 ? (
                <p className="py-6 text-center text-xs text-gray-400">No matching tasks found.</p>
              ) : (
                searchResults.map((t) => (
                  <button
                    key={t._id}
                    type="button"
                    onClick={() => {
                      setSearchOpen(false);
                      setSearchQuery('');
                      navigate(`/projects/${t.project?._id || t.project}?task=${t._id}`);
                    }}
                    className="flex w-full items-center justify-between rounded-xl px-3 py-2.5 text-left transition-colors hover:bg-gray-50"
                  >
                    <div className="min-w-0">
                      <div className="flex items-center gap-2">
                        <span className="font-mono text-[11px] font-medium text-gray-400">
                          {t.taskCode}
                        </span>
                        <span className="truncate text-sm font-medium text-gray-900">
                          {t.title}
                        </span>
                      </div>
                      <div className="mt-0.5 text-[11px] text-gray-500">
                        {t.project?.name} • {t.statusLabel || t.status}
                      </div>
                    </div>
                  </button>
                ))
              )}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
