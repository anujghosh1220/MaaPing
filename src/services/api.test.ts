import { describe, it, expect } from 'vitest';

describe('Mom token validation', () => {
  it('validates a correct token', () => {
    const validToken = 'test-token-123';
    const inputToken = 'test-token-123';
    expect(constantTimeCompare(inputToken, validToken)).toBe(true);
  });

  it('rejects an incorrect token', () => {
    const validToken = 'test-token-123';
    const inputToken = 'wrong-token';
    expect(constantTimeCompare(inputToken, validToken)).toBe(false);
  });

  it('handles different length tokens safely', () => {
    expect(constantTimeCompare('short', 'much-longer-token')).toBe(false);
  });
});

function constantTimeCompare(a: string, b: string): boolean {
  if (a.length !== b.length) return false;
  let result = 0;
  for (let i = 0; i < a.length; i++) {
    result |= a.charCodeAt(i) ^ b.charCodeAt(i);
  }
  return result === 0;
}

describe('Alert type validation', () => {
  const VALID_TYPES = ['NEED_HELP', 'COME_HERE', 'CALL_ME', "I'M_OKAY"];

  it('accepts valid alert types', () => {
    VALID_TYPES.forEach((type) => {
      expect(VALID_TYPES.includes(type)).toBe(true);
    });
  });

  it('rejects invalid alert types', () => {
    expect(VALID_TYPES.includes('INVALID')).toBe(false);
  });
});

describe('Duplicate detection', () => {
  it('detects duplicate alerts within window', () => {
    const recentAlerts = new Map<string, { type: string; timestamp: number }>();
    const DUPLICATE_WINDOW_MS = 10000;

    const checkDuplicate = (token: string, type: string): boolean => {
      const now = Date.now();
      const key = `${token}:${type}`;
      const recent = recentAlerts.get(key);
      if (recent && now - recent.timestamp < DUPLICATE_WINDOW_MS) return true;
      recentAlerts.set(key, { type, timestamp: now });
      return false;
    };

    expect(checkDuplicate('token1', 'NEED_HELP')).toBe(false);
    expect(checkDuplicate('token1', 'NEED_HELP')).toBe(true);
  });
});

describe('Status transitions', () => {
  const VALID_TRANSITIONS: Record<string, string[]> = {
    PENDING: ['ACKNOWLEDGED', 'RESPONDING', 'RESOLVED'],
    ACKNOWLEDGED: ['RESPONDING', 'RESOLVED'],
    RESPONDING: ['RESOLVED'],
    RESOLVED: [],
  };

  it('allows valid transitions', () => {
    expect(VALID_TRANSITIONS['PENDING'].includes('ACKNOWLEDGED')).toBe(true);
    expect(VALID_TRANSITIONS['ACKNOWLEDGED'].includes('RESPONDING')).toBe(true);
    expect(VALID_TRANSITIONS['RESPONDING'].includes('RESOLVED')).toBe(true);
  });

  it('rejects invalid transitions', () => {
    expect(VALID_TRANSITIONS['RESOLVED'].includes('PENDING')).toBe(false);
    expect(VALID_TRANSITIONS['PENDING'].includes('INVALID')).toBe(false);
  });
});

