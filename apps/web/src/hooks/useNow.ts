'use client';

import { useEffect, useState } from 'react';

/**
 * Returns the current time, re-rendering on a fixed interval so time-derived
 * values (e.g. event status) stay fresh without a manual refresh.
 *
 * @param intervalMs how often to tick (default: 30s).
 */
export function useNow(intervalMs = 30_000): number {
  const [now, setNow] = useState(() => Date.now());

  useEffect(() => {
    const id = window.setInterval(() => setNow(Date.now()), intervalMs);
    return () => window.clearInterval(id);
  }, [intervalMs]);

  return now;
}
