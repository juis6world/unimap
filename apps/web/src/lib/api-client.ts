import axios, { type AxiosError, type AxiosRequestConfig, type AxiosResponse } from 'axios';

import { reportApiFailure } from '@/lib/client-log';
import { env } from '@/lib/env';

const AUTH_REFRESH_PATH = '/auth/refresh';
// `/auth/me` is intentionally NOT here: when it 401s because the access token
// expired (but the refresh cookie is still valid), we want to transparently
// refresh and retry so a logged-in user is not demoted back to a guest.
const AUTH_PATHS_SKIPPING_REFRESH = ['/auth/login', '/auth/register', '/auth/refresh'];

type RetryableConfig = AxiosRequestConfig & { _retry?: boolean };

export const apiClient = axios.create({
  baseURL: env.apiUrl,
  withCredentials: true,
  headers: {
    Accept: 'application/json',
  },
});

/**
 * Single-flight refresh. Concurrent 401s share ONE refresh request instead of
 * each firing their own. This is essential: the backend rotates refresh tokens
 * with reuse-detection, so a second refresh using the already-rotated cookie
 * would be flagged as reuse and revoke the whole session family (logging the
 * user out everywhere).
 */
let refreshPromise: Promise<void> | null = null;

function refreshSession(): Promise<void> {
  if (!refreshPromise) {
    refreshPromise = axios
      .post(`${env.apiUrl}${AUTH_REFRESH_PATH}`, null, { withCredentials: true })
      .then(() => undefined)
      .finally(() => {
        refreshPromise = null;
      });
  }
  return refreshPromise;
}

const REPORTED = Symbol('apiFailureReported');

function rejectAndReport(error: unknown): Promise<never> {
  if (axios.isAxiosError(error)) {
    const tagged = error as AxiosError & { [REPORTED]?: boolean };
    if (!tagged[REPORTED]) {
      tagged[REPORTED] = true;
      reportApiFailure('web', error);
    }
  }
  return Promise.reject(error);
}

apiClient.interceptors.response.use(
  (response: AxiosResponse) => response,
  async (error: AxiosError) => {
    const original = (error.config ?? {}) as RetryableConfig;
    const status = error.response?.status;

    const shouldRefresh =
      status === 401 &&
      !original._retry &&
      Boolean(original.url) &&
      !AUTH_PATHS_SKIPPING_REFRESH.some((path) => original.url!.includes(path));

    if (!shouldRefresh) {
      return rejectAndReport(error);
    }

    original._retry = true;
    try {
      await refreshSession();
      return await apiClient.request(original);
    } catch (refreshError) {
      return rejectAndReport(refreshError);
    }
  },
);
