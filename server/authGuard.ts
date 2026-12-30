import crypto from 'crypto';
import fs from 'fs';
import path from 'path';

interface FirebaseCertCache {
  certs: Record<string, string>;
  expiresAt: number;
}

interface RateBucket {
  count: number;
  resetAt: number;
}

const GOOGLE_CERTS_URL =
  'https://www.googleapis.com/robot/v1/metadata/x509/securetoken@system.gserviceaccount.com';

const MAX_RATE_WINDOW_MS = 60_000;
const MAX_REQUESTS_PER_WINDOW = 30;
const MAX_RATE_BUCKETS = 5_000;

let cachedProjectId: string | null = null;
let certCache: FirebaseCertCache | null = null;
const rateBuckets = new Map<string, RateBucket>();

function getProjectId(): string {
  if (cachedProjectId) return cachedProjectId;
  const fromEnv = process.env.FIREBASE_PROJECT_ID || process.env.GOOGLE_CLOUD_PROJECT || '';
  if (fromEnv.trim()) {
    cachedProjectId = fromEnv.trim();
    return cachedProjectId;
  }
  const candidates = [
    path.resolve(process.cwd(), 'firebase-applet-config.json'),
    path.resolve(process.cwd(), '..', 'firebase-applet-config.json'),
  ];
  for (const file of candidates) {
    try {
      if (fs.existsSync(file)) {
        const parsed = JSON.parse(fs.readFileSync(file, 'utf8')) as { projectId?: string };
        if (typeof parsed.projectId === 'string' && parsed.projectId.trim()) {
          cachedProjectId = parsed.projectId.trim();
          return cachedProjectId;
        }
      }
    } catch {
      // ignore read errors
    }
  }
  return '';
}

function base64UrlToBuffer(input: string): Buffer {
  const normalized = input.replace(/-/g, '+').replace(/_/g, '/');
  const padded = normalized + '='.repeat((4 - (normalized.length % 4)) % 4);
  return Buffer.from(padded, 'base64');
}

async function fetchGoogleCerts(): Promise<Record<string, string>> {
  const now = Date.now();
  if (certCache && certCache.expiresAt > now) {
    return certCache.certs;
  }
  const res = await fetch(GOOGLE_CERTS_URL);
  if (!res.ok) {
    throw new Error('CERT_FETCH_FAILED');
  }
  const certs = (await res.json()) as Record<string, string>;
  const cacheControl = res.headers.get('cache-control') || '';
  const maxAgeMatch = cacheControl.match(/max-age=(\d+)/i);
  const ttlSec = maxAgeMatch ? Math.min(21_600, Math.max(300, Number(maxAgeMatch[1]))) : 3_600;
  certCache = { certs, expiresAt: now + ttlSec * 1000 };
  return certs;
}

export interface VerifiedCaller {
  uid: string;
  emailVerified: boolean;
}

/**
 * Verifies a Firebase Auth ID token using Google's public x509 certificates.
 * Requires no IAM roles and works identically in Express and serverless environments.
 */
export async function verifyFirebaseBearerToken(
  authHeader: string | null | undefined
): Promise<{ ok: true; caller: VerifiedCaller } | { ok: false; status: number; error: string }> {
  if (!authHeader || !authHeader.startsWith('Bearer ')) {
    return {
      ok: false,
      status: 401,
      error: 'Please sign in to your study account to use AI features.',
    };
  }
  const token = authHeader.slice('Bearer '.length).trim();
  const parts = token.split('.');
  if (parts.length !== 3) {
    return { ok: false, status: 401, error: 'Invalid authentication token.' };
  }

  const projectId = getProjectId();
  if (!projectId) {
    return { ok: false, status: 500, error: 'Server authentication project is not configured.' };
  }

  try {
    const header = JSON.parse(base64UrlToBuffer(parts[0]).toString('utf8')) as {
      alg?: string;
      kid?: string;
    };
    if (header.alg !== 'RS256' || typeof header.kid !== 'string' || !header.kid) {
      return { ok: false, status: 401, error: 'Unsupported authentication token format.' };
    }

    const certs = await fetchGoogleCerts();
    const pem = certs[header.kid];
    if (!pem) {
      certCache = null;
      const refreshed = await fetchGoogleCerts();
      if (!refreshed[header.kid]) {
        return { ok: false, status: 401, error: 'Authentication token key could not be verified.' };
      }
    }
    const certPem = (certCache?.certs ?? certs)[header.kid];
    if (!certPem) {
      return { ok: false, status: 401, error: 'Authentication token key is invalid.' };
    }

    const signingInput = `${parts[0]}.${parts[1]}`;
    const signature = base64UrlToBuffer(parts[2]);
    const verifier = crypto.createVerify('RSA-SHA256');
    verifier.update(signingInput);
    verifier.end();
    if (!verifier.verify(certPem, signature)) {
      return { ok: false, status: 401, error: 'Authentication token signature is invalid.' };
    }

    const payload = JSON.parse(base64UrlToBuffer(parts[1]).toString('utf8')) as {
      aud?: string;
      iss?: string;
      sub?: string;
      exp?: number;
      iat?: number;
      email_verified?: boolean;
    };

    const nowSec = Math.floor(Date.now() / 1000);
    const expectedIssuer = `https://securetoken.google.com/${projectId}`;

    if (
      payload.aud !== projectId ||
      payload.iss !== expectedIssuer ||
      typeof payload.sub !== 'string' ||
      payload.sub.length === 0 ||
      payload.sub.length > 128 ||
      typeof payload.exp !== 'number' ||
      payload.exp <= nowSec ||
      typeof payload.iat !== 'number' ||
      payload.iat > nowSec + 300
    ) {
      return { ok: false, status: 401, error: 'Your session expired. Please sign in again.' };
    }

    return {
      ok: true,
      caller: {
        uid: payload.sub,
        emailVerified: Boolean(payload.email_verified),
      },
    };
  } catch {
    return { ok: false, status: 401, error: 'Unable to verify your session right now.' };
  }
}

export function checkRateLimit(key: string): { allowed: true } | { allowed: false; retryAfterSec: number } {
  const now = Date.now();
  if (rateBuckets.size > MAX_RATE_BUCKETS) {
    for (const [k, bucket] of rateBuckets.entries()) {
      if (bucket.resetAt <= now) rateBuckets.delete(k);
    }
  }
  const existing = rateBuckets.get(key);
  if (!existing || existing.resetAt <= now) {
    rateBuckets.set(key, { count: 1, resetAt: now + MAX_RATE_WINDOW_MS });
    return { allowed: true };
  }
  if (existing.count >= MAX_REQUESTS_PER_WINDOW) {
    return {
      allowed: false,
      retryAfterSec: Math.max(1, Math.ceil((existing.resetAt - now) / 1000)),
    };
  }
  existing.count += 1;
  return { allowed: true };
}

export function resolveAllowedOrigin(
  originHeader: string | null | undefined,
  hostHeader: string | null | undefined
): string | null {
  if (!originHeader) return null;
  try {
    const originUrl = new URL(originHeader);
    const originHost = originUrl.host.toLowerCase();
    const requestHost = (hostHeader || '').split(',')[0].trim().toLowerCase();
    if (requestHost && originHost === requestHost) {
      return originUrl.origin;
    }
    const configured = (process.env.ALLOWED_ORIGINS || '')
      .split(',')
      .map((s) => s.trim())
      .filter(Boolean);
    if (configured.includes(originUrl.origin)) {
      return originUrl.origin;
    }
  } catch {
    return null;
  }
  return null;
}
