import { ACCESS_TOKEN_STORAGE_KEY, REFRESH_TOKEN_STORAGE_KEY } from '../constants/auth';
import { getTokenExpiresInSeconds } from '../helpers/jwt';

const API_BASE = import.meta.env.VITE_API_BASE ?? 'http://localhost:4000/api';

// Refresh this many seconds before expiry just to be safe
const REFRESH_MARGIN_S = 3 * 60; // 3m

export class ApiError extends Error {
  constructor(
    message: string,
    public readonly statusCode: number,
    public readonly code?: string,
  ) {
    super(message);
    this.name = 'ApiError';
  }
}

let refreshPromise: Promise<string | null> | null = null;

function forceLogout() {
  localStorage.removeItem(ACCESS_TOKEN_STORAGE_KEY);
  localStorage.removeItem(REFRESH_TOKEN_STORAGE_KEY);
  if (refreshTimerId) clearTimeout(refreshTimerId);
  refreshTimerId = null;
  window.location.href = '/';
}

async function tryRefresh(): Promise<string | null> {
  const refreshToken = localStorage.getItem(REFRESH_TOKEN_STORAGE_KEY);
  if (!refreshToken) {
    forceLogout();
    return null;
  }

  try {
    const res = await fetch(`${API_BASE}/auth/refresh`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ refreshToken }),
    });
    if (!res.ok) {
      forceLogout();
      return null;
    }

    const json = await res.json();
    const { accessToken, refreshToken: newRefresh } = json.data as {
      accessToken: string;
      refreshToken: string;
    };

    localStorage.setItem(ACCESS_TOKEN_STORAGE_KEY, accessToken);
    if (newRefresh) localStorage.setItem(REFRESH_TOKEN_STORAGE_KEY, newRefresh);

    scheduleProactiveRefresh(accessToken);
    return accessToken;
  } catch {
    forceLogout();
    return null;
  }
}

function getOrStartRefresh(): Promise<string | null> {
  if (!refreshPromise) {
    refreshPromise = tryRefresh().finally(() => {
      refreshPromise = null;
    });
  }
  return refreshPromise;
}

let refreshTimerId: ReturnType<typeof setTimeout> | null = null;

function scheduleProactiveRefresh(token: string) {
  if (refreshTimerId) clearTimeout(refreshTimerId);
  const expiresIn = getTokenExpiresInSeconds(token);
  if (expiresIn <= REFRESH_MARGIN_S) return; // too close to expiry, skip
  const delayMs = (expiresIn - REFRESH_MARGIN_S) * 1000;
  refreshTimerId = setTimeout(() => {
    getOrStartRefresh();
  }, delayMs);
}

export function bootTokenRefresh() {
  const token = localStorage.getItem(ACCESS_TOKEN_STORAGE_KEY);
  if (token) scheduleProactiveRefresh(token);
}

async function request<T>(url: string, options: RequestInit = {}): Promise<T> {
  const token = localStorage.getItem(ACCESS_TOKEN_STORAGE_KEY);
  const headers: Record<string, string> = {
    'Content-Type': 'application/json',
    ...((options.headers as Record<string, string>) ?? {}),
  };
  if (token) headers['Authorization'] = `Bearer ${token}`;

  let res = await fetch(`${API_BASE}${url}`, { ...options, headers });

  // Refresh token if got 401
  if (res.status === 401) {
    const newToken = await getOrStartRefresh();
    if (newToken) {
      headers['Authorization'] = `Bearer ${newToken}`;
      res = await fetch(`${API_BASE}${url}`, { ...options, headers });
    }
  }

  const json = await res.json();

  if (!res.ok) {
    throw new ApiError(json.error ?? 'Request failed', res.status, json.code);
  }
  return json.data as T;
}

export const apiClient = {
  get: <T>(url: string) => request<T>(url),
  post: <T>(url: string, body: unknown) => request<T>(url, { method: 'POST', body: JSON.stringify(body) }),
  put: <T>(url: string, body: unknown) => request<T>(url, { method: 'PUT', body: JSON.stringify(body) }),
  delete: <T>(url: string) => request<T>(url, { method: 'DELETE' }),
};
