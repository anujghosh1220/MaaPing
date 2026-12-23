import { useCallback } from 'react';

export interface UseVibrationReturn {
  isSupported: boolean;
  vibrateAlert: () => void;
  vibrateSuccess: () => void;
  vibrateError: () => void;
}

export function useVibration(): UseVibrationReturn {
  const isSupported =
    typeof navigator !== 'undefined' && 'vibrate' in navigator;

  const vibrateAlert = useCallback(() => {
    if (!isSupported) return;
    navigator.vibrate([200, 100, 200, 100, 200]);
  }, [isSupported]);

  const vibrateSuccess = useCallback(() => {
    if (!isSupported) return;
    navigator.vibrate([100]);
  }, [isSupported]);

  const vibrateError = useCallback(() => {
    if (!isSupported) return;
    navigator.vibrate([50, 50, 50]);
  }, [isSupported]);

  return {
    isSupported,
    vibrateAlert,
    vibrateSuccess,
    vibrateError,
  };
}

