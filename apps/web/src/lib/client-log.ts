import axios, { type AxiosError } from 'axios';

import { env } from '@/lib/env';

type ClientLogEntry = {
  app: 'web' | 'admin';
  level: 'error' | 'warn' | 'info';
  message: string;
  method?: string;
  url?: string;
  status?: number;
  details?: unknown;
};

const FLUSH_DELAY_MS = 2000;
const MAX_BATCH = 20;

let queue: ClientLogEntry[] = [];
let flushTimer: ReturnType<typeof setTimeout> | null = null;

function flush(): void {
  flushTimer = null;
  if (queue.length === 0) return;
  const entries = queue.slice(0, MAX_BATCH);
  queue = [];
  // Plain axios (not apiClient): reporting must never recurse through the
  // failure interceptor that feeds this queue.
  void axios.post(`${env.apiUrl}/client-logs`, { entries }, { withCredentials: true }).catch(() => {
    // Swallow: the audit channel must never break the app.
  });
}

function enqueue(entry: ClientLogEntry): void {
  queue.push(entry);
  if (!flushTimer) {
    flushTimer = setTimeout(flush, FLUSH_DELAY_MS);
  }
}

/**
 * Report a failed API request to the backend audit log
 * (`logs/client-YYYY-MM-DD.log`). Network/CORS failures never reach the
 * backend pipeline on their own, so this is the only trace they leave.
 */
export function reportApiFailure(app: 'web' | 'admin', error: AxiosError): void {
  const url = error.config?.url ?? '';
  if (url.includes('/client-logs')) return;

  const status = error.response?.status;
  const entry: ClientLogEntry = {
    app,
    level: 'error',
    message:
      status === undefined
        ? `Network/CORS failure: ${error.message}`
        : `HTTP ${status}: ${error.message}`,
    method: error.config?.method?.toUpperCase(),
    url,
    status,
    details: error.response?.data ?? undefined,
  };

  if (process.env.NODE_ENV === 'development') {
    // Mirror to the console so failures are visible while developing.
    console.error('[api-failure]', entry);
  }
  enqueue(entry);
}
