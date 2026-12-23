import { z } from 'zod';
import { redis, KEYS } from '../_lib/redis';
import { isValidTransition, getTimestampFields, utcNow } from '../_lib/auth';
import { unsealSession } from '../_lib/session';
import { isAlertData } from '../alerts';

const RESPONSE_TYPES = ['ACKNOWLEDGE', "I'M_COMING", 'CALLING_YOU_NOW', "I'VE_SEEN_THIS"] as const;

const updateAlertSchema = z.object({
  response: z.enum(RESPONSE_TYPES),
  status: z.enum(['PENDING', 'ACKNOWLEDGED', 'RESPONDING', 'RESOLVED']),
  response_message: z.string().optional(),
});

export default async function handler(req: Request): Promise<Response> {
  if (req.method !== 'PATCH') {
    return Response.json({ error: 'Method not allowed' }, { status: 405 });
  }

  try {
    const cookie = req.headers.get('cookie') || '';
    const match = cookie.match(/maaping_session=([^;]+)/);
    const sessionToken = match ? match[1] : null;

    if (!sessionToken) {
      return Response.json({ error: 'Unauthorized: no session token' }, { status: 401 });
    }

    const session = await unsealSession(sessionToken);

    if (!session || !session.authenticated) {
      return Response.json({ error: 'Unauthorized: invalid session' }, { status: 401 });
    }

    const url = new URL(req.url);
    const pathParts = url.pathname.split('/');
    const alertId = pathParts[pathParts.length - 1];

    if (!alertId || alertId === 'alerts') {
      return Response.json({ error: 'Alert ID required' }, { status: 400 });
    }

    let body: { response?: string; status?: string; response_message?: string };
    try {
      body = await req.json();
    } catch {
      return Response.json({ error: 'Invalid request body' }, { status: 400 });
    }

    const validated = updateAlertSchema.safeParse(body);

    if (!validated.success) {
      return Response.json(
        { error: validated.error.issues[0]?.message || 'Invalid input' },
        { status: 400 }
      );
    }

    const { response, status, response_message } = validated.data;

    const existingRaw = await redis.get<unknown>(KEYS.ALERT(alertId));

    if (!isAlertData(existingRaw)) {
      return Response.json({ error: 'Alert not found' }, { status: 404 });
    }

    const existing = existingRaw;

    if (!isValidTransition(existing.status, status)) {
      return Response.json(
        { error: `Cannot transition from ${existing.status} to ${status}` },
        { status: 400 }
      );
    }

    const now = utcNow();
    const timestampFields = getTimestampFields(status, now);

    const updatedAlert = {
      ...existing,
      status,
      response,
      response_message: response_message || null,
      acknowledged_at: timestampFields.acknowledged_at,
      resolved_at: timestampFields.resolved_at,
    };

    await redis.set(KEYS.ALERT(alertId), updatedAlert);

    await redis.rpush(KEYS.EVENTS(alertId), {
      event_type: 'alert_updated',
      event_message: `Alert updated: response=${response}, status=${status}`,
      created_at: now,
    });

    if (status === 'RESOLVED') {
      await redis.set(KEYS.LATEST_ALERT, '');
    }

    return Response.json({
      id: updatedAlert.id,
      status: updatedAlert.status,
      response: updatedAlert.response,
      message: 'Alert updated successfully',
    });
  } catch (err) {
    console.error('Update alert error:', err);
    return Response.json({ error: 'Internal server error' }, { status: 500 });
  }
}
