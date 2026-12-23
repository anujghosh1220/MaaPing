import { cn } from '../utils/cn';

export interface AlertCardProps {
  type: string;
  message: string;
  status: string;
  response: string | null;
  response_message: string | null;
  acknowledged_at: string | null;
  created_at: string;
  onAcknowledge?: () => void;
  onComing?: () => void;
  onCalling?: () => void;
  onSeen?: () => void;
}

export function AlertCard({
  type,
  message,
  status,
  response,
  response_message,
  acknowledged_at,
  created_at,
  onAcknowledge,
  onComing,
  onCalling,
  onSeen,
}: AlertCardProps) {
  const isUrgent = type === 'NEED_HELP';
  const isAcknowledged = status === 'ACKNOWLEDGED' || status === 'RESPONDING' || status === 'RESOLVED';

  return (
    <div className={cn(
      'p-6 rounded-2xl shadow-lg border',
      isUrgent ? 'border-urgent bg-red-50' : 'border-primary bg-teal-50'
    )}>
      <div className="flex items-start justify-between gap-4">
        <div className="flex-1">
          <div className="flex items-center gap-2 mb-2">
            <span className={cn(
              'text-xs font-bold px-2.5 py-0.5 rounded-full uppercase tracking-wider',
              isUrgent ? 'bg-urgent text-white' : 'bg-primary text-white'
            )}>
              {type}
            </span>
            <span className="text-xs text-muted-foreground">
              {new Date(created_at).toLocaleString()}
            </span>
          </div>
          <h3 className="text-xl font-semibold text-foreground mb-2">
            MOM NEEDS YOU
          </h3>
          <p className="text-lg text-foreground/90 leading-relaxed">
            {message}
          </p>
        </div>
        <div className="text-right">
          <div className={cn(
            'text-xs font-bold px-2.5 py-0.5 rounded-full',
            status === 'PENDING' ? 'bg-yellow-100 text-yellow-800' :
            status === 'RESOLVED' ? 'bg-green-100 text-green-800' :
            'bg-blue-100 text-blue-800'
          )}>
            {status}
          </div>
        </div>
      </div>

      {response && (
        <div className="mt-4 pt-4 border-t border-border">
          <div className="flex items-center gap-2 mb-1">
            <span className="text-xs font-medium text-muted-foreground">Response:</span>
            <span className="text-xs font-semibold text-primary">{response}</span>
          </div>
          {response_message && (
            <p className="text-sm text-muted-foreground">{response_message}</p>
          )}
        </div>
      )}

      {acknowledged_at && (
        <div className="mt-2">
          <span className="text-xs text-muted-foreground">
            Acknowledged at {new Date(acknowledged_at).toLocaleString()}
          </span>
        </div>
      )}

      {!isAcknowledged && (
        <div className="mt-6 grid grid-cols-1 sm:grid-cols-4 gap-3">
          {onAcknowledge && (
            <button
              onClick={onAcknowledge}
              className="bg-primary text-white px-4 py-3 rounded-xl text-sm font-semibold hover:bg-primary/90 transition-colors flex items-center justify-center gap-2"
              aria-label="Acknowledge alert"
            >
              ACKNOWLEDGE
            </button>
          )}
          {onComing && (
            <button
              onClick={onComing}
              className="bg-secondary text-white px-4 py-3 rounded-xl text-sm font-semibold hover:bg-secondary/90 transition-colors flex items-center justify-center gap-2"
              aria-label="I'm coming"
            >
              I'M COMING
            </button>
          )}
          {onCalling && (
            <button
              onClick={onCalling}
              className="bg-primary text-white px-4 py-3 rounded-xl text-sm font-semibold hover:bg-primary/90 transition-colors flex items-center justify-center gap-2"
              aria-label="Calling you now"
            >
              CALLING YOU NOW
            </button>
          )}
          {onSeen && (
            <button
              onClick={onSeen}
              className="bg-secondary text-white px-4 py-3 rounded-xl text-sm font-semibold hover:bg-secondary/90 transition-colors flex items-center justify-center gap-2"
              aria-label="I've seen this"
            >
              I'VE SEEN THIS
            </button>
          )}
        </div>
      )}
    </div>
  );
}

