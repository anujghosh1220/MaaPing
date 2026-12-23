import { sealData, unsealData } from 'iron-session';
import { sha256HMAC, constantTimeCompare } from './auth';
import { redis, KEYS, LOGIN_ATTEMPT_TTL_SECONDS, RATE_LIMIT_MAX_REQUESTS, RATE_LIMIT_WINDOW_SECONDS, SESSION_TTL_SECONDS } from './redis';

const SESSION_SECRET = process.env.SESSION_SECRET;
const SESSION_DURATION_HOURS = parseInt(process.env.SESSION_DURATION_HOURS || '168', 10);
const ADMIN_USERNAME = process.env.ADMIN_USERNAME;
const ADMIN_PASSWORD = process.env.ADMIN_PASSWORD;

if (!SESSION_SECRET || !ADMIN_USERNAME || !ADMIN_PASSWORD) {
  throw new Error('Missing SESSION_SECRET, ADMIN_USERNAME, or ADMIN_PASSWORD');
}

export async function sealSession(session: Record<string, unknown>): Promise<string> {
  return await sealData(session, { password: SESSION_SECRET, ttl: SESSION_DURATION_HOURS * 60 * 60 });
}

export async function unsealSession(token: string): Promise<Record<string, unknown> | null> {
  try {
    const session = await unsealData(token, { password: SESSION_SECRET, ttl: SESSION_DURATION_HOURS * 60 * 60 });
    if (!session || !session.authenticated) return null;
    const userId = session.userId as string;
    if (!userId) return null;
    const exists = await redis.exists(KEYS.SESSION(userId));
    if (exists !== 1) return null;
    return session as Record<string, unknown>;
  } catch {
    return null;
  }
}

export async function storeSession(sessionId: string, sessionData: Record<string, unknown>): Promise<void> {
  await redis.set(KEYS.SESSION(sessionId), sessionData, { ex: SESSION_TTL_SECONDS });
}

export function verifyPassword(password: string): boolean {
  const hash = sha256HMAC(SESSION_SECRET!, password);
  return constantTimeCompare(hash, sha256HMAC(SESSION_SECRET!, ADMIN_PASSWORD!));
}

export function isValidAdmin(username: string, password: string): boolean {
  return constantTimeCompare(username, ADMIN_USERNAME!) && verifyPassword(password);
}

export function getClientIp(req: Request): string {
  const forwarded = req.headers.get('x-forwarded-for');
  if (forwarded) return forwarded.split(',')[0].trim();
  const realIp = req.headers.get('x-real-ip');
  if (realIp) return realIp;
  return 'unknown';
}

export async function checkLoginRateLimit(identifier: string): Promise<{ allowed: boolean; retryAfter?: number }> {
  const key = KEYS.LOGIN_ATTEMPTS(identifier);
  const now = Date.now();

  const data = await redis.get<{ count: number; resetTime: number }>(key);

  if (!data || now > data.resetTime) {
    await redis.set(key, { count: 1, resetTime: now + RATE_LIMIT_WINDOW_SECONDS * 1000 }, { ex: LOGIN_ATTEMPT_TTL_SECONDS });
    return { allowed: true };
  }

  if (data.count >= RATE_LIMIT_MAX_REQUESTS) {
    return { allowed: false, retryAfter: Math.ceil((data.resetTime - now) / 1000) };
  }

  data.count++;
  await redis.set(key, data, { ex: LOGIN_ATTEMPT_TTL_SECONDS });
  return { allowed: true };
}

export async function recordLoginFailure(identifier: string): Promise<void> {
  const key = KEYS.LOGIN_ATTEMPTS(identifier);
  const data = await redis.get<{ count: number; resetTime: number }>(key);
  if (data) {
    data.count++;
    await redis.set(key, data, { ex: LOGIN_ATTEMPT_TTL_SECONDS });
  }
}
