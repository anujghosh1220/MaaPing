import { useState, useCallback, useEffect } from 'react';

export type NotificationPermissionState = 'default' | 'granted' | 'denied' | 'unsupported';

export interface UseNotificationsReturn {
  permission: NotificationPermissionState;
  isSupported: boolean;
  requestPermission: () => Promise<NotificationPermissionState>;
  showNotification: (options: { title: string; body?: string; icon?: string }) => void;
  isGranted: boolean;
}

export function useNotifications(): UseNotificationsReturn {
  const [permission, setPermission] = useState<NotificationPermissionState>('default');
  const [isSupported, setIsSupported] = useState(false);

  useEffect(() => {
    setIsSupported(typeof window !== 'undefined' && 'Notification' in window);
    if ('Notification' in window) {
      setPermission(Notification.permission as NotificationPermissionState);
    }
  }, []);

  const requestPermission = useCallback(async (): Promise<NotificationPermissionState> => {
    if (!isSupported) {
      setPermission('unsupported');
      return 'unsupported';
    }

    try {
      const result = await Notification.requestPermission();
      setPermission(result as NotificationPermissionState);
      return result as NotificationPermissionState;
    } catch {
      setPermission('denied');
      return 'denied';
    }
  }, [isSupported]);

  const showNotification = useCallback(
    (options: { title: string; body?: string; icon?: string }) => {
      if (!isSupported || permission !== 'granted') return;

      try {
        new Notification(options.title, {
          body: options.body,
          icon: options.icon || '/icons/icon-192.png',
          tag: 'maaping-alert',
          requireInteraction: true,
          silent: false,
        });
      } catch {
        // Notification failed silently
      }
    },
    [isSupported, permission]
  );

  return {
    permission,
    isSupported,
    requestPermission,
    showNotification,
    isGranted: permission === 'granted',
  };
}

