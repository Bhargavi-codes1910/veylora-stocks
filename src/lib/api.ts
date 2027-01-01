import { auth } from './firebase';

const API_BASE = (
  (import.meta as unknown as { env: Record<string, string | undefined> }).env.VITE_API_BASE_URL ??
  'https://veylora-stocks.onrender.com'
).replace(/\/+$/, '');

export class ApiError extends Error {
  status: number;
  code: string;

  constructor(status: number, code: string, message: string) {
    super(message);
    this.status = status;
    this.code = code;
  }
}

interface ApiOptions {
  method?: 'GET' | 'POST' | 'PUT' | 'DELETE';
  body?: unknown;
  /** Attach the Firebase ID token. Defaults to true. */
  authenticated?: boolean;
  /** Overrides the default 90 second timeout. */
  timeoutMs?: number;
}

/**
 * Calls the PulseStocks AI 360 Spring backend. The Firebase ID token is attached as a Bearer token;
 * the backend verifies it. Nothing sensitive is logged. The Render free tier can take up to a
 * minute to wake up, so the timeout is generous.
 */
export async function apiFetch<T>(path: string, options: ApiOptions = {}): Promise<T> {
  const headers: Record<string, string> = { Accept: 'application/json' };
  if (options.body !== undefined) {
    headers['Content-Type'] = 'application/json';
  }
  if (options.authenticated !== false) {
    const current = auth.currentUser;
    if (!current) {
      throw new ApiError(401, 'NOT_SIGNED_IN', 'Please sign in to continue.');
    }
    headers.Authorization = `Bearer ${await current.getIdToken()}`;
  }

  const controller = new AbortController();
  const timer = window.setTimeout(() => controller.abort(), options.timeoutMs ?? 90_000);
  let response: Response;
  try {
    response = await fetch(`${API_BASE}${path}`, {
      method: options.method ?? 'GET',
      headers,
      body: options.body === undefined ? undefined : JSON.stringify(options.body),
      signal: controller.signal,
    });
  } catch {
    throw new ApiError(0, 'NETWORK', 'Could not reach the server. Please check your connection and try again.');
  } finally {
    window.clearTimeout(timer);
  }

  const text = await response.text();
  let data: unknown = null;
  if (text) {
    try {
      data = JSON.parse(text);
    } catch {
      data = null;
    }
  }
  if (!response.ok) {
    if (response.status >= 502 && response.status <= 504) {
      throw new ApiError(
        response.status,
        'SERVER_UNAVAILABLE',
        'The server is waking up or temporarily unavailable. Please wait a minute and try again.',
      );
    }
    const err = (data ?? {}) as { error?: string; message?: string };
    throw new ApiError(
      response.status,
      err.error ?? 'REQUEST_FAILED',
      err.message ?? 'The request could not be completed.',
    );
  }
  return data as T;
}
