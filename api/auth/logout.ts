import { unsealSession } from '../_lib/session';
import { redis, KEYS } from '../_lib/redis';

export default async function handler(req: Request): Promise<Response> {
  if (req.method !== 'POST') {
    return Response.json({ error: 'Method not allowed' }, { status: 405 });
  }

  const cookie = req.headers.get('cookie') || '';
  const match = cookie.match(/maaping_session=([^;]+)/);
  const sessionToken = match ? match[1] : null;

  if (sessionToken) {
    const session = await unsealSession(sessionToken);
    if (session) {
      await redis.del(KEYS.SESSION(session.userId as string));
    }
  }

  const cookieHeader = `maaping_session=; HttpOnly; ${process.env.NODE_ENV === 'production' ? 'Secure;' : ''} SameSite=Strict; Path=/; Max-Age=0`;

  return Response.json(
    { message: 'Logged out' },
    { headers: { 'Set-Cookie': cookieHeader } }
  );
}
