import { useState, useCallback, useRef, useEffect } from 'react';
import { getMomAlertStatus } from '../services/api';
import { POLL_INTERVAL_MS } from '../utils/constants';
import { MomStatusResponse } from '../services/api';

export interface UseMomStatusReturn {
  status: MomStatusResponse | null;
  loading: boolean;
  error: string | null;
  isOnline: boolean;
  startPolling: (token: string) => void;
  stopPolling: () => void;
  refetch: () => Promise<void>;
}

export function useMomStatus(token?: string): UseMomStatusReturn {
  const [status, setStatus] = useState<MomStatusResponse | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [isOnline, setIsOnline] = useState(true);
  const pollIntervalRef = useRef<ReturnType<typeof setInterval> | null>(null);
  const isPollingRef = useRef(false);
  const currentTokenRef = useRef<string | undefined>(undefined);

  const stopPolling = useCallback(() => {
    isPollingRef.current = false;
    currentTokenRef.current = undefined;
    if (pollIntervalRef.current) {
      clearInterval(pollIntervalRef.current);
      pollIntervalRef.current = null;
    }
  }, []);

  const refetch = useCallback(async () => {
    if (!currentTokenRef.current) return;
    setLoading(true);
    setError(null);
    try {
      const data = await getMomAlertStatus(currentTokenRef.current);
      setStatus(data);
      setIsOnline(true);
      setLoading(false);
    } catch {
      setError('Unable to reach the server. Please check your connection.');
      setIsOnline(false);
      setLoading(false);
    }
  }, []);

  const startPolling = useCallback((token: string) => {
    currentTokenRef.current = token;
    stopPolling();
    isPollingRef.current = true;
    refetch();

    const poll = async () => {
      if (!isPollingRef.current || !currentTokenRef.current) return;
      await refetch();
    };

    pollIntervalRef.current = setInterval(poll, POLL_INTERVAL_MS);
  }, [refetch, stopPolling]);

  useEffect(() => {
    if (token) {
      startPolling(token);
    } else {
      stopPolling();
    }
    return () => stopPolling();
  }, [token, startPolling, stopPolling]);

  return {
    status,
    loading,
    error,
    isOnline,
    startPolling,
    stopPolling,
    refetch,
  };
}
