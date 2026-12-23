import { createHash, timingSafeEqual } from 'crypto';

export function constantTimeCompare(a: string, b: string): boolean {
  const bufA = Buffer.from(a, 'utf8');
  const bufB = Buffer.from(b, 'utf8');
  if (bufA.length !== bufB.length) return false;
  return timingSafeEqual(bufA, bufB);
}

export function sha256HMAC(secret: string, data: string): string {
  return createHash('sha256').update(`${secret}:${data}`).digest('hex');
}

export function generateSessionId(): string {
  const bytes = crypto.getRandomValues(new Uint8Array(32));
  return Array.from(bytes, (b) => b.toString(16).padStart(2, '0')).join('');
}

export function generateToken(): string {
  const bytes = crypto.getRandomValues(new Uint8Array(32));
  return Array.from(bytes, (b) => b.toString(16).padStart(2, '0')).join('');
}

export function utcNow(): string {
  return new Date().toISOString();
}

export function isValidAlertType(type: string): type is 'NEED_HELP' | 'COME_HERE' | 'CALL_ME' | "I'M_OKAY" {
  return ['NEED_HELP', 'COME_HERE', 'CALL_ME', "I'M_OKAY"].includes(type);
}

export function isValidAlertStatus(status: string): status is 'PENDING' | 'ACKNOWLEDGED' | 'RESPONDING' | 'RESOLVED' {
  return ['PENDING', 'ACKNOWLEDGED', 'RESPONDING', 'RESOLVED'].includes(status);
}

export function isValidResponse(response: string): response is 'ACKNOWLEDGE' | "I'M_COMING" | 'CALLING_YOU_NOW' | "I'VE_SEEN_THIS" {
  return ['ACKNOWLEDGE', "I'M_COMING", 'CALLING_YOU_NOW', "I'VE_SEEN_THIS"].includes(response);
}

const ALLOWED_TRANSITIONS: Record<string, string[]> = {
  PENDING: ['ACKNOWLEDGED', 'RESPONDING', 'RESOLVED'],
  ACKNOWLEDGED: ['RESPONDING', 'RESOLVED'],
  RESPONDING: ['RESOLVED'],
  RESOLVED: [],
};

export function isValidTransition(from: string, to: string): boolean {
  return ALLOWED_TRANSITIONS[from]?.includes(to) ?? false;
}

export function getTimestampFields(status: string, now: string): Record<string, string | null> {
  const fields: Record<string, string | null> = {};
  if (status === 'ACKNOWLEDGED' || status === 'RESPONDING') {
    fields.acknowledged_at = now;
  } else {
    fields.acknowledged_at = null;
  }
  if (status === 'RESOLVED') {
    fields.resolved_at = now;
  } else {
    fields.resolved_at = null;
  }
  return fields;
}
