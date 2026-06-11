import type { EventItem } from '@/types/api.types';

export type EventStatus = 'upcoming' | 'ongoing' | 'past';

/**
 * Derive an event's lifecycle status from its time window relative to `now`.
 *
 * - `upcoming`: has not started yet.
 * - `ongoing`: started and not finished (for events without an explicit end we
 *   treat the start instant as the end, so they flip straight to `past`).
 * - `past`: already finished.
 */
export function getEventStatus(
  event: Pick<EventItem, 'startsAt' | 'endsAt'>,
  now: number,
): EventStatus {
  const start = new Date(event.startsAt).getTime();
  const end = event.endsAt ? new Date(event.endsAt).getTime() : start;

  if (now < start) return 'upcoming';
  if (now > end) return 'past';
  return 'ongoing';
}
