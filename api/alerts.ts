import { z } from 'zod';
import { redis, KEYS, MAX_ALERTS, DUPLICATE_WINDOW_MS } from './_lib/redis';
import { constantTimeCompare, generateSessionId, utcNow } from './_lib/auth';

const MOM_ACCESS_TOKEN = process.env.MOM_ACCESS_TOKEN;

if (!MOM_ACCESS_TOKEN) {
  throw new Error('Missing MOM_ACCESS_TOKEN');
}

const momAccessToken: string = MOM_ACCESS_TOKEN;

const ALERT_TYPES = ['NEED_HELP', 'COME_HERE', 'CALL_ME', "I'M_OKAY"] as const;

const sendAlertSchema = z.object({
  token: z.string().min(1, 'Token is required'),
  type: z.enum(ALERT_TYPES, { error: 'Invalid alert type' }),
  message: z.string().min(1, 'Message is required'),
});

const MOM_TOKEN_HEADER = 'X-Mom-Token';

export interface AlertData {
  id: string;
  type: string;
  message: string;
  status: string;
  created_at: string;
  acknowledged_at: string | null;
  resolved_at: string | null;
  response: string | null;
  response_message: string | null;
}

export function isAlertData(data: unknown): data is AlertData {
  if (data === null || typeof data !== 'object' || Array.isArray(data)) {
    return false;
  }
  const a = data as Record<string, unknown>;
  return typeof a.id === 'string'
    && typeof a.type === 'string'
    && typeof a.message === 'string'
    && typeof a.status === 'string'
    && typeof a.created_at === 'string';
}

export default async function handler(req: Request): Promise<Response> {
  if (req.method === 'POST') {
    return handleSendAlert(req);
  }

  if (req.method === 'GET') {
    return handleGetHistory(req);
  }

  return Response.json({ error: 'Method not allowed' }, { status: 405 });
}

async function handleSendAlert(req: Request): Promise<Response> {
  try {
    const token = req.headers.get(MOM_TOKEN_HEADER) || '';

    if (!constantTimeCompare(token, momAccessToken)) {
      return Response.json({ error: 'Unauthorized: invalid token' }, { status: 401 });
    }

    const rateLimitKey = KEYS.RATE_LIMIT(token);
    const now = Date.now();
    const rateLimitData = await redis.get<{ count: number; resetTime: number }>(rateLimitKey);

    if (!rateLimitData || now > rateLimitData.resetTime) {
      await redis.set(rateLimitKey, { count: 1, resetTime: now + 60000 }, { ex: 60 });
    } else {
      if (rateLimitData.count >= 30) {
        return Response.json(
          { error: 'Too many requests. Please try again later.' },
          { status: 429 }
        );
      }
      rateLimitData.count++;
      await redis.set(rateLimitKey, rateLimitData, { ex: 60 });
    }

    let body: { type?: string; message?: string };
    try {
      body = await req.json();
    } catch {
      return Response.json({ error: 'Invalid request body' }, { status: 400 });
    }

    const validated = sendAlertSchema.safeParse({
      token,
      type: body.type,
      message: body.message,
    });

    if (!validated.success) {
      return Response.json(
        { error: validated.error.issues[0]?.message || 'Invalid input' },
        { status: 400 }
      );
    }

    const { type, message } = validated.data;

    const duplicateKey = KEYS.RATE_LIMIT(`dup:${token}:${type}`);
    const dupData = await redis.get<{ timestamp: number }>(duplicateKey);

    if (dupData && now - dupData.timestamp < DUPLICATE_WINDOW_MS) {
      return Response.json(
        { error: 'Duplicate alert detected. Please wait before sending again.' },
        { status: 409 }
      );
    }

    await redis.set(duplicateKey, { timestamp: now }, { ex: 60 });

    const alertId = generateSessionId();
    const createdAt = utcNow();

    const alert = {
      id: alertId,
      type,
      message,
      status: 'PENDING',
      created_at: createdAt,
      acknowledged_at: null,
      resolved_at: null,
      response: null,
      response_message: null,
    };

    await redis.set(KEYS.ALERT(alertId), alert);

    await redis.zadd(KEYS.ALERTS_SET, { score: now, member: alertId });

    await redis.set(KEYS.LATEST_ALERT, alertId);

    await redis.rpush(KEYS.EVENTS(alertId), {
      event_type: 'alert_created',
      event_message: `Alert of type ${type} created`,
      created_at: createdAt,
    });

    const alertsCount = await redis.zcard(KEYS.ALERTS_SET);
    if (alertsCount > MAX_ALERTS) {
      const oldest = await redis.zrange<string[]>(KEYS.ALERTS_SET, 0, 0);
      if (oldest.length > 0) {
        const oldestId = oldest[0];
        await redis.zrem(KEYS.ALERTS_SET, oldestId);
        await redis.del(KEYS.ALERT(oldestId));
        await redis.del(KEYS.EVENTS(oldestId));
      }
    }

    return Response.json({
      alertId,
      status: 'PENDING',
      message: 'Alert sent successfully',
    });
  } catch (err) {
    console.error('Send alert error:', err);
    return Response.json({ error: 'Internal server error' }, { status: 500 });
  }
}

async function handleGetHistory(req: Request): Promise<Response> {
  try {
    const cookie = req.headers.get('cookie') || '';
    const match = cookie.match(/maaping_session=([^;]+)/);
    const sessionToken = match ? match[1] : null;

    if (!sessionToken) {
      return Response.json({ error: 'Unauthorized: no session token' }, { status: 401 });
    }

    const { unsealSession } = await import('./_lib/session');
    const session = await unsealSession(sessionToken);

    if (!session || !session.authenticated) {
      return Response.json({ error: 'Unauthorized: invalid session' }, { status: 401 });
    }

    const url = new URL(req.url);
    const page = parseInt(url.searchParams.get('page') || '1', 10);
    const limit = Math.min(parseInt(url.searchParams.get('limit') || '50', 10), 100);
    const filter = url.searchParams.get('filter') || 'all';

    const alertIds = await redis.zrange<string[]>(KEYS.ALERTS_SET, 0, -1, { rev: true });

    const alertResults = await Promise.all(
      alertIds.map(async (id) => {
        const data = await redis.get<unknown>(KEYS.ALERT(id));
        return isAlertData(data) ? data : null;
      })
    );

    const alerts = alertResults.filter((a): a is AlertData => isAlertData(a));

    let filtered = [...alerts];

    if (filter === 'unacknowledged') {
      filtered = filtered.filter((a) => a.status === 'PENDING');
    } else if (filter === 'acknowledged') {
      filtered = filtered.filter((a) => a.status === 'ACKNOWLEDGED' || a.status === 'RESPONDING');
    } else if (filter === 'resolved') {
      filtered = filtered.filter((a) => a.status === 'RESOLVED');
    }

    const offset = (page - 1) * limit;
    const paginated = filtered.slice(offset, offset + limit);

    return Response.json({
      alerts: paginated,
      total: filtered.length,
      page,
      limit,
      hasMore: offset + limit < filtered.length,
    });
  } catch (err) {
    console.error('Get history error:', err);
    return Response.json({ error: 'Internal server error' }, { status: 500 });
  }
}
