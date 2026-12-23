import { useMemo } from 'react';
import { cn } from '../utils/cn';
import { Bell, X } from 'lucide-react';

export interface AlertOverlayProps {
  isOpen: boolean;
  onClose: () => void;
  type: string;
  message: string;
}

export function AlertOverlay({ isOpen, onClose, type, message }: AlertOverlayProps) {
  const displayTime = useMemo(() => {
    return new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
  }, []);

  if (!isOpen) return null;

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center"
      role="dialog"
      aria-modal="true"
      aria-label="Incoming alert"
    >
      <div
        className="absolute inset-0 bg-black/40 backdrop-blur-sm"
        onClick={onClose}
        aria-hidden="true"
      />
      <div className={cn(
        'relative w-full max-w-md p-6 rounded-2xl bg-white shadow-2xl border border-urgent',
        'scale-100'
      )}>
        <div className="flex items-center justify-between mb-4">
          <h2 className="text-2xl font-bold text-red-800">MOM NEEDS YOU</h2>
          <button
            onClick={onClose}
            className="w-8 h-8 rounded-full bg-red-100 text-red-600 hover:bg-red-200 flex items-center justify-center"
            aria-label="Close alert overlay"
          >
            <X size={20} />
          </button>
        </div>
        <div className="mb-6">
          <div className="flex items-center gap-2 mb-2">
            <span className="text-xs font-bold uppercase tracking-wider bg-red-100 text-red-800 px-2 py-0.5 rounded">
              {type}
            </span>
            <span className="text-sm text-muted-foreground">{displayTime}</span>
          </div>
          <p className="text-lg text-foreground leading-relaxed">{message}</p>
        </div>
        <div className="grid grid-cols-3 gap-3">
          <button
            className="bg-red-500 text-white px-4 py-3 rounded-xl font-semibold hover:bg-red-600 transition-colors flex items-center justify-center gap-2"
            onClick={onClose}
          >
            <Bell size={20} className="mr-2" />
            ACKNOWLEDGE
          </button>
          <button
            className="bg-primary text-white px-4 py-3 rounded-xl font-semibold hover:bg-primary/90 transition-colors flex items-center justify-center gap-2"
            onClick={onClose}
          >
            I'M COMING
          </button>
          <button
            className="bg-primary text-white px-4 py-3 rounded-xl font-semibold hover:bg-primary/90 transition-colors flex items-center justify-center gap-2"
            onClick={onClose}
          >
            CALLING YOU
          </button>
        </div>
      </div>
    </div>
  );
}
