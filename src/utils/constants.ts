export const ALERT_TYPE_CONFIG: Record<string, { label: string; message: string; color: string; icon: string }> = {
  NEED_HELP: {
    label: 'NEED ANUJ',
    message: 'Mom needs your help urgently.',
    color: 'bg-urgent text-white',
    icon: 'bell',
  },
  COME_HERE: {
    label: 'COME HERE',
    message: 'Mom needs you to come here.',
    color: 'bg-primary text-white',
    icon: 'map-pin',
  },
  CALL_ME: {
    label: 'CALL ME',
    message: 'Mom wants you to call her.',
    color: 'bg-primary text-white',
    icon: 'phone',
  },
  "I'M_OKAY": {
    label: "I'M OKAY",
    message: "Mom is letting you know she's okay.",
    color: 'bg-secondary text-white',
    icon: 'check-circle',
  },
};

export const ALERT_STATUS_LABELS: Record<string, string> = {
  PENDING: 'Sending...',
  ACKNOWLEDGED: 'Anuj has received your alert.',
  RESPONDING: "Anuj is responding.",
  RESOLVED: 'Alert resolved.',
};

export const RESPONSE_LABELS: Record<string, string> = {
  ACKNOWLEDGE: 'ACKNOWLEDGE',
  "I'M_COMING": "I'M COMING",
  CALLING_YOU_NOW: 'CALLING YOU NOW',
  "I'VE_SEEN_THIS": "I'VE SEEN THIS",
};

export const MOM_TOKEN_HEADER = 'X-Mom-Token';

export const COOLDOWN_MS = 5000;
export const POLL_INTERVAL_MS = 3000;
export const IDLE_POLL_INTERVAL_MS = 10000;

