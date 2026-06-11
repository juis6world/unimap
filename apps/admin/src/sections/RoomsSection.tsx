'use client';

import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { useEffect, useState } from 'react';
import { toast } from 'sonner';

import { Button, Card, Field, Input } from '@/components/ui';
import { api } from '@/lib/api';
import { useT } from '@/lib/i18n';
import type { AdminRoom, Building } from '@/lib/types';

export function RoomsSection() {
  const t = useT();
  const [building, setBuilding] = useState<string>('');
  const [filter, setFilter] = useState('');
  const [selectedId, setSelectedId] = useState<string | null>(null);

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

  const rooms = (roomsQuery.data ?? []).filter((r) => {
    const q = filter.trim().toLowerCase();
    if (!q) return true;
    return (
      (r.label ?? '').toLowerCase().includes(q) ||
      r.codeId.toLowerCase().includes(q) ||
      (r.category ?? '').toLowerCase().includes(q)
    );
  });

  const selected = rooms.find((r) => r.id === selectedId) ?? null;

  return (
    <div className="grid gap-5 lg:grid-cols-[1fr_1.2fr]">
      <Card>
        <div className="mb-3 flex flex-wrap items-center gap-2">
          <h2 className="text-lg font-semibold text-slate-900">{t('rooms.title')}</h2>
          <select
            value={building}
            onChange={(e) => {
              setBuilding(e.target.value);
              setSelectedId(null);
            }}
            className="ml-auto rounded-md border border-slate-300 px-2 py-1 text-sm"
          >
            {buildingsQuery.data?.map((b) => (
              <option key={b.code} value={b.code}>
                {b.name} (#{b.code})
              </option>
            ))}
          </select>
        </div>
        <Input
          className="mb-3"
          placeholder={t('rooms.filter')}
          value={filter}
          onChange={(e) => setFilter(e.target.value)}
        />
        {roomsQuery.isLoading ? (
          <p className="text-sm text-slate-500">{t('app.loading')}</p>
        ) : (
          <ul className="flex max-h-[60vh] flex-col gap-1 overflow-y-auto">
            {rooms.map((r) => (
              <li key={r.id}>
                <button
                  onClick={() => setSelectedId(r.id)}
                  className={`flex w-full items-center justify-between gap-2 rounded-lg border px-3 py-2 text-left text-sm transition-colors ${
                    selectedId === r.id
                      ? 'border-indigo-400 bg-indigo-50'
                      : 'border-slate-200 hover:bg-slate-50'
                  }`}
                >
                  <span className="min-w-0">
                    <span className="block truncate font-medium text-slate-900">
                      {r.label ?? r.codeId}
                    </span>
                    <span className="text-xs text-slate-400">
                      {t('rooms.codeFloor', { code: r.codeId, floor: r.floorNumber })}
                    </span>
                  </span>
                </button>
              </li>
            ))}
            {rooms.length === 0 ? (
              <p className="text-sm text-slate-500">{t('rooms.empty')}</p>
            ) : null}
          </ul>
        )}
      </Card>

      <Card>
        {selected ? (
          <RoomEditor key={selected.id} room={selected} buildingCode={building} />
        ) : (
          <p className="text-sm text-slate-500">{t('rooms.selectPrompt')}</p>
        )}
      </Card>
    </div>
  );
}

function RoomEditor({ room, buildingCode }: { room: AdminRoom; buildingCode: string }) {
  const qc = useQueryClient();
  const t = useT();
  const [label, setLabel] = useState(room.label ?? '');
  const [category, setCategory] = useState(room.category ?? '');
  const [keywords, setKeywords] = useState((room.keywords ?? []).join(', '));
  const [accessible, setAccessible] = useState<boolean>(room.accessible ?? false);

  const invalidate = () => void qc.invalidateQueries({ queryKey: ['admin-rooms', buildingCode] });

  const save = useMutation({
    mutationFn: () =>
      api.patch(`/admin/rooms/${buildingCode}/${encodeURIComponent(room.codeId)}`, {
        label: label || null,
        category: category || null,
        keywords: keywords
          .split(',')
          .map((k) => k.trim())
          .filter(Boolean),
        accessible,
      }),
    onSuccess: () => {
      toast.success(t('rooms.saved'));
      invalidate();
    },
    onError: () => toast.error(t('rooms.saveFailed')),
  });

  return (
    <div className="flex flex-col gap-4">
      <div>
        <h2 className="text-lg font-semibold text-slate-900">{room.label ?? room.codeId}</h2>
        <p className="text-xs text-slate-400">
          {t('rooms.codeFloor', { code: room.codeId, floor: room.floorNumber })}
        </p>
      </div>

      <Field label={t('rooms.fieldName')}>
        <Input value={label} onChange={(e) => setLabel(e.target.value)} />
      </Field>
      <Field label={t('rooms.fieldCategory')}>
        <Input
          value={category}
          onChange={(e) => setCategory(e.target.value)}
          placeholder="classroom, lab, cafe…"
        />
      </Field>
      <Field label={t('rooms.fieldKeywords')}>
        <Input value={keywords} onChange={(e) => setKeywords(e.target.value)} />
      </Field>
      <label className="flex items-center gap-2 text-sm text-slate-700">
        <input
          type="checkbox"
          checked={accessible}
          onChange={(e) => setAccessible(e.target.checked)}
        />
        {t('rooms.accessible')}
      </label>

      <Button onClick={() => save.mutate()} disabled={save.isPending}>
        {t('rooms.saveMeta')}
      </Button>
    </div>
  );
}
