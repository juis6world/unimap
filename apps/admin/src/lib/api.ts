import axios, { type AxiosError, type AxiosRequestConfig } from 'axios';

const API_URL = process.env.NEXT_PUBLIC_API_URL ?? 'http://localhost:3000/api';

// `/auth/me` is NOT skipped: when it 401s because the access token expired
// (but the refresh cookie is valid), refresh + retry keeps the admin signed in.
const AUTH_PATHS_SKIPPING_REFRESH = ['/auth/login', '/auth/refresh', '/auth/logout'];

type RetryableConfig = AxiosRequestConfig & { _retry?: boolean };

export const api = axios.create({
  baseURL: API_URL,
  withCredentials: true,
  headers: { Accept: 'application/json' },
});

/**
 * Single-flight refresh: concurrent 401s share one refresh call. The backend
 * rotates refresh tokens with reuse-detection, so duplicate refreshes would be
 * treated as token theft and revoke the whole session.
 */
let refreshPromise: Promise<void> | null = null;

function refreshSession(): Promise<void> {
  if (!refreshPromise) {
    refreshPromise = axios
      .post(`${API_URL}/auth/refresh`, null, { withCredentials: true })
      .then(() => undefined)
      .finally(() => {
        refreshPromise = null;
      });
  }
  return refreshPromise;
}

const REPORTED = Symbol('apiFailureReported');

/** Report final request failures to the backend audit log (fire-and-forget). */
function reportFailure(error: unknown): void {
  if (!axios.isAxiosError(error)) return;
  const tagged = error as AxiosError & { [REPORTED]?: boolean };
  if (tagged[REPORTED]) return;
  tagged[REPORTED] = true;

  const url = error.config?.url ?? '';
  if (url.includes('/client-logs')) return;

  const status = error.response?.status;
  const entry = {
    app: 'admin' as const,
    level: 'error' as const,
    message:
      status === undefined
        ? `Network/CORS failure: ${error.message}`
        : `HTTP ${status}: ${error.message}`,
    method: error.config?.method?.toUpperCase(),
    url,
    status,
    details: (error.response?.data ?? undefined) as unknown,
  };

  if (process.env.NODE_ENV === 'development') {
    console.error('[api-failure]', entry);
  }
  void axios
    .post(`${API_URL}/client-logs`, { entries: [entry] }, { withCredentials: true })
    .catch(() => undefined);
}

api.interceptors.response.use(
  (response) => response,
  async (error: AxiosError) => {
    const original = (error.config ?? {}) as RetryableConfig;
    const status = error.response?.status;
    const url = original.url ?? '';

    const shouldRefresh =
      status === 401 &&
      !original._retry &&
      url.length > 0 &&
      !AUTH_PATHS_SKIPPING_REFRESH.some((path) => url.includes(path));

    if (!shouldRefresh) {
      reportFailure(error);
      return Promise.reject(error);
    }

    original._retry = true;
    try {
      await refreshSession();
      return await api.request(original);
    } catch (refreshError) {
      reportFailure(refreshError);
      return Promise.reject(refreshError instanceof Error ? refreshError : error);
    }
  },
);
