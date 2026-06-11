'use client';

import { useLocale, useTranslations } from 'next-intl';
import { useMemo } from 'react';
import { MdEvent } from 'react-icons/md';

import { useUpcomingEvent } from '@/hooks/events/useEvents';
import { useNow } from '@/hooks/useNow';
import { getEventStatus } from '@/lib/event-status';
import { useMapStore } from '@/store/map.store';

/**
 * Compact pill next to the profile avatar. Shows the ongoing event that ends
 * the soonest, or (when nothing is ongoing) the nearest upcoming event.
 * Hidden when there is neither. Visible to every visitor, guests included.
 */
export function UpcomingEventBadge() {
  const t = useTranslations('map.events');
  const locale = useLocale();
  const { data: event } = useUpcomingEvent();
  const openEvent = useMapStore((s) => s.openEvent);
  const now = useNow(30_000);

  const timeFmt = useMemo(
    () =>
      new Intl.DateTimeFormat(locale, {
        day: 'numeric',
        month: 'short',
        hour: '2-digit',
        minute: '2-digit',
      }),
    [locale],
  );

  if (!event) return null;

  const status = getEventStatus(event, now);
  // The backend may briefly serve a just-finished event from cache.
  if (status === 'past') return null;

  const timeLine =
    status === 'ongoing' && event.endsAt
      ? `${t('status.ongoing')} · ${t('untilTime', { time: timeFmt.format(new Date(event.endsAt)) })}`
      : timeFmt.format(new Date(event.startsAt));

  return (
    <button
      type="button"
      onClick={() => openEvent(event.id)}
      title={t('upcomingEvent')}
      aria-label={`${t('upcomingEvent')}: ${event.title}`}
      className="flex h-10 max-w-[14rem] items-center gap-2 rounded-full border border-outline-variant bg-surface-container-high px-3 text-on-surface shadow-elev-1 transition-colors hover:bg-surface-container"
    >
      <span className="relative inline-flex text-lg text-primary" aria-hidden="true">
        <MdEvent />
        {status === 'ongoing' ? (
          <span className="absolute -top-0.5 -right-0.5 h-2 w-2 rounded-full bg-tertiary" />
        ) : null}
      </span>
      <span className="hidden min-w-0 flex-col items-start leading-tight sm:flex">
        <span className="max-w-[10rem] truncate text-label-large">{event.title}</span>
        <span className="text-label-small text-on-surface-variant">{timeLine}</span>
      </span>
    </button>
  );
}
