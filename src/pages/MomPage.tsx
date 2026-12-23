import { useState, useEffect, useCallback, useRef } from 'react';
import { Bell, MapPin, Phone, CheckCircle, WifiOff, AlertCircle } from 'lucide-react';
import { useMomStatus } from '../hooks/useMomStatus';
import { sendMomAlert } from '../services/api';
import { ALERT_TYPE_CONFIG, COOLDOWN_MS } from '../utils/constants';
import { cn } from '../utils/cn';
import { useVibration } from '../hooks/useVibration';

interface MomPageProps {
  token: string;
}

const ALERT_BUTTONS = [
  { type: 'NEED_HELP', label: 'NEED ANUJ', Icon: Bell, color: 'bg-urgent' },
  { type: 'COME_HERE', label: 'COME HERE', Icon: MapPin, color: 'bg-primary' },
  { type: 'CALL_ME', label: 'CALL ME', Icon: Phone, color: 'bg-primary' },
  { type: "I'M_OKAY", label: "I'M OKAY", Icon: CheckCircle, color: 'bg-secondary' },
] as const;

export default function MomPage({ token }: MomPageProps) {
  const { status, loading, isOnline, refetch } = useMomStatus(token);
  const [isSending, setIsSending] = useState(false);
  const [lastAlertType, setLastAlertType] = useState<string | null>(null);
  const [confirmType, setConfirmType] = useState<string | null>(null);
  const [showFailure, setShowFailure] = useState(false);
  const lastSendTimeRef = useRef<number>(0);
  const { vibrateSuccess, vibrateError } = useVibration();

  const audioRef = useRef<HTMLAudioElement | null>(null);

  useEffect(() => {
    if (typeof window !== 'undefined') {
      audioRef.current = new Audio();
      audioRef.current.src = 'data:audio/wav;base64,UklGRlAA';
    }
  }, []);

  const playConfirmationSound = useCallback(() => {
    try {
      if (!audioRef.current) return;
      audioRef.current.currentTime = 0;
      void audioRef.current.play().catch(() => {});
    } catch {
      // Audio failed silently
    }
  }, []);

  const sendAlert = useCallback(async (type: string) => {
    const now = Date.now();
    if (now - lastSendTimeRef.current < COOLDOWN_MS && lastAlertType === type) {
      return;
    }

    const shouldConfirm = type === 'NEED_HELP' && confirmType !== type;
    if (shouldConfirm) {
      setConfirmType(type);
      return;
    }

    setIsSending(true);
    setShowFailure(false);

    try {
      const config = ALERT_TYPE_CONFIG[type as keyof typeof ALERT_TYPE_CONFIG];
      await sendMomAlert(token, type, config.message);
      lastSendTimeRef.current = Date.now();
      setLastAlertType(type);
      setConfirmType(null);
      playConfirmationSound();
      vibrateSuccess();
      setIsSending(false);
      await refetch();
} catch {
      setIsSending(false);
      vibrateError();
      setShowFailure(true);
    }
  }, [token, lastAlertType, confirmType, playConfirmationSound, refetch, vibrateSuccess, vibrateError]);

  const handleConfirmSend = useCallback(() => {
    if (confirmType) {
      sendAlert(confirmType);
    }
  }, [confirmType, sendAlert]);

  const handleCancelConfirm = useCallback(() => {
    setConfirmType(null);
  }, []);

  const statusText = useCallback((): string => {
    if (!status) return 'Waiting for Anuj...';
    switch (status.status) {
      case 'PENDING':
        return 'Sending...';
      case 'ACKNOWLEDGED':
        return status.response ? 'Anuj is responding.' : 'Anuj has received your alert.';
      case 'RESPONDING':
        return 'Anuj is responding.';
      case 'RESOLVED':
        return 'Alert resolved.';
      default:
        return 'Waiting for Anuj...';
    }
  }, [status]);

  return (
    <div className="min-h-screen bg-background text-foreground">
      <div className="flex flex-col h-screen max-h-[100svh]">
        <header className="bg-primary/90 text-white p-6 shadow-sm flex flex-col gap-2">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-full bg-white/20 flex items-center justify-center border border-white/30">
              <span className="text-lg">💖</span>
            </div>
            <div>
              <h1 className="text-xl font-bold tracking-tight">MaaPing</h1>
              <p className="text-xs opacity-90">Always one tap away.</p>
            </div>
          </div>
          <div className="mt-4">
            <h2 className="text-3xl font-bold">Hello, Ma ❤️</h2>
            <p className="text-lg opacity-90">I'm just one tap away.</p>
          </div>
        </header>

        <main className="flex-1 overflow-y-auto p-4 space-y-6">
          {!isOnline && (
            <div className="bg-red-50 border border-red-200 rounded-xl p-4 flex items-start gap-3">
              <WifiOff className="w-5 h-5 text-red-600 flex-shrink-0" />
              <div>
                <h3 className="font-bold text-red-800 text-sm">Server unreachable</h3>
                <p className="text-red-700 text-xs mt-1">
                  Cannot connect to the server. Please call Anuj directly.
                </p>
              </div>
            </div>
          )}

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            {ALERT_BUTTONS.map((btn) => {
              const isConfirming = confirmType === btn.type;
              return (
                <button
                  key={btn.type}
                  onClick={() => sendAlert(btn.type)}
                  disabled={isSending || !isOnline}
                  className={cn(
                    'flex flex-col items-center justify-center gap-2 p-6 rounded-2xl shadow-lg border transition-all active:scale-95',
                    isConfirming ? 'bg-white border-urgent' : `${btn.color} text-white`,
                    !isOnline ? 'opacity-50 cursor-not-allowed' : ''
                  )}
                >
                  {!isConfirming ? (
                    <>
                      <btn.Icon className="w-10 h-10" />
                      <span className="text-sm font-bold uppercase tracking-wider">{btn.label}</span>
                    </>
                  ) : (
                    <>
                      <AlertCircle className="w-8 h-8 text-urgent animate-pulse" />
                      <span className="text-xs font-bold text-urgent">Confirm?</span>
                    </>
                  )}
                </button>
              );
            })}
          </div>

          {confirmType && (
            <div className="bg-urgent/10 border border-urgent/20 rounded-xl p-4 flex items-center gap-3">
              <AlertCircle className="w-5 h-5 text-urgent flex-shrink-0" />
              <div className="flex-1">
                <p className="text-sm font-semibold text-urgent">Send urgent alert?</p>
                <p className="text-xs text-urgent/80">Tap NEED ANUJ again to confirm.</p>
              </div>
              <button
                onClick={handleConfirmSend}
                className="bg-urgent text-white px-4 py-2 rounded-lg text-sm font-bold hover:bg-red-700 transition-colors"
              >
                Confirm
              </button>
              <button
                onClick={handleCancelConfirm}
                className="text-xs text-muted-foreground hover:underline"
              >
                Cancel
              </button>
            </div>
          )}

          <div className="bg-white rounded-2xl shadow-sm border border-border p-6">
            <h3 className="font-bold text-lg mb-4 flex items-center gap-2">
              <AlertCircle size={18} className="text-primary" /> Status
            </h3>
            {loading ? (
              <div className="h-8 w-24 bg-gradient-to-r from-primary via-secondary to-primary rounded-full animate-pulse"></div>
            ) : showFailure ? (
              <div className="bg-red-50 border border-red-200 rounded-xl p-3 flex items-start gap-2">
                <AlertCircle className="w-4 h-4 text-red-600 flex-shrink-0 mt-0.5" />
                <p className="text-sm text-red-800">
                  Alert failed to send. Please check your connection and try again, or call Anuj directly.
                </p>
              </div>
            ) : (
              <div className="space-y-3">
                <div className="flex items-center justify-between">
                  <span className="text-sm text-muted-foreground">Connection</span>
                  <span className={cn('text-sm font-semibold', isOnline ? 'text-green-600' : 'text-red-600')}>
                    {isOnline ? 'Online' : 'Offline'}
                  </span>
                </div>
                <div className="flex items-center justify-between">
                  <span className="text-sm text-muted-foreground">Latest alert</span>
                  <span className="text-sm font-semibold text-primary">{statusText()}</span>
                </div>
                {status && (
                  <>
                    <div className="flex items-center justify-between">
                      <span className="text-sm text-muted-foreground">Anuj's response</span>
                      <span className="text-sm font-semibold">{status.response || '—'}</span>
                    </div>
                    {status.response_message && (
                      <div className="flex items-center justify-between">
                        <span className="text-sm text-muted-foreground">Message</span>
                        <span className="text-sm text-muted-foreground truncate max-w-xs">{status.response_message}</span>
                      </div>
                    )}
                  </>
                )}
              </div>
            )}
          </div>

          {isSending && (
            <div className="bg-primary text-white rounded-xl p-4 flex items-center gap-3">
              <div className="w-5 h-5 border-2 border-white/30 rounded-full border-t-white animate-spin" />
              <span className="text-sm font-medium">Sending alert...</span>
            </div>
          )}
        </main>
      </div>
    </div>
  );
}

