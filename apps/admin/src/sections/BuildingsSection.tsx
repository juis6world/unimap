'use client';

import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { useState } from 'react';
import { MdAdd, MdApartment, MdDelete, MdPublic } from 'react-icons/md';
import { toast } from 'sonner';

import { Badge, Button, Card, Field, Input } from '@/components/ui';
import { api } from '@/lib/api';
import { useT } from '@/lib/i18n';
import type { Building } from '@/lib/types';

type BuildingListItem = Building & { floorCount?: number };

export function BuildingsSection() {
  const qc = useQueryClient();
  const t = useT();
  const [selected, setSelected] = useState<string | null>(null);
  const [creating, setCreating] = useState(false);

  const buildingsQuery = useQuery({
    queryKey: ['admin-buildings'],
    queryFn: async () => {
      const { data } = await api.get<BuildingListItem[]>('/admin/maps/buildings');
      return data;
    },
  });

  const invalidate = () => {
    void qc.invalidateQueries({ queryKey: ['admin-buildings'] });
    void qc.invalidateQueries({ queryKey: ['admin-building'] });
  };

  const remove = useMutation({
    mutationFn: (code: string) => api.delete(`/admin/maps/buildings/${code}`),
    onSuccess: () => {
      toast.success(t('buildings.deleted'));
      setSelected(null);
      invalidate();
    },
    onError: () => toast.error(t('buildings.deleteFailed')),
  });

  const finalize = useMutation({
    mutationFn: (code: string) => api.post(`/admin/maps/buildings/${code}/finalize`),
    onSuccess: (res) => {
      const data = res.data as { status: string; reason?: string };
      if (data.status === 'live') {
        toast.success(t('buildings.published'));
      } else {
        toast.error(
          data.reason === 'EMPTY' ? t('buildings.rejectedEmpty') : t('buildings.rejectedGraph'),
        );
      }
      invalidate();
    },
    onError: () => toast.error(t('buildings.publishFailed')),
  });

  const list = buildingsQuery.data ?? [];
  const current = list.find((b) => b.code === selected) ?? null;

  return (
    <div className="flex flex-col gap-5">
      <div>
        <h1 className="text-xl font-semibold text-slate-900">{t('buildings.title')}</h1>
        <p className="text-sm text-slate-500">{t('buildings.subtitle')}</p>
      </div>

      <Card>
        <div className="mb-4 flex items-center justify-between">
          <h2 className="flex items-center gap-2 text-base font-semibold text-slate-900">
            <MdApartment className="text-blue-700" /> {t('buildings.all', { count: list.length })}
          </h2>
          <Button onClick={() => setCreating((v) => !v)}>
            <MdAdd /> {t('buildings.new')}
          </Button>
        </div>

        {creating ? (
          <CreateBuildingForm
            onDone={() => {
              setCreating(false);
              invalidate();
            }}
            onCancel={() => setCreating(false)}
          />
        ) : null}

        {buildingsQuery.isLoading ? (
          <p className="text-sm text-slate-500">{t('app.loading')}</p>
        ) : list.length === 0 ? (
          <p className="text-sm text-slate-500">{t('buildings.empty')}</p>
        ) : (
          <table className="w-full text-left text-sm">
            <thead>
              <tr className="border-b border-slate-200 text-xs tracking-wide text-slate-500 uppercase">
                <th className="py-2 pr-3">{t('buildings.colCode')}</th>
                <th className="py-2 pr-3">{t('buildings.colName')}</th>
                <th className="hidden py-2 pr-3 md:table-cell">{t('buildings.colAddress')}</th>
                <th className="py-2 pr-3">{t('buildings.colFloors')}</th>
                <th className="py-2 pr-3">{t('common.status')}</th>
                <th className="py-2 pr-0 text-right">{t('common.actions')}</th>
              </tr>
            </thead>
            <tbody>
              {list.map((b) => (
                <tr
                  key={b.id}
                  onClick={() => setSelected(b.code === selected ? null : b.code)}
                  className={`cursor-pointer border-b border-slate-100 transition-colors ${
                    selected === b.code ? 'bg-blue-50/60' : 'hover:bg-slate-50'
                  }`}
                >
                  <td className="py-2.5 pr-3 font-mono text-slate-700">{b.code}</td>
                  <td className="py-2.5 pr-3 font-medium text-slate-900">{b.name}</td>
                  <td className="hidden py-2.5 pr-3 text-slate-500 md:table-cell">
                    {b.address ?? '—'}
                  </td>
                  <td className="py-2.5 pr-3">{b.floorCount ?? '—'}</td>
                  <td className="py-2.5 pr-3">
                    <Badge tone={b.status === 'live' ? 'green' : 'amber'}>
                      {b.status === 'live' ? t('buildings.statusLive') : t('buildings.statusDraft')}
                    </Badge>
                  </td>
                  <td className="py-2.5 pr-0 text-right" onClick={(e) => e.stopPropagation()}>
                    <div className="inline-flex gap-1">
                      {b.status !== 'live' ? (
                        <Button
                          variant="tonal"
                          className="px-2 py-1 text-xs"
                          title={t('buildings.publish')}
                          disabled={finalize.isPending}
                          onClick={() => finalize.mutate(b.code)}
                        >
                          <MdPublic /> {t('buildings.publish')}
                        </Button>
                      ) : null}
                      <Button
                        variant="danger"
                        className="px-2 py-1 text-xs"
                        title={t('buildings.deleteTitle')}
                        disabled={remove.isPending}
                        onClick={() => {
                          if (
                            confirm(t('buildings.confirmDelete', { name: b.name, code: b.code }))
                          ) {
                            remove.mutate(b.code);
                          }
                        }}
                      >
                        <MdDelete />
                      </Button>
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </Card>

      {current ? (
        <Card>
          <EditBuildingForm key={current.id} building={current} onSaved={invalidate} />
        </Card>
      ) : null}
    </div>
  );
}

function CreateBuildingForm({ onDone, onCancel }: { onDone: () => void; onCancel: () => void }) {
  const t = useT();
  const [code, setCode] = useState('');
  const [name, setName] = useState('');
  const [address, setAddress] = useState('');

  const create = useMutation({
    mutationFn: () =>
      api.post('/admin/maps/buildings', {
        code: code.trim(),
        name: name.trim(),
        address: address.trim() || null,
      }),
    onSuccess: () => {
      toast.success(t('buildings.created'));
      onDone();
    },
    onError: (error) => {
      const status = (error as { response?: { status?: number } }).response?.status;
      toast.error(status === 409 ? t('buildings.codeExists') : t('buildings.createFailed'));
    },
  });

  const valid = code.trim().length > 0 && name.trim().length > 0;

  return (
    <div className="mb-4 rounded-xl border border-blue-200 bg-blue-50/40 p-4">
      <p className="mb-3 text-sm font-semibold text-slate-800">{t('buildings.formTitle')}</p>
      <div className="grid gap-3 sm:grid-cols-3">
        <Field label={t('buildings.fieldCode')}>
          <Input value={code} onChange={(e) => setCode(e.target.value)} placeholder="02" />
        </Field>
        <Field label={t('buildings.fieldName')}>
          <Input
            value={name}
            onChange={(e) => setName(e.target.value)}
            placeholder={t('buildings.fieldNamePlaceholder')}
          />
        </Field>
        <Field label={t('buildings.fieldAddress')}>
          <Input value={address} onChange={(e) => setAddress(e.target.value)} />
        </Field>
      </div>
      <div className="mt-3 flex gap-2">
        <Button disabled={!valid || create.isPending} onClick={() => create.mutate()}>
          {t('common.create')}
        </Button>
        <Button variant="text" onClick={onCancel}>
          {t('common.cancel')}
        </Button>
      </div>
    </div>
  );
}

function EditBuildingForm({ building, onSaved }: { building: Building; onSaved: () => void }) {
  const t = useT();
  const [name, setName] = useState(building.name);
  const [address, setAddress] = useState(building.address ?? '');

  const patch = useMutation({
    mutationFn: () =>
      api.patch(`/admin/maps/buildings/${building.code}`, {
        name: name.trim(),
        address: address.trim() || null,
      }),
    onSuccess: () => {
      toast.success(t('buildings.saved'));
      onSaved();
    },
    onError: () => toast.error(t('buildings.saveFailed')),
  });

  return (
    <div className="flex flex-col gap-4">
      <div className="flex items-center justify-between">
        <h2 className="text-base font-semibold text-slate-900">
          {t('buildings.editTitle', { name: building.name })}{' '}
          <span className="font-mono text-slate-400">#{building.code}</span>
        </h2>
        <Badge tone={building.status === 'live' ? 'green' : 'amber'}>
          {building.status === 'live' ? t('buildings.statusLive') : t('buildings.statusDraft')}
        </Badge>
      </div>
      <div className="grid gap-3 sm:grid-cols-2">
        <Field label={t('buildings.fieldName')}>
          <Input value={name} onChange={(e) => setName(e.target.value)} />
        </Field>
        <Field label={t('buildings.editAddress')}>
          <Input value={address} onChange={(e) => setAddress(e.target.value)} />
        </Field>
      </div>
      <div>
        <Button
          disabled={patch.isPending || name.trim().length === 0}
          onClick={() => patch.mutate()}
        >
          {t('buildings.saveChanges')}
        </Button>
      </div>
    </div>
  );
}
