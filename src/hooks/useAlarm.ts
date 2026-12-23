import { useState, useCallback, useEffect, useRef } from 'react';

export interface UseAlarmReturn {
  isPlaying: boolean;
  isEnabled: boolean;
  startAlarm: () => void;
  stopAlarm: () => void;
  toggleSound: (enabled: boolean) => void;
  testSound: () => void;
  setVolume: (volume: number) => void;
}

const ALARM_TONE_DURATION = 0.5;

export function useAlarm(): UseAlarmReturn {
  const [isPlaying, setIsPlaying] = useState(false);
  const [isEnabled, setIsEnabled] = useState(false);
  const [volume, setVolumeState] = useState(0.7);
  const audioContextRef = useRef<AudioContext | null>(null);
  const alarmIntervalRef = useRef<ReturnType<typeof setInterval> | null>(null);

  useEffect(() => {
    return () => {
      stopAlarm();
      if (audioContextRef.current) {
        audioContextRef.current.close();
      }
    };
  }, []);

  const ensureAudioContext = useCallback((): AudioContext => {
    if (!audioContextRef.current) {
      const AudioContextCtor =
        window.AudioContext ||
        (window as unknown as { webkitAudioContext: typeof AudioContext })
          .webkitAudioContext;
      audioContextRef.current = new AudioContextCtor();
    }
    if (audioContextRef.current.state === 'suspended') {
      audioContextRef.current.resume();
    }
    return audioContextRef.current;
  }, []);

  const playTone = useCallback(
    (frequency: number, duration: number, type: OscillatorType = 'sine') => {
      const ctx = ensureAudioContext();
      const oscillator = ctx.createOscillator();
      const gainNode = ctx.createGain();

      oscillator.type = type;
      oscillator.frequency.setValueAtTime(frequency, ctx.currentTime);

      gainNode.gain.setValueAtTime(volume, ctx.currentTime);
      gainNode.gain.exponentialRampToValueAtTime(0.01, ctx.currentTime + duration);

      oscillator.connect(gainNode);
      gainNode.connect(ctx.destination);

      oscillator.start();
      oscillator.stop(ctx.currentTime + duration);
    },
    [volume, ensureAudioContext]
  );

  const startAlarm = useCallback(() => {
    if (!isEnabled || isPlaying) return;
    setIsPlaying(true);

    alarmIntervalRef.current = setInterval(() => {
      playTone(880, ALARM_TONE_DURATION, 'square');
      setTimeout(() => playTone(660, ALARM_TONE_DURATION, 'square'), 250);
    }, 1000);
  }, [isEnabled, isPlaying, playTone]);

  const stopAlarm = useCallback(() => {
    setIsPlaying(false);
    if (alarmIntervalRef.current) {
      clearInterval(alarmIntervalRef.current);
      alarmIntervalRef.current = null;
    }
  }, []);

  const toggleSound = useCallback((enabled: boolean) => {
    setIsEnabled(enabled);
    if (!enabled) {
      stopAlarm();
    }
  }, [stopAlarm]);

  const testSound = useCallback(() => {
    playTone(880, 0.5, 'square');
    setTimeout(() => playTone(660, 0.5, 'square'), 300);
  }, [playTone]);

  const setVolume = useCallback((newVolume: number) => {
    setVolumeState(Math.max(0, Math.min(1, newVolume)));
  }, []);

  return {
    isPlaying,
    isEnabled,
    startAlarm,
    stopAlarm,
    toggleSound,
    testSound,
    setVolume,
  };
}
