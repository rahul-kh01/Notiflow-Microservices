import { useState, useEffect, useCallback } from 'react';
import { notificationsApi } from '../lib/api/notifications';
import { webSocketClient } from '../lib/websocket/socket';
import { Notification } from '../types/notification';

export const useNotifications = () => {
  const [notifications, setNotifications] = useState<Notification[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const fetchNotifications = useCallback(async () => {
    try {
      setIsLoading(true);
      setError(null);
      const response = await notificationsApi.getNotifications();
      setNotifications(response.data || []);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to fetch notifications');
      setNotifications([]); // Set empty array on error
    } finally {
      setIsLoading(false);
    }
  }, []);

  const handleNewNotification = useCallback((notification: Notification) => {
    setNotifications(prev => {
      // Avoid duplicates
      if (prev.some(n => n.id === notification.id)) {
        return prev;
      }
      return [notification, ...prev];
    });
  }, []);

  useEffect(() => {
    // Fetch initial notifications
    fetchNotifications();

    // Connect WebSocket after REST fetch
    webSocketClient.connect(handleNewNotification);

    return () => {
      webSocketClient.disconnect();
    };
  }, [fetchNotifications, handleNewNotification]);

  const unreadCount = notifications?.filter(n => n.status === 'UNREAD').length || 0;

  return {
    notifications: notifications || [],
    isLoading,
    error,
    unreadCount,
    refetch: fetchNotifications,
  };
};