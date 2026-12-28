export interface AiHealthStatus {
  available: boolean;
  reason?: string;
}

export async function checkAiHealth(): Promise<AiHealthStatus> {
  try {
    const res = await fetch('/api/health', { cache: 'no-store' });
    const contentType = res.headers.get('content-type') || '';
    if (!contentType.includes('application/json')) {
      return {
        available: false,
        reason:
          'AI backend routes are not reachable on this host. Curated study materials, timers, and marking guides still work normally.',
      };
    }

    const data = (await res.json()) as { ok?: boolean; geminiConfigured?: boolean };
    if (!res.ok || !data.ok) {
      return {
        available: false,
        reason: 'AI service is currently unavailable. Please try again later.',
      };
    }

    if (!data.geminiConfigured) {
      return {
        available: false,
        reason:
          'AI features are currently offline because the server Gemini key is not yet configured. All curated MCQs, flashcards, and OSCE guides remain available.',
      };
    }

    return { available: true };
  } catch {
    return {
      available: false,
      reason: 'Could not reach the AI service right now. Curated study materials remain available.',
    };
  }
}

export async function postAiJson<T extends Record<string, unknown>>(
  url: string,
  payload: Record<string, unknown>
): Promise<{ ok: true; data: T } | { ok: false; status: number; error: string }> {
  try {
    const res = await fetch(url, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(payload),
    });

    const contentType = res.headers.get('content-type') || '';
    if (!contentType.includes('application/json')) {
      return {
        ok: false,
        status: res.status,
        error:
          res.status === 404
            ? 'AI endpoint is not deployed on this host yet. Redeploy with Netlify Functions or run the Express server.'
            : 'Unexpected non-JSON response from the AI server. Please try again.',
      };
    }

    const data = (await res.json()) as T & { error?: string };
    if (!res.ok) {
      return {
        ok: false,
        status: res.status,
        error: data.error || 'The AI service could not complete this request. Please try again.',
      };
    }

    return { ok: true, data };
  } catch {
    return {
      ok: false,
      status: 0,
      error: 'Network error reaching the AI service. Please check your connection and try again.',
    };
  }
}
