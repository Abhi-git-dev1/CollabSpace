import { createContext, useContext, useState, useEffect, useCallback } from 'react';
import api from '../api/client';
import { useAuth } from './AuthContext';

const WorkspaceContext = createContext(null);

export function WorkspaceProvider({ children }) {
  const { user } = useAuth();
  const [workspaces, setWorkspaces] = useState([]);
  const [activeWorkspaceId, setActiveWorkspaceId] = useState(
    () => localStorage.getItem('collabspace_active_ws') || ''
  );
  const [notifications, setNotifications] = useState([]);
  const [unreadCount, setUnreadCount] = useState(0);
  const [loadingWorkspaces, setLoadingWorkspaces] = useState(false);

  const fetchWorkspaces = useCallback(async () => {
    if (!user) return;
    setLoadingWorkspaces(true);
    try {
      const { data } = await api.get('/workspaces');
      setWorkspaces(data.workspaces);
      setActiveWorkspaceId((prev) => {
        const exists = data.workspaces.some((w) => w._id === prev);
        if (exists) return prev;
        const firstId = data.workspaces[0]?._id || '';
        if (firstId) localStorage.setItem('collabspace_active_ws', firstId);
        return firstId;
      });
    } catch {
      // handled silently
    } finally {
      setLoadingWorkspaces(false);
    }
  }, [user]);

  const fetchNotifications = useCallback(async () => {
    if (!user) return;
    try {
      const { data } = await api.get('/notifications');
      setNotifications(data.notifications);
      setUnreadCount(data.unreadCount);
    } catch {
      // ignore
    }
  }, [user]);

  useEffect(() => {
    if (user) {
      fetchWorkspaces();
      fetchNotifications();
    } else {
      setWorkspaces([]);
      setNotifications([]);
      setUnreadCount(0);
    }
  }, [user, fetchWorkspaces, fetchNotifications]);

  const selectWorkspace = (id) => {
    setActiveWorkspaceId(id);
    if (id) {
      localStorage.setItem('collabspace_active_ws', id);
    } else {
      localStorage.removeItem('collabspace_active_ws');
    }
  };

  const markNotificationRead = async (id) => {
    try {
      await api.patch(`/notifications/${id}/read`);
      setNotifications((prev) => prev.map((n) => (n._id === id ? { ...n, read: true } : n)));
      setUnreadCount((c) => Math.max(0, c - 1));
    } catch {
      // ignore
    }
  };

  const markAllNotificationsRead = async () => {
    try {
      await api.patch('/notifications/read-all');
      setNotifications((prev) => prev.map((n) => ({ ...n, read: true })));
      setUnreadCount(0);
    } catch {
      // ignore
    }
  };

  const activeWorkspace = workspaces.find((w) => w._id === activeWorkspaceId) || workspaces[0] || null;

  return (
    <WorkspaceContext.Provider
      value={{
        workspaces,
        activeWorkspace,
        activeWorkspaceId: activeWorkspace?._id || '',
        selectWorkspace,
        fetchWorkspaces,
        loadingWorkspaces,
        notifications,
        unreadCount,
        fetchNotifications,
        markNotificationRead,
        markAllNotificationsRead,
      }}
    >
      {children}
    </WorkspaceContext.Provider>
  );
}

export const useWorkspace = () => useContext(WorkspaceContext);
