import { unsealSession } from '../_lib/session';

export default async function handler(req: Request): Promise<Response> {
  if (req.method !== 'GET') {
    return Response.json({ error: 'Method not allowed' }, { status: 405 });
  }

  const cookie = req.headers.get('cookie') || '';
  const match = cookie.match(/maaping_session=([^;]+)/);
  const sessionToken = match ? match[1] : null;

  if (!sessionToken) {
    return Response.json({ authenticated: false }, { status: 401 });
  }

  const session = await unsealSession(sessionToken);

  if (!session || !session.authenticated) {
    return Response.json({ authenticated: false }, { status: 401 });
  }

  return Response.json({ authenticated: true, user: session.username });
}
