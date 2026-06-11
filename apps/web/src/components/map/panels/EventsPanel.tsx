'use client';

import { useLocale, useTranslations } from 'next-intl';
import { useEffect, useMemo, useState } from 'react';
import { MdAdd, MdArrowBack, MdDelete, MdEvent, MdMap, MdPlace } from 'react-icons/md';
import { toast } from 'sonner';

import { Button } from '@/components/common/Button';
import { EmptyState } from '@/components/common/EmptyState';
import { Spinner } from '@/components/common/Spinner';
import { RoomAutocomplete } from '@/components/map/RoomAutocomplete';
import { useCreateEvent, useDeleteEvent, useEvents } from '@/hooks/events/useEvents';
import { useNow } from '@/hooks/useNow';
import { cn } from '@/lib/cn';
import { getEventStatus, type EventStatus } from '@/lib/event-status';
import { localizeRoomLabel } from '@/lib/room-l10n';
import { useAuthStore } from '@/store/auth.store';
import { useMapStore } from '@/store/map.store';
import { useUiStore } from '@/store/ui.store';
import type { EventItem, RoomSearchItem } from '@/types/api.types';

type View = 'list' | 'create' | 'detail';

const STATUS_ORDER: EventStatus[] = ['upcoming', 'ongoing', 'past'];

