import { redis, KEYS } from '../_lib/redis';
import { constantTimeCompare } from '../_lib/auth';

const MOM_ACCESS_TOKEN = process.env.MOM_ACCESS_TOKEN;

if (!MOM_ACCESS_TOKEN) {
  throw new Error('Missing MOM_ACCESS_TOKEN');
}

const MOM_TOKEN_HEADER = 'X-Mom-Token';

export default async function handler(req: Request): Promise<Response> {
  if (req.method !== 'GET') {
    return Response.json({ error: 'Method not allowed' }, { status: 405 });
  }

  try {
    const token = req.headers.get(MOM_TOKEN_HEADER) || '';

    if (!constantTimeCompare(token, MOM_ACCESS_TOKEN)) {
      return Response.json({ error: 'Unauthorized: invalid token' }, { status: 401 });
    }

    const latestAlertId = await redis.get<string>(KEYS.LATEST_ALERT);

    if (!latestAlertId) {
      return Response.json({
        status: 'no_alerts',
        message: 'No alerts found',
      });
    }

    const alert = await redis.get<any>(KEYS.ALERT(latestAlertId));

    if (!alert) {
      return Response.json({
        status: 'no_alerts',
        message: 'No alerts found',
      });
    }

    return Response.json({
      id: alert.id,
      type: alert.type,
      message: alert.message,
      status: alert.status,
      response: alert.response,
      response_message: alert.response_message,
      acknowledged_at: alert.acknowledged_at,
      resolved_at: alert.resolved_at,
      created_at: alert.created_at,
    });
  } catch (err) {
    console.error('Get status error:', err);
    return Response.json({ error: 'Internal server error' }, { status: 500 });
  }
}
