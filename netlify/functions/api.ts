import {
  handleHealth,
  handleOsceChat,
  handleQBankGenerate,
  handleTutorChat,
} from '../../server/aiHandlers.ts';

function jsonResponse(status: number, body: Record<string, unknown>): Response {
  return new Response(JSON.stringify(body), {
    status,
    headers: {
      'Content-Type': 'application/json; charset=utf-8',
      'Cache-Control': 'no-store',
    },
  });
}

export default async function handler(req: Request): Promise<Response> {
  const url = new URL(req.url);
  const pathname = url.pathname.replace(/\/+$/, '');

  if (req.method === 'GET' && (pathname === '/api/health' || pathname.endsWith('/health'))) {
    const result = handleHealth();
    return jsonResponse(result.status, result.body);
  }

  if (req.method === 'POST' && (pathname === '/api/osce/chat' || pathname.endsWith('/osce/chat'))) {
    try {
      const body = await req.json();
      const result = await handleOsceChat(body);
      return jsonResponse(result.status, result.body);
    } catch {
      return jsonResponse(400, { error: 'Invalid JSON request body.' });
    }
  }

  if (
    req.method === 'POST' &&
    (pathname === '/api/qbank/generate' || pathname.endsWith('/qbank/generate'))
  ) {
    try {
      const body = await req.json();
      const result = await handleQBankGenerate(body);
      return jsonResponse(result.status, result.body);
    } catch {
      return jsonResponse(400, { error: 'Invalid JSON request body.' });
    }
  }

  if (req.method === 'POST' && (pathname === '/api/tutor/chat' || pathname.endsWith('/tutor/chat'))) {
    try {
      const body = await req.json();
      const result = await handleTutorChat(body);
      return jsonResponse(result.status, result.body);
    } catch {
      return jsonResponse(400, { error: 'Invalid JSON request body.' });
    }
  }

  return jsonResponse(404, { error: 'API route not found.' });
}
