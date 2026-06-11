'use client';

import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { useEffect, useState } from 'react';
import { toast } from 'sonner';

import { Badge, Button, Card, Field, Input } from '@/components/ui';
import { api } from '@/lib/api';
import { useT } from '@/lib/i18n';
import type { AdminRoom, Building, EventItem } from '@/lib/types';

export function EventsSection() {
  const qc = useQueryClient();
  const t = useT();

  const eventsQuery = useQuery({
    queryKey: ['admin-events'],
    queryFn: async () => {
      const { data } = await api.get<{ items: EventItem[] }>('/admin/events');
      return data.items;
    },
  });

  const togglePublish = useMutation({
    mutationFn: ({ id, isPublished }: { id: string; isPublished: boolean }) =>
      api.patch(`/admin/events/${id}`, { isPublished }),
    onSuccess: () => {
      void qc.invalidateQueries({ queryKey: ['admin-events'] });
    },
    onError: () => toast.error(t('events.updateFailed')),
  });

  const remove = useMutation({
    mutationFn: (id: string) => api.delete(`/admin/events/${id}`),
    onSuccess: () => {
      toast.success(t('events.deleted'));
      void qc.invalidateQueries({ queryKey: ['admin-events'] });
    },
    onError: () => toast.error(t('events.deleteFailed')),
  });

  return (
    <div className="grid gap-5 lg:grid-cols-[1.2fr_1fr]">
      <Card>
        <h2 className="mb-4 text-lg font-semibold text-slate-900">{t('events.title')}</h2>
        {eventsQuery.isLoading ? (
          <p className="text-sm text-slate-500">{t('app.loading')}</p>
        ) : (
          <ul className="flex max-h-[65vh] flex-col gap-2 overflow-y-auto">
            {eventsQuery.data?.map((e) => (
              <li key={e.id} className="rounded-lg border border-slate-200 p-3 text-sm">
                <div className="flex items-center justify-between gap-2">
                  <span className="font-medium text-slate-900">{e.title}</span>
                  <div className="flex items-center gap-1">
                    <Badge tone={e.scope === 'global' ? 'indigo' : 'slate'}>{e.scope}</Badge>
                    <Badge tone={e.isPublished ? 'green' : 'amber'}>
                      {e.isPublished ? t('events.published') : t('events.draft')}
                    </Badge>
                  </div>
                </div>
                <p className="mt-1 text-xs text-slate-500">
                  {new Date(e.startsAt).toLocaleString()} · {e.roomLabel ?? e.roomCodeId} (#
                  {e.buildingCode})
                </p>
                <div className="mt-2 flex gap-2">
                  {e.scope === 'global' ? (
                    <Button
                      variant="tonal"
                      className="px-2 py-1 text-xs"
                      onClick={() =>
                        togglePublish.mutate({ id: e.id, isPublished: !e.isPublished })
                      }
                    >
                      {e.isPublished ? t('events.unpublish') : t('events.publish')}
                    </Button>
                  ) : null}
                  <Button
                    variant="danger"
                    className="px-2 py-1 text-xs"
                    onClick={() => {
                      if (confirm(t('events.confirmDelete'))) remove.mutate(e.id);
                    }}
                  >
                    {t('common.delete')}
                  </Button>
                </div>
              </li>
            ))}
            {eventsQuery.data && eventsQuery.data.length === 0 ? (
              <p className="text-sm text-slate-500">{t('events.empty')}</p>
            ) : null}
          </ul>
        )}
      </Card>

      <Card>
        <h2 className="mb-4 text-lg font-semibold text-slate-900">{t('events.new')}</h2>
        <CreateEventForm />
      </Card>
    </div>
  );
}

