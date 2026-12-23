import { createServer, type IncomingMessage, type ServerResponse } from 'http';
import loginHandler from './api/auth/login';
import logoutHandler from './api/auth/logout';
import sessionHandler from './api/auth/session';
import healthHandler from './api/health';
import alertsHandler from './api/alerts';
import statusHandler from './api/alerts/status';

const { default: updateAlertHandler } = await import('./api/alerts/[id].ts');

const PORT = 3000;

function parseBody(req: IncomingMessage): Promise<string> {
  return new Promise((resolve) => {
    let body = '';
    req.on('data', (chunk) => {
      body += chunk;
    });
    req.on('end', () => resolve(body));
  });
}

function toHeaders(req: IncomingMessage): Record<string, string> {
  const headers: Record<string, string> = {};
  if (req.headers) {
    for (const [key, value] of Object.entries(req.headers)) {
      if (value !== undefined) {
        headers[key] = Array.isArray(value) ? value.join(', ') : value;
      }
    }
  }
  return headers;
}

const server = createServer(async (req: IncomingMessage, res: ServerResponse) => {
  const url = new URL(req.url || '/', `http://localhost:${PORT}`);
  const body = await parseBody(req);
  const headers = toHeaders(req);

  const request = new Request(`http://localhost:${PORT}${url.pathname}${url.search}`, {
    method: req.method || 'GET',
    headers,
    body: body || undefined,
  });

  const path = url.pathname;
  const method = req.method || 'GET';
  let response: Response;

  if (path === '/api/auth/login' && method === 'POST') {
    response = await loginHandler(request);
  } else if (path === '/api/auth/logout' && method === 'POST') {
    response = await logoutHandler(request);
  } else if (path === '/api/auth/session' && method === 'GET') {
    response = await sessionHandler(request);
  } else if (path === '/api/health' && method === 'GET') {
    response = await healthHandler(request);
  } else if (path === '/api/alerts' && (method === 'POST' || method === 'GET')) {
    response = await alertsHandler(request);
  } else if (path === '/api/alerts/status' && method === 'GET') {
    response = await statusHandler(request);
  } else if (path.startsWith('/api/alerts/') && method === 'PATCH') {
    response = await updateAlertHandler(request);
  } else {
    response = new Response(JSON.stringify({ error: 'Not found' }), {
      status: 404,
      headers: { 'Content-Type': 'application/json' },
    });
  }

  const responseHeaders: Record<string, string> = {};
  response.headers.forEach((value, key) => {
    responseHeaders[key] = value;
  });

  res.writeHead(response.status, responseHeaders);
  const bodyText = await response.text();
  res.end(bodyText);
});

server.listen(PORT, () => {
  console.log(`Local API server running on http://localhost:${PORT}`);
});