export function EventsPanel() {
  const t = useTranslations('map.events');
  const tErr = useTranslations('auth.errors');
  const locale = useLocale();

  const isAuthenticated = useAuthStore((s) => s.isAuthenticated);
  const isRegistered = useAuthStore(
    (s) => s.snapshot.kind === 'authenticated' && !s.snapshot.isAnonymous,
  );
  const openAuthDialog = useUiStore((s) => s.openAuthDialog);

  const buildingCode = useMapStore((s) => s.buildingCode);
  const showRoom = useMapStore((s) => s.showRoom);
  const setActiveTool = useMapStore((s) => s.setActiveTool);
  const selectedEventId = useMapStore((s) => s.selectedEventId);
  const setSelectedEventId = useMapStore((s) => s.setSelectedEventId);

  const events = useEvents();
  const deleteEvent = useDeleteEvent();
  const now = useNow(30_000);

  const [view, setView] = useState<View>('list');
  const [statusFilter, setStatusFilter] = useState<EventStatus>('upcoming');

  // When opened from the upcoming-event badge, jump to the detail view.
  useEffect(() => {
    if (selectedEventId) setView('detail');
  }, [selectedEventId]);

  // Group + sort events by their (time-derived) status. Recomputes as `now`
  // ticks, so statuses update on their own without a manual refresh.
  const grouped = useMemo(() => {
    const buckets: Record<EventStatus, EventItem[]> = { ongoing: [], upcoming: [], past: [] };
    (events.data ?? []).forEach((event) => buckets[getEventStatus(event, now)].push(event));
    buckets.ongoing.sort((a, b) => +new Date(a.startsAt) - +new Date(b.startsAt));
    buckets.upcoming.sort((a, b) => +new Date(a.startsAt) - +new Date(b.startsAt));
    buckets.past.sort((a, b) => +new Date(b.startsAt) - +new Date(a.startsAt));
    return buckets;
  }, [events.data, now]);

  const visibleEvents = grouped[statusFilter];

  const dateFmt = useMemo(
    () =>
      new Intl.DateTimeFormat(locale, {
        day: 'numeric',
        month: 'short',
        hour: '2-digit',
        minute: '2-digit',
      }),
    [locale],
  );

  const selectedEvent = events.data?.find((e) => e.id === selectedEventId) ?? null;

  const handleShowOnMap = (event: EventItem) => {
    showRoom(event.buildingCode, event.roomCodeId, event.floorNumber);
    // Collapse the panel (this view only renders while the events tool is
    // active) so the highlighted room is actually visible on the map.
    setActiveTool('events');
  };

  if (view === 'create') {
    return (
      <CreateEventForm
        buildingCode={buildingCode}
        onCancel={() => setView('list')}
        onCreated={() => setView('list')}
      />
    );
  }

  if (view === 'detail' && selectedEvent) {
    return (
      <div className="flex flex-col gap-4">
        <button
          type="button"
          onClick={() => {
            setSelectedEventId(null);
            setView('list');
          }}
          className="inline-flex items-center gap-1 self-start text-label-large text-primary"
        >
          <MdArrowBack /> {t('back')}
        </button>
        <div>
          <div className="mb-1 flex items-center gap-2">
            <StatusBadge status={getEventStatus(selectedEvent, now)} t={t} />
            <ScopeBadge event={selectedEvent} t={t} />
          </div>
          <h3 className="text-title-large text-on-surface">{selectedEvent.title}</h3>
          <p className="mt-1 text-body-medium text-on-surface-variant">
            {dateFmt.format(new Date(selectedEvent.startsAt))}
            {selectedEvent.endsAt ? ` – ${dateFmt.format(new Date(selectedEvent.endsAt))}` : ''}
          </p>
        </div>
        {selectedEvent.description ? (
          <p className="text-body-medium whitespace-pre-line text-on-surface">
            {selectedEvent.description}
          </p>
        ) : null}
        <div className="flex items-center gap-2 rounded-2xl bg-surface-container p-3 text-body-medium text-on-surface-variant">
          <MdPlace aria-hidden="true" />
          <span>
            {localizeRoomLabel(selectedEvent.roomLabel, locale) ?? selectedEvent.roomCodeId}
          </span>
        </div>
        <Button
          variant="filled"
          fullWidth
          leading={<MdMap />}
          onClick={() => handleShowOnMap(selectedEvent)}
        >
          {t('showOnMap')}
        </Button>
        {selectedEvent.isOwner || selectedEvent.scope === 'personal' ? (
          <Button
            variant="text"
            leading={<MdDelete />}
            onClick={() =>
              deleteEvent.mutate(selectedEvent.id, {
                onSuccess: () => {
                  toast.success(t('deleted'));
                  setSelectedEventId(null);
                  setView('list');
                },
                onError: () => toast.error(tErr('generic')),
              })
            }
          >
            {t('delete')}
          </Button>
        ) : null}
      </div>
    );
  }

  return (
    <div className="flex flex-col gap-3">
      {isRegistered ? (
        <Button variant="tonal" fullWidth leading={<MdAdd />} onClick={() => setView('create')}>
          {t('createEvent')}
        </Button>
      ) : (
        <div className="flex flex-col items-center gap-2 rounded-2xl bg-surface-container p-3 text-center">
          <p className="text-body-small text-on-surface-variant">{t('signInToCreate')}</p>
          <Button
            variant="text"
            onClick={() => openAuthDialog(isAuthenticated ? 'register' : 'signIn')}
          >
            {t('signIn')}
          </Button>
        </div>
      )}

      <div className="inline-flex self-start rounded-full bg-surface-container p-1">
        {STATUS_ORDER.map((status) => (
          <button
            key={status}
            type="button"
            onClick={() => setStatusFilter(status)}
            className={cn(
              'h-8 rounded-full px-3 text-label-large transition-colors',
              statusFilter === status
                ? 'bg-primary text-on-primary'
                : 'text-on-surface-variant hover:text-on-surface',
            )}
          >
            {t(`status.${status}`)} ({grouped[status].length})
          </button>
        ))}
      </div>

      {events.isLoading ? (
        <div className="flex justify-center py-6">
          <Spinner size={24} />
        </div>
      ) : visibleEvents.length === 0 ? (
        <EmptyState icon={<MdEvent />} title={t(`emptyStatus.${statusFilter}`)} />
      ) : (
        <ul className="flex max-h-[55vh] flex-col gap-1.5 overflow-y-auto">
          {visibleEvents.map((event) => (
            <li key={event.id}>
              <button
                type="button"
                onClick={() => {
                  setSelectedEventId(event.id);
                  setView('detail');
                }}
                className="flex w-full flex-col gap-1 rounded-2xl border border-outline-variant bg-surface-container-high px-3 py-2.5 text-left transition-colors hover:bg-on-surface/4"
              >
                <div className="flex items-center justify-between gap-2">
                  <span className="min-w-0 flex-1 truncate text-body-large font-medium text-on-surface">
                    {event.title}
                  </span>
                  <div className="flex shrink-0 items-center gap-1">
                    <StatusBadge status={getEventStatus(event, now)} t={t} />
                    <ScopeBadge event={event} t={t} />
                  </div>
                </div>
                <span className="text-body-small text-on-surface-variant">
                  {dateFmt.format(new Date(event.startsAt))} ·{' '}
                  {localizeRoomLabel(event.roomLabel, locale) ?? event.roomCodeId}
                </span>
              </button>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}

const STATUS_BADGE_STYLES: Record<EventStatus, string> = {
  ongoing: 'bg-tertiary-container text-on-tertiary-container',
  upcoming: 'bg-primary-container text-on-primary-container',
  past: 'bg-surface-container-highest text-on-surface-variant',
};

function StatusBadge({
  status,
  t,
}: {
  status: EventStatus;
  t: ReturnType<typeof useTranslations>;
}) {
  return (
    <span
      className={cn(
        'inline-flex shrink-0 items-center gap-1 rounded-full px-2 py-0.5 text-label-small',
        STATUS_BADGE_STYLES[status],
      )}
    >
      {status === 'ongoing' ? (
        <span className="h-1.5 w-1.5 rounded-full bg-current" aria-hidden="true" />
      ) : null}
      {t(`status.${status}`)}
    </span>
  );
}

function ScopeBadge({ event, t }: { event: EventItem; t: ReturnType<typeof useTranslations> }) {
  const isPersonal = event.scope === 'personal';
  return (
    <span
      className={cn(
        'inline-flex shrink-0 items-center rounded-full px-2 py-0.5 text-label-small',
        isPersonal
          ? 'bg-tertiary-container text-on-tertiary-container'
          : 'bg-primary-container text-on-primary-container',
      )}
    >
      {isPersonal ? t('personal') : t('university')}
    </span>
  );
}

function CreateEventForm({
  buildingCode,
  onCancel,
  onCreated,
}: {
  buildingCode: string | null;
  onCancel: () => void;
  onCreated: () => void;
}) {
  const t = useTranslations('map.events');
  const tErr = useTranslations('auth.errors');
  const createEvent = useCreateEvent();

  const [title, setTitle] = useState('');
  const [description, setDescription] = useState('');
  const [room, setRoom] = useState<RoomSearchItem | null>(null);
  const [startsAt, setStartsAt] = useState('');
  const [endsAt, setEndsAt] = useState('');

  const canSubmit = title.trim().length > 0 && room !== null && startsAt.length > 0 && buildingCode;

  const handleSubmit = () => {
    if (!canSubmit || !room || !buildingCode) return;
    createEvent.mutate(
      {
        title: title.trim(),
        description: description.trim() || null,
        buildingCode,
        roomCodeId: room.codeId,
        floorNumber: room.floorNumber,
        roomLabel: room.label,
        startsAt: new Date(startsAt).toISOString(),
        endsAt: endsAt ? new Date(endsAt).toISOString() : null,
      },
      {
        onSuccess: () => {
          toast.success(t('created'));
          onCreated();
        },
        onError: () => toast.error(tErr('generic')),
      },
    );
  };

  const inputClass =
    'w-full rounded-xl border border-outline-variant bg-surface-container px-3 py-2 text-body-large text-on-surface outline-none focus:border-primary';

  return (
    <div className="flex flex-col gap-3">
      <button
        type="button"
        onClick={onCancel}
        className="inline-flex items-center gap-1 self-start text-label-large text-primary"
      >
        <MdArrowBack /> {t('back')}
      </button>

      <label className="flex flex-col gap-1">
        <span className="text-label-large font-medium text-on-surface">{t('fieldTitle')}</span>
        <input
          className={inputClass}
          value={title}
          onChange={(e) => setTitle(e.target.value)}
          placeholder={t('fieldTitlePlaceholder')}
        />
      </label>

      <label className="flex flex-col gap-1">
        <span className="text-label-large font-medium text-on-surface">
          {t('fieldDescription')}
        </span>
        <textarea
          className={cn(inputClass, 'min-h-20 resize-y')}
          value={description}
          onChange={(e) => setDescription(e.target.value)}
        />
      </label>

      <RoomAutocomplete
        buildingCode={buildingCode}
        value={room}
        onChange={setRoom}
        label={t('fieldRoom')}
        placeholder={t('fieldRoomPlaceholder')}
        leading={<MdPlace />}
      />

      <label className="flex flex-col gap-1">
        <span className="text-label-large font-medium text-on-surface">{t('fieldStart')}</span>
        <input
          type="datetime-local"
          className={inputClass}
          value={startsAt}
          onChange={(e) => setStartsAt(e.target.value)}
        />
      </label>

      <label className="flex flex-col gap-1">
        <span className="text-label-large font-medium text-on-surface">{t('fieldEnd')}</span>
        <input
          type="datetime-local"
          className={inputClass}
          value={endsAt}
          onChange={(e) => setEndsAt(e.target.value)}
        />
      </label>

      <Button
        variant="filled"
        fullWidth
        disabled={!canSubmit}
        loading={createEvent.isPending}
        onClick={handleSubmit}
      >
        {t('createEvent')}
      </Button>
    </div>
  );
}
