import { auth } from './firebase';

export interface AiHealthStatus {
  available: boolean;
  reason?: string;
}

export type AiPostResult<T> =
  | { ok: true; status: number; data: T }
  | { ok: false; status: number; error: string };

const HEALTH_TIMEOUT_MS = 10_000;
const POST_TIMEOUT_MS = 25_000;

async function fetchWithTimeout(
  url: string,
  options: RequestInit,
  timeoutMs: number,
): Promise<Response> {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), timeoutMs);
  try {
    return await fetch(url, { ...options, signal: controller.signal });
  } finally {
    clearTimeout(timer);
  }
}

function formatStatusError(status: number, fallbackText: string): string {
  if (status === 401) {
    return 'Please sign in to your study account to use AI features.';
  }
  if (status === 429) {
    return 'Too many AI requests right now. Please wait a moment and try again.';
  }
  if (status === 404) {
    return 'AI endpoint was not found (404). Please redeploy the site or check API routing.';
  }
  if (status === 502 || status === 503 || status === 504) {
    return `AI server timed out or is temporarily unavailable (${status}). Please try again.`;
  }
  return fallbackText;
}

export async function checkAiHealth(): Promise<AiHealthStatus> {
  try {
    const res = await fetchWithTimeout(
      '/api/health',
      { method: 'GET', headers: { Accept: 'application/json' } },
      HEALTH_TIMEOUT_MS,
    );

    const contentType = res.headers.get('content-type') || '';
    if (!contentType.includes('application/json')) {
      return {
        available: false,
        reason: res.ok
          ? 'AI health check returned an unexpected non-JSON response.'
          : formatStatusError(
              res.status,
              `AI health check failed (${res.status}).`,
            ),
      };
    }

    const data = (await res.json().catch(() => null)) as {
      ok?: boolean;
      configured?: boolean;
      geminiConfigured?: boolean;
      error?: string;
      message?: string;
    } | null;

    if (!res.ok) {
      return {
        available: false,
        reason:
          data?.error ||
          data?.message ||
          formatStatusError(res.status, `AI service unavailable (${res.status}).`),
      };
    }

    const configured =
      data?.geminiConfigured ?? data?.configured ?? data?.ok ?? true;

    if (!configured) {
      return {
        available: false,
        reason:
          data?.error ||
          data?.message ||
          'AI server key is not configured in this environment.',
      };
    }

    return { available: true };
  } catch (err) {
    if (err instanceof Error && err.name === 'AbortError') {
      return {
        available: false,
        reason: 'AI health check timed out. Please retry shortly.',
      };
    }
    return {
      available: false,
      reason: 'Could not reach the AI server. Check your connection and try again.',
    };
  }
}

export async function postAiJson<T>(
  path: string,
  payload: unknown,
): Promise<AiPostResult<T>> {
  try {
    const headers: Record<string, string> = {
      'Content-Type': 'application/json',
      Accept: 'application/json',
    };
    const currentUser = auth.currentUser;
    if (currentUser) {
      try {
        const idToken = await currentUser.getIdToken();
        if (idToken) {
          headers.Authorization = `Bearer ${idToken}`;
        }
      } catch {
        // Proceed without header; server will respond 401 cleanly
      }
    }

    const res = await fetchWithTimeout(
      path,
      {
        method: 'POST',
        headers,
        body: JSON.stringify(payload),
      },
      POST_TIMEOUT_MS,
    );

    const contentType = res.headers.get('content-type') || '';
    const rawText = await res.text();

    let parsed: unknown = null;
    if (rawText.trim()) {
      const looksLikeHtml =
        contentType.includes('text/html') ||
        rawText.trimStart().startsWith('<!') ||
        rawText.trimStart().startsWith('<html');

      if (!looksLikeHtml) {
        try {
          parsed = JSON.parse(rawText);
        } catch {
          return {
            ok: false,
            status: res.status || 502,
            error: formatStatusError(
              res.status,
              'The AI server returned an incomplete response. Please tap Retry.',
            ),
          };
        }
      } else {
        return {
          ok: false,
          status: res.status || 502,
          error: formatStatusError(
            res.status,
            'The AI server returned an HTML error page instead of JSON. Please tap Retry.',
          ),
        };
      }
    }

    if (!res.ok) {
      const errBody = parsed as { error?: string; message?: string } | null;
      return {
        ok: false,
        status: res.status,
        error:
          errBody?.error ||
          errBody?.message ||
          formatStatusError(
            res.status,
            `AI request failed (${res.status}). Please try again.`,
          ),
      };
    }

    if (parsed === null) {
      return {
        ok: false,
        status: res.status || 502,
        error: 'The AI server returned an empty response. Please tap Retry.',
      };
    }

    return { ok: true, status: res.status, data: parsed as T };
  } catch (err) {
    if (err instanceof Error && err.name === 'AbortError') {
      return {
        ok: false,
        status: 504,
        error: 'AI request timed out. Please tap Retry to send again.',
      };
    }
    return {
      ok: false,
      status: 0,
      error: 'Network error while contacting the AI server. Check your connection and retry.',
    };
  }
}
