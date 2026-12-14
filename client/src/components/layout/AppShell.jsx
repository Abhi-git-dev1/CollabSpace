import { useState, useEffect, useRef } from 'react';
import { NavLink, Outlet, useNavigate, useLocation } from 'react-router-dom';
import { AnimatePresence, motion } from 'framer-motion';
import { useAuth } from '../../context/AuthContext';
import { useWorkspace } from '../../context/WorkspaceContext';
import { useTheme } from '../../context/ThemeContext';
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
  Sun,
  Moon,
  PanelLeftClose,
  PanelLeftOpen,
  User as UserIcon,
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
  const { isDark, toggleTheme } = useTheme();

  const navigate = useNavigate();
  const location = useLocation();

  const [sidebarOpen, setSidebarOpen] = useState(false);
  const [collapsed, setCollapsed] = useState(() => {
    try {
      return localStorage.getItem('collabspace_sidebar_collapsed') === 'true';
    } catch {
      return false;
    }
  });
  const [wsDropdownOpen, setWsDropdownOpen] = useState(false);
  const [notifOpen, setNotifOpen] = useState(false);
  const [profileOpen, setProfileOpen] = useState(false);
  const [searchOpen, setSearchOpen] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');
  const [searchResults, setSearchResults] = useState([]);
  const searchInputRef = useRef(null);

  const toggleCollapsed = () => {
    setCollapsed((prev) => {
      const next = !prev;
      try {
        localStorage.setItem('collabspace_sidebar_collapsed', String(next));
      } catch {
        // ignore
      }
      return next;
    });
  };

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
        setProfileOpen(false);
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

  const renderSidebarBody = (isMobile = false) => {
    const isMini = collapsed && !isMobile;

    return (
      <div className="flex h-full flex-col justify-between bg-white transition-colors duration-200 dark:bg-obsidian-900">
        <div>
          {/* Brand Header */}
          <div
            className={`flex h-14 items-center border-b border-gray-100 dark:border-obsidian-700 ${
              isMini ? 'justify-center px-2' : 'justify-between px-4'
            }`}
          >
            <button
              type="button"
              onClick={() => navigate('/')}
              className="flex items-center gap-2.5 text-left"
              title="CollabSpace"
            >
              <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-lg bg-gradient-to-br from-accent-500 to-accent-700 text-xs font-bold text-white shadow-sm">
                C
              </span>
              {!isMini && (
                <span className="text-sm font-semibold tracking-tight text-gray-900 dark:text-gray-100">
                  CollabSpace
                </span>
              )}
            </button>

            {isMobile ? (
              <button
                type="button"
                onClick={() => setSidebarOpen(false)}
                className="rounded-lg p-1 text-gray-400 hover:bg-gray-100 dark:hover:bg-obsidian-800"
              >
                <X className="h-4 w-4" />
              </button>
            ) : (
              !isMini && (
                <button
                  type="button"
                  onClick={toggleCollapsed}
                  title="Collapse sidebar"
                  className="rounded-lg p-1.5 text-gray-400 transition-colors hover:bg-gray-100 hover:text-gray-700 dark:text-gray-500 dark:hover:bg-obsidian-800 dark:hover:text-gray-200"
                >
                  <PanelLeftClose className="h-4 w-4" />
                </button>
              )
            )}
          </div>

          {isMini && !isMobile && (
            <div className="flex justify-center pt-3">
              <button
                type="button"
                onClick={toggleCollapsed}
                title="Expand sidebar"
                className="rounded-lg p-1.5 text-gray-400 transition-colors hover:bg-gray-100 hover:text-gray-700 dark:text-gray-500 dark:hover:bg-obsidian-800 dark:hover:text-gray-200"
              >
                <PanelLeftOpen className="h-4 w-4" />
              </button>
            </div>
          )}

          {/* Workspace Switcher */}
          {!isMini && (
            <div className="relative px-3 pt-4 pb-2">
              <button
                type="button"
                onClick={() => setWsDropdownOpen((o) => !o)}
                className="flex w-full items-center justify-between rounded-xl border border-gray-200/80 bg-gray-50/80 px-3 py-2 text-left transition-colors hover:border-gray-300 hover:bg-gray-100/80 dark:border-obsidian-700 dark:bg-obsidian-850 dark:hover:border-gray-600 dark:hover:bg-obsidian-800"
              >
                <div className="min-w-0">
                  <div className="text-[10px] font-semibold uppercase tracking-wider text-gray-400 dark:text-gray-500">
                    Workspace
                  </div>
                  <div className="truncate text-xs font-semibold text-gray-900 dark:text-gray-100">
                    {activeWorkspace?.name || 'No Workspace'}
                  </div>
                </div>
                <ChevronDown
                  className={`h-3.5 w-3.5 shrink-0 text-gray-400 transition-transform duration-150 ${
                    wsDropdownOpen ? 'rotate-180' : ''
                  }`}
                />
              </button>

              <AnimatePresence>
                {wsDropdownOpen && (
                  <motion.div
                    initial={{ opacity: 0, y: -4, scale: 0.98 }}
                    animate={{ opacity: 1, y: 0, scale: 1 }}
                    exit={{ opacity: 0, y: -4, scale: 0.98 }}
                    transition={{ duration: 0.14 }}
                    onMouseLeave={() => setWsDropdownOpen(false)}
                    className="absolute left-3 right-3 top-[68px] z-30 rounded-xl border border-gray-200 bg-white p-1.5 shadow-elevated dark:border-obsidian-700 dark:bg-obsidian-850 dark:shadow-elevated-dark"
                  >
                    <div className="px-2 py-1 text-[10px] font-semibold uppercase tracking-wider text-gray-400 dark:text-gray-500">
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
                            ? 'bg-accent-50 font-medium text-accent-700 dark:bg-accent-500/15 dark:text-accent-400'
                            : 'text-gray-700 hover:bg-gray-50 dark:text-gray-300 dark:hover:bg-obsidian-800'
                        }`}
                      >
                        <span className="truncate">{ws.name}</span>
                        <RoleBadge role={ws.myRole} />
                      </button>
                    ))}
                    <div className="mt-1 border-t border-gray-100 pt-1 dark:border-obsidian-700">
                      <button
                        type="button"
                        onClick={() => {
                          setWsDropdownOpen(false);
                          navigate('/workspaces');
                        }}
                        className="w-full rounded-lg px-2.5 py-1.5 text-left text-xs font-medium text-accent-600 hover:bg-accent-50 dark:text-accent-400 dark:hover:bg-accent-500/15"
                      >
                        Manage all workspaces →
                      </button>
                    </div>
                  </motion.div>
                )}
              </AnimatePresence>
            </div>
          )}

          {/* Navigation Links */}
          <nav className={`mt-2 space-y-1 ${isMini ? 'px-2' : 'px-3'}`}>
            {NAV_ITEMS.map((item) => {
              const Icon = item.icon;
              return (
                <NavLink
                  key={item.to}
                  to={item.to}
                  end={item.end}
                  title={isMini ? item.label : undefined}
                  onClick={() => setSidebarOpen(false)}
                  className={({ isActive }) =>
                    `group relative flex items-center ${
                      isMini ? 'justify-center px-2 py-2.5' : 'gap-2.5 px-3 py-2'
                    } rounded-lg text-[13px] font-medium transition-all duration-150 ${
                      isActive
                        ? 'bg-accent-50 text-accent-700 dark:bg-accent-500/15 dark:text-accent-400'
                        : 'text-gray-600 hover:bg-gray-100/80 hover:text-gray-900 dark:text-gray-400 dark:hover:bg-obsidian-800 dark:hover:text-gray-100'
                    }`
                  }
                >
                  {({ isActive }) => (
                    <>
                      {isActive && !isMini && (
                        <span className="absolute left-0 top-1.5 bottom-1.5 w-0.5 rounded-r-full bg-accent-600 dark:bg-accent-400" />
                      )}
                      <Icon className="h-4 w-4 shrink-0 transition-transform duration-150 group-hover:scale-105" />
                      {!isMini && <span>{item.label}</span>}
                    </>
                  )}
                </NavLink>
              );
            })}
          </nav>
        </div>

        {/* Bottom Profile Card */}
        <div className="border-t border-gray-100 p-3 dark:border-obsidian-700">
          {isMini ? (
            <div className="flex flex-col items-center gap-2">
              <button
                type="button"
                onClick={() => navigate('/settings')}
                title={user?.name}
                className="rounded-full"
              >
                <Avatar user={user} size="sm" online />
              </button>
            </div>
          ) : (
            <div className="flex items-center justify-between rounded-xl px-2 py-1.5 transition-colors hover:bg-gray-50 dark:hover:bg-obsidian-800/70">
              <button
                type="button"
                onClick={() => {
                  setSidebarOpen(false);
                  navigate('/settings');
                }}
                className="flex min-w-0 items-center gap-2.5 text-left"
              >
                <Avatar user={user} size="sm" online />
                <div className="min-w-0">
                  <div className="truncate text-xs font-semibold text-gray-900 dark:text-gray-100">
                    {user?.name}
                  </div>
                  <div className="truncate text-[11px] text-gray-500 dark:text-gray-400">
                    {user?.title || user?.email}
                  </div>
                </div>
              </button>
              <button
                type="button"
                onClick={logout}
                title="Log out"
                className="rounded-lg p-1.5 text-gray-400 transition-colors hover:bg-gray-100 hover:text-gray-700 dark:text-gray-500 dark:hover:bg-obsidian-800 dark:hover:text-gray-200"
              >
                <LogOut className="h-4 w-4" />
              </button>
            </div>
          )}
        </div>
      </div>
    );
  };

  return (
    <div className="flex min-h-screen bg-canvas text-charcoal transition-colors duration-200 dark:bg-obsidian-950 dark:text-gray-100">
      {/* Desktop Collapsible Sidebar */}
      <motion.aside
        animate={{ width: collapsed ? 72 : 240 }}
        transition={{ duration: 0.22, ease: [0.16, 1, 0.3, 1] }}
        className="hidden shrink-0 border-r border-gray-200/90 bg-white dark:border-obsidian-700 dark:bg-obsidian-900 lg:block"
      >
        <div className="sticky top-0 h-screen overflow-visible">{renderSidebarBody(false)}</div>
      </motion.aside>

      {/* Mobile Sidebar Drawer */}
      <AnimatePresence>
        {sidebarOpen && (
          <div className="fixed inset-0 z-50 flex lg:hidden">
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              className="fixed inset-0 bg-gray-900/40 backdrop-blur-[2px] dark:bg-black/60"
              onClick={() => setSidebarOpen(false)}
            />
            <motion.div
              initial={{ x: -260 }}
              animate={{ x: 0 }}
              exit={{ x: -260 }}
              transition={{ duration: 0.2, ease: [0.16, 1, 0.3, 1] }}
              className="relative z-10 w-64 border-r border-gray-200 bg-white shadow-elevated dark:border-obsidian-700 dark:bg-obsidian-900"
            >
              {renderSidebarBody(true)}
            </motion.div>
          </div>
        )}
      </AnimatePresence>

      {/* Main Content Area */}
      <div className="flex min-w-0 flex-1 flex-col">
        {/* Top Bar */}
        <header className="sticky top-0 z-30 flex h-14 items-center justify-between border-b border-gray-200/80 bg-white/85 px-4 backdrop-blur-md transition-colors duration-200 dark:border-obsidian-700 dark:bg-obsidian-900/85 sm:px-6">
          <div className="flex items-center gap-3">
            <button
              type="button"
              onClick={() => setSidebarOpen(true)}
              className="rounded-lg p-1.5 text-gray-500 hover:bg-gray-100 dark:text-gray-400 dark:hover:bg-obsidian-800 lg:hidden"
            >
              <Menu className="h-5 w-5" />
            </button>

            <button
              type="button"
              onClick={() => setSearchOpen(true)}
              className="flex items-center gap-2 rounded-lg border border-gray-200 bg-gray-50/70 px-3 py-1.5 text-xs text-gray-500 transition-colors hover:border-gray-300 hover:bg-white dark:border-obsidian-700 dark:bg-obsidian-850 dark:text-gray-400 dark:hover:border-gray-600 dark:hover:bg-obsidian-800 sm:w-64"
            >
              <Search className="h-3.5 w-3.5 text-gray-400" />
              <span className="flex-1 text-left">Search tasks...</span>
              <kbd className="hidden rounded border border-gray-200 bg-white px-1.5 py-0.5 font-mono text-[10px] text-gray-400 dark:border-obsidian-700 dark:bg-obsidian-900 dark:text-gray-500 sm:inline">
                Ctrl K
              </kbd>
            </button>
          </div>

          <div className="flex items-center gap-2">
            {activeWorkspace && (
              <button
                type="button"
                onClick={() => navigate(`/workspaces/${activeWorkspace._id}`)}
                className="hidden items-center gap-1.5 rounded-lg border border-gray-200 bg-white px-2.5 py-1 text-xs font-medium text-gray-600 transition-colors hover:bg-gray-50 dark:border-obsidian-700 dark:bg-obsidian-850 dark:text-gray-300 dark:hover:bg-obsidian-800 sm:inline-flex"
              >
                <span className="h-1.5 w-1.5 rounded-full bg-accent-600 dark:bg-accent-400" />
                {activeWorkspace.name}
              </button>
            )}

            {/* Theme Toggle */}
            <button
              type="button"
              onClick={toggleTheme}
              aria-label={isDark ? 'Switch to Light Mode' : 'Switch to Dark Mode'}
              title={isDark ? 'Switch to Light Mode' : 'Switch to Dark Mode'}
              className="relative flex h-8 w-8 items-center justify-center rounded-lg border border-gray-200/80 bg-white text-gray-600 transition-all duration-150 hover:bg-gray-100 hover:text-gray-900 active:scale-95 dark:border-obsidian-700 dark:bg-obsidian-850 dark:text-gray-300 dark:hover:bg-obsidian-800 dark:hover:text-white"
            >
              <AnimatePresence mode="wait" initial={false}>
                {isDark ? (
                  <motion.span
                    key="sun"
                    initial={{ opacity: 0, rotate: -45, scale: 0.8 }}
                    animate={{ opacity: 1, rotate: 0, scale: 1 }}
                    exit={{ opacity: 0, rotate: 45, scale: 0.8 }}
                    transition={{ duration: 0.16 }}
                  >
                    <Sun className="h-4 w-4 text-amber-400" />
                  </motion.span>
                ) : (
                  <motion.span
                    key="moon"
                    initial={{ opacity: 0, rotate: 45, scale: 0.8 }}
                    animate={{ opacity: 1, rotate: 0, scale: 1 }}
                    exit={{ opacity: 0, rotate: -45, scale: 0.8 }}
                    transition={{ duration: 0.16 }}
                  >
                    <Moon className="h-4 w-4" />
                  </motion.span>
                )}
              </AnimatePresence>
            </button>

            {/* Notifications Bell */}
            <div className="relative">
              <button
                type="button"
                onClick={() => {
                  setNotifOpen((o) => !o);
                  setProfileOpen(false);
                }}
                className="relative flex h-8 w-8 items-center justify-center rounded-lg text-gray-500 transition-colors hover:bg-gray-100 hover:text-gray-900 dark:text-gray-400 dark:hover:bg-obsidian-800 dark:hover:text-gray-100"
                title="Notifications"
              >
                <Bell className="h-4 w-4" />
                {unreadCount > 0 && (
                  <span className="absolute right-1.5 top-1.5 flex h-2 w-2">
                    <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-accent-400 opacity-75" />
                    <span className="relative inline-flex h-2 w-2 rounded-full bg-accent-600 dark:bg-accent-400" />
                  </span>
                )}
              </button>

              <AnimatePresence>
                {notifOpen && (
                  <motion.div
                    initial={{ opacity: 0, y: 6, scale: 0.98 }}
                    animate={{ opacity: 1, y: 0, scale: 1 }}
                    exit={{ opacity: 0, y: 4, scale: 0.98 }}
                    transition={{ duration: 0.15 }}
                    className="absolute right-0 top-10 z-40 w-80 overflow-hidden rounded-2xl border border-gray-200 bg-white shadow-elevated dark:border-obsidian-700 dark:bg-obsidian-850 dark:shadow-elevated-dark sm:w-96"
                  >
                    <div className="flex items-center justify-between border-b border-gray-100 px-4 py-3 dark:border-obsidian-700">
                      <span className="text-xs font-semibold text-gray-900 dark:text-gray-100">
                        Notifications {unreadCount > 0 && `(${unreadCount})`}
                      </span>
                      {unreadCount > 0 && (
                        <button
                          type="button"
                          onClick={markAllNotificationsRead}
                          className="inline-flex items-center gap-1 text-[11px] font-medium text-accent-600 hover:text-accent-700 dark:text-accent-400"
                        >
                          <CheckCheck className="h-3.5 w-3.5" />
                          Mark all read
                        </button>
                      )}
                    </div>
                    <div className="max-h-80 divide-y divide-gray-100 overflow-y-auto dark:divide-obsidian-700">
                      {notifications.length === 0 ? (
                        <div className="py-8 text-center text-xs text-gray-400 dark:text-gray-500">
                          You are all caught up.
                        </div>
                      ) : (
                        notifications.map((n) => (
                          <button
                            key={n._id}
                            type="button"
                            onClick={() => handleNotificationClick(n)}
                            className={`flex w-full items-start gap-3 px-4 py-3 text-left transition-colors hover:bg-gray-50 dark:hover:bg-obsidian-800/70 ${
                              !n.read ? 'bg-accent-50/40 dark:bg-accent-500/10' : ''
                            }`}
                          >
                            <span
                              className={`mt-1.5 h-2 w-2 shrink-0 rounded-full ${
                                !n.read ? 'bg-accent-600 dark:bg-accent-400' : 'bg-transparent'
                              }`}
                            />
                            <div className="min-w-0 flex-1">
                              <div className="flex items-center justify-between gap-2">
                                <span className="truncate text-xs font-semibold text-gray-900 dark:text-gray-100">
                                  {n.title}
                                </span>
                                <span className="shrink-0 text-[10px] text-gray-400 dark:text-gray-500">
                                  {formatRelativeTime(n.createdAt)}
                                </span>
                              </div>
                              <p className="mt-0.5 line-clamp-2 text-xs text-gray-600 dark:text-gray-400">
                                {n.message}
                              </p>
                            </div>
                          </button>
                        ))
                      )}
                    </div>
                  </motion.div>
                )}
              </AnimatePresence>
            </div>

            {/* Profile Dropdown */}
            <div className="relative">
              <button
                type="button"
                onClick={() => {
                  setProfileOpen((o) => !o);
                  setNotifOpen(false);
                }}
                className="flex items-center gap-2 rounded-lg p-1 transition-colors hover:bg-gray-100 dark:hover:bg-obsidian-800"
              >
                <Avatar user={user} size="sm" />
              </button>

              <AnimatePresence>
                {profileOpen && (
                  <motion.div
                    initial={{ opacity: 0, y: 6, scale: 0.98 }}
                    animate={{ opacity: 1, y: 0, scale: 1 }}
                    exit={{ opacity: 0, y: 4, scale: 0.98 }}
                    transition={{ duration: 0.14 }}
                    onMouseLeave={() => setProfileOpen(false)}
                    className="absolute right-0 top-10 z-40 w-56 overflow-hidden rounded-xl border border-gray-200 bg-white p-1.5 shadow-elevated dark:border-obsidian-700 dark:bg-obsidian-850 dark:shadow-elevated-dark"
                  >
                    <div className="border-b border-gray-100 px-3 py-2 dark:border-obsidian-700">
                      <div className="truncate text-xs font-semibold text-gray-900 dark:text-gray-100">
                        {user?.name}
                      </div>
                      <div className="truncate text-[11px] text-gray-500 dark:text-gray-400">
                        {user?.email}
                      </div>
                    </div>
                    <div className="pt-1">
                      <button
                        type="button"
                        onClick={() => {
                          setProfileOpen(false);
                          navigate('/settings');
                        }}
                        className="flex w-full items-center gap-2 rounded-lg px-3 py-2 text-left text-xs text-gray-700 hover:bg-gray-50 dark:text-gray-300 dark:hover:bg-obsidian-800"
                      >
                        <UserIcon className="h-3.5 w-3.5" />
                        Profile & Settings
                      </button>
                      <button
                        type="button"
                        onClick={() => {
                          setProfileOpen(false);
                          navigate('/my-tasks');
                        }}
                        className="flex w-full items-center gap-2 rounded-lg px-3 py-2 text-left text-xs text-gray-700 hover:bg-gray-50 dark:text-gray-300 dark:hover:bg-obsidian-800"
                      >
                        <CheckCircle2 className="h-3.5 w-3.5" />
                        My Tasks
                      </button>
                      <button
                        type="button"
                        onClick={() => {
                          setProfileOpen(false);
                          logout();
                        }}
                        className="flex w-full items-center gap-2 rounded-lg px-3 py-2 text-left text-xs text-red-600 hover:bg-red-50 dark:text-red-400 dark:hover:bg-red-500/10"
                      >
                        <LogOut className="h-3.5 w-3.5" />
                        Sign out
                      </button>
                    </div>
                  </motion.div>
                )}
              </AnimatePresence>
            </div>
          </div>
        </header>

        {/* Page Outlet with smooth transition */}
        <main className="mx-auto w-full max-w-7xl flex-1 px-4 py-6 sm:px-6 lg:px-8">
          <AnimatePresence mode="wait">
            <motion.div
              key={location.pathname}
              initial={{ opacity: 0, y: 6 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -4 }}
              transition={{ duration: 0.18, ease: 'easeOut' }}
            >
              <Outlet />
            </motion.div>
          </AnimatePresence>
        </main>
      </div>

      {/* Command Search Modal */}
      <AnimatePresence>
        {searchOpen && (
          <div className="fixed inset-0 z-50 flex items-start justify-center px-4 pt-20">
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              className="fixed inset-0 bg-gray-900/35 backdrop-blur-[2px] dark:bg-black/65"
              onClick={() => setSearchOpen(false)}
            />
            <motion.div
              initial={{ opacity: 0, scale: 0.97, y: -8 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              exit={{ opacity: 0, scale: 0.97, y: -8 }}
              transition={{ duration: 0.15 }}
              className="relative z-10 w-full max-w-lg overflow-hidden rounded-2xl border border-gray-200 bg-white shadow-elevated dark:border-obsidian-700 dark:bg-obsidian-850 dark:shadow-elevated-dark"
            >
              <div className="flex items-center gap-2.5 border-b border-gray-100 px-4 py-3 dark:border-obsidian-700">
                <Search className="h-4 w-4 text-gray-400" />
                <input
                  ref={searchInputRef}
                  type="text"
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  placeholder="Search tasks by title or code (e.g., NEX-3)..."
                  className="w-full bg-transparent text-sm text-gray-900 placeholder:text-gray-400 focus:outline-none dark:text-gray-100 dark:placeholder:text-gray-500"
                />
                <button
                  type="button"
                  onClick={() => setSearchOpen(false)}
                  className="rounded border border-gray-200 px-1.5 py-0.5 text-[10px] font-medium text-gray-400 hover:text-gray-700 dark:border-obsidian-700 dark:hover:text-gray-200"
                >
                  ESC
                </button>
              </div>
              <div className="max-h-72 overflow-y-auto p-2">
                {!searchQuery.trim() ? (
                  <p className="py-6 text-center text-xs text-gray-400 dark:text-gray-500">
                    Type to search across all accessible workspaces and tasks.
                  </p>
                ) : searchResults.length === 0 ? (
                  <p className="py-6 text-center text-xs text-gray-400 dark:text-gray-500">
                    No matching tasks found.
                  </p>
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
                      className="flex w-full items-center justify-between rounded-xl px-3 py-2.5 text-left transition-colors hover:bg-gray-50 dark:hover:bg-obsidian-800"
                    >
                      <div className="min-w-0">
                        <div className="flex items-center gap-2">
                          <span className="font-mono text-[11px] font-medium text-gray-400">
                            {t.taskCode}
                          </span>
                          <span className="truncate text-sm font-medium text-gray-900 dark:text-gray-100">
                            {t.title}
                          </span>
                        </div>
                        <div className="mt-0.5 text-[11px] text-gray-500 dark:text-gray-400">
                          {t.project?.name} • {t.statusLabel || t.status}
                        </div>
                      </div>
                    </button>
                  ))
                )}
              </div>
            </motion.div>
          </div>
        )}
      </AnimatePresence>
    </div>
  );
}
