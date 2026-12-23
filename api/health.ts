import { redis } from '../_lib/redis';

export default async function handler(req: Request): Promise<Response> {
  if (req.method !== 'GET') {
    return Response.json({ error: 'Method not allowed' }, { status: 405 });
  }

  let redisOk = false;
  try {
    await redis.ping();
    redisOk = true;
  } catch {
    redisOk = false;
  }

  return Response.json({
    status: redisOk ? 'ok' : 'degraded',
    timestamp: new Date().toISOString(),
    service: 'maaping-api',
    redis: redisOk ? 'connected' : 'disconnected',
  });
}
