import { useState, useEffect, useRef, useCallback } from 'react';
import { getAlertHistory } from '../services/api';
import { Alert } from '../types';

export interface UsePollingAlertsReturn {
  alerts: Alert[];
  connectionStatus: 'connected' | 'reconnecting' | 'disconnected';
  isLoading: boolean;
  error: string | null;
  refetch: () => Promise<void>;
  startPolling: () => void;
  stopPolling: () => void;
}

export function usePollingAlerts(): UsePollingAlertsReturn {
  const [alerts, setAlerts] = useState<Alert[]>([]);
  const [connectionStatus, setConnectionStatus] = useState<
    'connected' | 'reconnecting' | 'disconnected'
  >('disconnected');
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const pollIntervalRef = useRef<ReturnType<typeof setInterval> | null>(null);
  const isPollingRef = useRef(false);
  const visibilityRef = useRef(true);

  const refetch = useCallback(async () => {
    try {
      setIsLoading(true);
      setError(null);
      const data = await getAlertHistory();
      const newAlerts = (data.alerts || []).map((a) => ({
        id: a.id,
        type: a.type as Alert['type'],
        message: a.message,
        status: a.status as Alert['status'],
        created_at: a.created_at,
        acknowledged_at: a.acknowledged_at,
        resolved_at: a.resolved_at,
        response: a.response as Alert['response'] | null,
        response_message: a.response_message,
      }));
      setAlerts(newAlerts);
      setConnectionStatus('connected');
      setIsLoading(false);
    } catch {
      setConnectionStatus('disconnected');
      setError('Unable to connect to the server.');
      setIsLoading(false);
    }
  }, []);

  const startPolling = useCallback(() => {
    if (isPollingRef.current) return;
    isPollingRef.current = true;
    refetch();

    const poll = async () => {
      if (!isPollingRef.current) return;
      await refetch();
    };

    pollIntervalRef.current = setInterval(poll, 2000);
  }, [refetch]);

  const stopPolling = useCallback(() => {
    isPollingRef.current = false;
    if (pollIntervalRef.current) {
      clearInterval(pollIntervalRef.current);
      pollIntervalRef.current = null;
    }
  }, []);

  useEffect(() => {
    startPolling();

    const handleVisibilityChange = () => {
      visibilityRef.current = !document.hidden;
      if (visibilityRef.current) {
        startPolling();
      } else {
        stopPolling();
      }
    };

    document.addEventListener('visibilitychange', handleVisibilityChange);

    return () => {
      stopPolling();
      document.removeEventListener('visibilitychange', handleVisibilityChange);
    };
  }, [startPolling, stopPolling]);

  return {
    alerts,
    connectionStatus,
    isLoading,
    error,
    refetch,
    startPolling,
    stopPolling,
  };
}
