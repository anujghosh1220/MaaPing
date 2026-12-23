import { Redis } from '@upstash/redis';

const url = process.env.UPSTASH_REDIS_REST_URL;
const token = process.env.UPSTASH_REDIS_REST_TOKEN;

if (!url || !token) {
  throw new Error('Missing UPSTASH_REDIS_REST_URL or UPSTASH_REDIS_REST_TOKEN');
}

export const redis = new Redis({
  url,
  token,
});

export const KEYS = {
  ALERTS_SET: 'maaping:alerts',
  ALERT: (id: string) => `maaping:alert:${id}`,
  EVENTS: (id: string) => `maaping:events:${id}`,
  SESSION: (id: string) => `maaping:sessions:${id}`,
  LOGIN_ATTEMPTS: (id: string) => `maaping:login_attempts:${id}`,
  RATE_LIMIT: (id: string) => `maaping:rate_limit:${id}`,
  CONFIG: 'maaping:config',
  LATEST_ALERT: 'maaping:latest_alert',
} as const;

export const MAX_ALERTS = 1000;
export const SESSION_TTL_SECONDS = 168 * 60 * 60;
export const LOGIN_ATTEMPT_TTL_SECONDS = 60 * 60;
export const RATE_LIMIT_WINDOW_SECONDS = 60;
export const RATE_LIMIT_MAX_REQUESTS = 30;
export const DUPLICATE_WINDOW_MS = 10000;
