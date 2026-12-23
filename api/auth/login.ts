import { generateSessionId } from '../_lib/auth';
import { isValidAdmin, getClientIp, checkLoginRateLimit, recordLoginFailure, sealSession, storeSession } from '../_lib/session';

export default async function handler(req: Request): Promise<Response> {
  if (req.method !== 'POST') {
    return Response.json({ error: 'Method not allowed' }, { status: 405 });
  }

  try {
    const body = await req.json();
    const { username, password } = body;

    if (!username || !password) {
      return Response.json({ error: 'Username and password are required' }, { status: 400 });
    }

    const ip = getClientIp(req);
    const rateLimit = await checkLoginRateLimit(ip);

    if (!rateLimit.allowed) {
      return Response.json(
        { error: `Too many login attempts. Try again in ${rateLimit.retryAfter} seconds.` },
        { status: 429 }
      );
    }

    if (!isValidAdmin(username, password)) {
      await recordLoginFailure(ip);
      return Response.json({ error: 'Invalid username or password' }, { status: 401 });
    }

    const sessionId = generateSessionId();
    const sessionData = {
      userId: sessionId,
      username,
      authenticated: true,
      createdAt: new Date().toISOString(),
    };

    const sealed = await sealSession(sessionData);
    await storeSession(sessionId, sessionData);
    const maxAge = parseInt(process.env.SESSION_DURATION_HOURS || '168', 10) * 60 * 60;
    const isProd = process.env.NODE_ENV === 'production';
    const cookieParts = ['HttpOnly'];
    if (isProd) cookieParts.push('Secure');
    cookieParts.push('SameSite=Strict', 'Path=/', `Max-Age=${maxAge}`);
    const cookie = `maaping_session=${sealed}; ${cookieParts.join('; ')}`;

    return Response.json(
      { message: 'Login successful' },
      { headers: { 'Set-Cookie': cookie } }
    );
  } catch (err) {
    console.error('Login error:', err);
    return Response.json({ error: 'Internal server error' }, { status: 500 });
  }
}