function CreateEventForm() {
  const qc = useQueryClient();
  const t = useT();
  const [building, setBuilding] = useState('');
  const [roomCodeId, setRoomCodeId] = useState('');
  const [title, setTitle] = useState('');
  const [description, setDescription] = useState('');
  const [startsAt, setStartsAt] = useState('');
  const [endsAt, setEndsAt] = useState('');
  const [isPublished, setIsPublished] = useState(true);

  const buildingsQuery = useQuery({
    queryKey: ['admin-buildings'],
    queryFn: async () => {
      const { data } = await api.get<Building[]>('/admin/maps/buildings');
      return data;
    },
  });

  useEffect(() => {
    if (!building && buildingsQuery.data && buildingsQuery.data.length > 0) {
      setBuilding(buildingsQuery.data[0].code);
    }
  }, [building, buildingsQuery.data]);

  const roomsQuery = useQuery({
    queryKey: ['admin-rooms', building],
    queryFn: async () => {
      const { data } = await api.get<{ items: AdminRoom[] }>(`/admin/rooms/${building}`);
      return data.items;
    },
    enabled: Boolean(building),
  });

  const create = useMutation({
    mutationFn: () => {
      const room = roomsQuery.data?.find((r) => r.codeId === roomCodeId);
      return api.post('/admin/events', {
        title,
        description: description || null,
        buildingCode: building,
        roomCodeId,
        floorNumber: room?.floorNumber ?? null,
        roomLabel: room?.label ?? null,
        startsAt: new Date(startsAt).toISOString(),
        endsAt: endsAt ? new Date(endsAt).toISOString() : null,
        isPublished,
      });
    },
    onSuccess: () => {
      toast.success(t('events.created'));
      void qc.invalidateQueries({ queryKey: ['admin-events'] });
      setTitle('');
      setDescription('');
      setStartsAt('');
      setEndsAt('');
      setRoomCodeId('');
    },
    onError: () => toast.error(t('events.createFailed')),
  });

  const canSubmit = title.trim() && building && roomCodeId && startsAt;

  return (
    <form
      className="flex flex-col gap-3"
      onSubmit={(e) => {
        e.preventDefault();
        if (canSubmit) create.mutate();
      }}
    >
      <Field label={t('events.fieldTitle')}>
        <Input value={title} onChange={(e) => setTitle(e.target.value)} required />
      </Field>
      <Field label={t('events.fieldDescription')}>
        <textarea
          className="min-h-20 w-full resize-y rounded-lg border border-slate-300 px-3 py-2 text-sm outline-none focus:border-indigo-500"
          value={description}
          onChange={(e) => setDescription(e.target.value)}
        />
      </Field>
      <Field label={t('events.fieldBuilding')}>
        <select
          value={building}
          onChange={(e) => {
            setBuilding(e.target.value);
            setRoomCodeId('');
          }}
          className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
        >
          {buildingsQuery.data?.map((b) => (
            <option key={b.code} value={b.code}>
              {b.name} (#{b.code})
            </option>
          ))}
        </select>
      </Field>
      <Field label={t('events.fieldRoom')}>
        <select
          value={roomCodeId}
          onChange={(e) => setRoomCodeId(e.target.value)}
          className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
        >
          <option value="">{t('events.chooseRoom')}</option>
          {roomsQuery.data?.map((r) => (
            <option key={r.id} value={r.codeId}>
              {t('events.roomOption', { label: r.label ?? r.codeId, floor: r.floorNumber })}
            </option>
          ))}
        </select>
      </Field>
      <div className="grid grid-cols-2 gap-3">
        <Field label={t('events.fieldStart')}>
          <Input
            type="datetime-local"
            value={startsAt}
            onChange={(e) => setStartsAt(e.target.value)}
          />
        </Field>
        <Field label={t('events.fieldEnd')}>
          <Input type="datetime-local" value={endsAt} onChange={(e) => setEndsAt(e.target.value)} />
        </Field>
      </div>
      <label className="flex items-center gap-2 text-sm text-slate-700">
        <input
          type="checkbox"
          checked={isPublished}
          onChange={(e) => setIsPublished(e.target.checked)}
        />
        {t('events.publishNow')}
      </label>
      <Button type="submit" disabled={!canSubmit || create.isPending}>
        {t('events.submit')}
      </Button>
    </form>
  );
}
