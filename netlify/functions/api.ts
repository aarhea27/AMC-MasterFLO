import {
  handleHealth,
  handleOsceChat,
  handleQBankGenerate,
  handleTutorChat,
} from '../../server/aiHandlers';
import {
  checkRateLimit,
  resolveAllowedOrigin,
  verifyFirebaseBearerToken,
} from '../../server/authGuard';

const MAX_BODY_BYTES = 262_144; // 256 KB

function buildHeaders(req: Request): Record<string, string> {
  const headers: Record<string, string> = {
    'Content-Type': 'application/json; charset=utf-8',
    'Cache-Control': 'no-store',
    Vary: 'Origin',
  };
  const allowedOrigin = resolveAllowedOrigin(
    req.headers.get('origin'),
    req.headers.get('x-forwarded-host') || req.headers.get('host')
  );
  if (allowedOrigin) {
    headers['Access-Control-Allow-Origin'] = allowedOrigin;
    headers['Access-Control-Allow-Methods'] = 'GET, POST, OPTIONS';
    headers['Access-Control-Allow-Headers'] = 'Content-Type, Authorization';
  }
  return headers;
}

function jsonResponse(req: Request, body: unknown, status = 200, extraHeaders?: Record<string, string>): Response {
  return new Response(JSON.stringify(body), {
    status,
    headers: { ...buildHeaders(req), ...(extraHeaders ?? {}) },
  });
}

async function readJsonBody(req: Request): Promise<unknown> {
  const text = await req.text();
  if (text.length > MAX_BODY_BYTES) {
    throw new Error('BODY_TOO_LARGE');
  }
  if (!text.trim()) return {};
  try {
    return JSON.parse(text);
  } catch {
    throw new Error('INVALID_JSON_BODY');
  }
}

export default async function handler(req: Request): Promise<Response> {
  try {
    if (req.method === 'OPTIONS') {
      return new Response(null, { status: 204, headers: buildHeaders(req) });
    }

    const url = new URL(req.url, 'https://localhost');
    const path = url.pathname.replace(/\/+$/, '') || '/';

    if (path === '/api/health' && req.method === 'GET') {
      const result = handleHealth();
      return jsonResponse(req, result.body, result.status);
    }

    if (req.method !== 'POST') {
      return jsonResponse(req, { error: 'Route not found.' }, 404);
    }

    const verified = await verifyFirebaseBearerToken(req.headers.get('authorization'));
    if (!verified.ok) {
      return jsonResponse(req, { error: verified.error }, verified.status);
    }

    const limit = checkRateLimit(verified.caller.uid);
    if (!limit.allowed) {
      return jsonResponse(
        req,
        {
          code: 'RATE_LIMITED',
          error: `Too many AI requests. Please wait ${limit.retryAfterSec} seconds and try again.`,
        },
        429,
        { 'Retry-After': String(limit.retryAfterSec) }
      );
    }

    let rawBody: unknown;
    try {
      rawBody = await readJsonBody(req);
    } catch (err) {
      if (err instanceof Error && err.message === 'BODY_TOO_LARGE') {
        return jsonResponse(req, { error: 'Request payload is too large.' }, 413);
      }
      return jsonResponse(req, { error: 'Invalid JSON request body.' }, 400);
    }

    if (path === '/api/osce/chat') {
      const result = await handleOsceChat(rawBody);
      return jsonResponse(req, result.body, result.status);
    }

    if (path === '/api/qbank/generate') {
      const result = await handleQBankGenerate(rawBody);
      return jsonResponse(req, result.body, result.status);
    }

    if (path === '/api/tutor/chat') {
      const result = await handleTutorChat(rawBody);
      return jsonResponse(req, result.body, result.status);
    }

    return jsonResponse(req, { error: 'Unknown API route.' }, 404);
  } catch {
    return jsonResponse(
      req,
      { error: 'An unexpected AI server error occurred. Please try again.' },
      500
    );
  }
}

export const config = {
  path: ['/api/*'],
};
