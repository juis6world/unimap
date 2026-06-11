'use client';

import { useMutation, useQueries, useQuery, useQueryClient } from '@tanstack/react-query';
import { useEffect, useRef, useState } from 'react';
import {
  MdCheckCircle,
  MdCloudUpload,
  MdDelete,
  MdLayers,
  MdMoreVert,
  MdUploadFile,
} from 'react-icons/md';
import { toast } from 'sonner';

import { Badge, Button, Card } from '@/components/ui';
import { api } from '@/lib/api';
import { useI18n, useT, type TranslateFn } from '@/lib/i18n';
import type { Building } from '@/lib/types';

type FloorVersion = {
  id: string;
  version: number;
  sha256: string;
  bytes: number;
  nodesCount: number;
  edgesCount: number;
  roomsCount: number;
  uploadedAt: string;
  isActive: boolean;
};

type VersionsResponse = {
  floorId: string;
  floorNumber: number;
  activeAssetId: string | null;
  versions: FloorVersion[];
};

export function FloorMapsSection() {
  const qc = useQueryClient();
  const t = useT();
  const { locale } = useI18n();
  const dateFmt = new Intl.DateTimeFormat(locale === 'en' ? 'en-GB' : 'uk-UA', {
    dateStyle: 'short',
  });
  const [building, setBuilding] = useState<string>('');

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

  const detailQuery = useQuery({
    queryKey: ['admin-building', building],
    queryFn: async () => {
      const { data } = await api.get<Building>(`/admin/maps/buildings/${building}`);
      return data;
    },
    enabled: Boolean(building),
  });

  const floors = [...(detailQuery.data?.floors ?? [])].sort((a, b) => a.number - b.number);

  const versionQueries = useQueries({
    queries: floors.map((f) => ({
      queryKey: ['admin-floor-versions', building, f.number],
      queryFn: async () => {
        const { data } = await api.get<VersionsResponse>(
          `/admin/maps/buildings/${building}/floors/${f.number}/versions`,
        );
        return data;
      },
      enabled: Boolean(building),
    })),
  });

  const invalidate = () => {
    void qc.invalidateQueries({ queryKey: ['admin-buildings'] });
    void qc.invalidateQueries({ queryKey: ['admin-building'] });
    void qc.invalidateQueries({ queryKey: ['admin-floor-versions'] });
  };

  const upload = useMutation({
    mutationFn: async (file: File) => {
      const form = new FormData();
      form.append('file', file);
      const { data } = await api.post<{ buildingCode: string; floorNumber: number }>(
        '/admin/maps/floors',
        form,
      );
      return data;
    },
    onSuccess: (data) => {
      toast.success(t('maps.uploaded', { code: data.buildingCode, floor: data.floorNumber }));
      if (data.buildingCode !== building) setBuilding(data.buildingCode);
      invalidate();
    },
    onError: (error) => {
      const body = (error as { response?: { data?: { message?: string } } }).response?.data;
      toast.error(body?.message ?? t('maps.uploadFailed'));
    },
  });

  const activate = useMutation({
    mutationFn: ({ floorNumber, assetId }: { floorNumber: number; assetId: string }) =>
      api.post(`/admin/maps/buildings/${building}/floors/${floorNumber}/activate-version`, {
        assetId,
      }),
    onSuccess: () => {
      toast.success(t('maps.activated'));
      invalidate();
    },
    onError: (error) => {
      const body = (error as { response?: { data?: { message?: string } } }).response?.data;
      toast.error(body?.message ?? t('maps.activateFailed'));
    },
  });

  const deleteFloor = useMutation({
    mutationFn: (floorNumber: number) =>
      api.delete(`/admin/maps/buildings/${building}/floors/${floorNumber}`),
    onSuccess: () => {
      toast.success(t('maps.floorDeleted'));
      invalidate();
    },
    onError: (error) => {
      const body = (error as { response?: { data?: { message?: string } } }).response?.data;
      toast.error(body?.message ?? t('maps.floorDeleteFailed'));
    },
  });

  const current = buildingsQuery.data?.find((b) => b.code === building) ?? null;

  // Flatten all floors' versions into one table, like the mock-up.
  const rows = versionQueries.flatMap((q) =>
    (q.data?.versions ?? []).map((v) => ({ floorNumber: q.data!.floorNumber, ...v })),
  );
  const versionsLoading = versionQueries.some((q) => q.isLoading);

  return (
    <div className="flex flex-col gap-5">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <h1 className="text-xl font-semibold text-slate-900">{t('maps.title')}</h1>
          <p className="text-sm text-slate-500">
            {current
              ? t('maps.header', {
                  code: current.code,
                  name: current.name,
                  status: current.status === 'live' ? t('maps.statusLive') : t('maps.statusDraft'),
                })
              : t('maps.choose')}
          </p>
        </div>
        <select
          value={building}
          onChange={(e) => setBuilding(e.target.value)}
          className="rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm outline-none focus:border-blue-500"
        >
          {buildingsQuery.data?.map((b) => (
            <option key={b.code} value={b.code}>
              {b.name} (#{b.code})
            </option>
          ))}
        </select>
      </div>

      <Card>
        <h2 className="mb-3 flex items-center gap-2 text-base font-semibold text-slate-900">
          <MdUploadFile className="text-blue-700" /> {t('maps.uploadTitle')}
        </h2>
        <UploadDropzone pending={upload.isPending} onFile={(file) => upload.mutate(file)} t={t} />
      </Card>

      <Card>
        <h2 className="mb-3 flex items-center gap-2 text-base font-semibold text-slate-900">
          <MdLayers className="text-blue-700" /> {t('maps.versionsTitle')}
        </h2>
        {!building ? (
          <p className="text-sm text-slate-500">{t('maps.noBuildings')}</p>
        ) : versionsLoading || detailQuery.isLoading ? (
          <p className="text-sm text-slate-500">{t('app.loading')}</p>
        ) : rows.length === 0 ? (
          <p className="text-sm text-slate-500">{t('maps.emptyVersions')}</p>
        ) : (
          <table className="w-full text-left text-sm">
            <thead>
              <tr className="border-b border-slate-200 text-xs tracking-wide text-slate-500 uppercase">
                <th className="py-2 pr-3">{t('maps.colFloor')}</th>
                <th className="py-2 pr-3">{t('maps.colVersion')}</th>
                <th className="py-2 pr-3">{t('maps.colUploaded')}</th>
                <th className="hidden py-2 pr-3 sm:table-cell">{t('maps.colNodes')}</th>
                <th className="hidden py-2 pr-3 sm:table-cell">{t('maps.colEdges')}</th>
                <th className="hidden py-2 pr-3 sm:table-cell">{t('maps.colRooms')}</th>
                <th className="py-2 pr-3">{t('common.status')}</th>
                <th className="py-2 pr-0 text-right" aria-label={t('common.actions')} />
              </tr>
            </thead>
            <tbody>
              {rows.map((row) => (
                <tr key={row.id} className="border-b border-slate-100 hover:bg-slate-50">
                  <td className="py-2.5 pr-3">{row.floorNumber}</td>
                  <td className="py-2.5 pr-3 font-mono">v{row.version}</td>
                  <td className="py-2.5 pr-3 text-slate-500">
                    {dateFmt.format(new Date(row.uploadedAt))}
                  </td>
                  <td className="hidden py-2.5 pr-3 sm:table-cell">{row.nodesCount}</td>
                  <td className="hidden py-2.5 pr-3 sm:table-cell">{row.edgesCount}</td>
                  <td className="hidden py-2.5 pr-3 sm:table-cell">{row.roomsCount}</td>
                  <td className="py-2.5 pr-3">
                    {row.isActive ? (
                      <Badge tone="green">
                        <MdCheckCircle className="mr-1 inline" /> {t('maps.active')}
                      </Badge>
                    ) : (
                      <Badge tone="slate">{t('maps.archive')}</Badge>
                    )}
                  </td>
                  <td className="py-2.5 pr-0 text-right">
                    <RowMenu
                      t={t}
                      isActive={row.isActive}
                      onActivate={() =>
                        activate.mutate({ floorNumber: row.floorNumber, assetId: row.id })
                      }
                      onDeleteFloor={() => {
                        if (confirm(t('maps.confirmDeleteFloor', { floor: row.floorNumber }))) {
                          deleteFloor.mutate(row.floorNumber);
                        }
                      }}
                    />
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </Card>
    </div>
  );
}

function UploadDropzone({
  pending,
  onFile,
  t,
}: {
  pending: boolean;
  onFile: (file: File) => void;
  t: TranslateFn;
}) {
  const fileRef = useRef<HTMLInputElement>(null);
  const [dragOver, setDragOver] = useState(false);

  const accept = (file: File | undefined) => {
    if (!file) return;
    if (!file.name.toLowerCase().endsWith('.svg')) {
      toast.error(t('maps.dropOnlySvg'));
      return;
    }
    onFile(file);
    if (fileRef.current) fileRef.current.value = '';
  };

  return (
    <div
      onDragOver={(e) => {
        e.preventDefault();
        setDragOver(true);
      }}
      onDragLeave={() => setDragOver(false)}
      onDrop={(e) => {
        e.preventDefault();
        setDragOver(false);
        accept(e.dataTransfer.files?.[0]);
      }}
      className={`flex flex-col items-center gap-3 rounded-xl border-2 border-dashed p-8 text-center transition-colors ${
        dragOver ? 'border-blue-500 bg-blue-50' : 'border-slate-300 bg-slate-50/50'
      }`}
    >
      <MdCloudUpload className="text-4xl text-blue-600" />
      <div>
        <p className="text-sm text-slate-700">{t('maps.dropTitle')}</p>
        <p className="mt-1 text-xs text-slate-400">{t('maps.dropHint')}</p>
      </div>
      <Button disabled={pending} onClick={() => fileRef.current?.click()}>
        {pending ? t('maps.uploading') : t('maps.chooseFile')}
      </Button>
      <input
        ref={fileRef}
        type="file"
        accept=".svg,image/svg+xml"
        className="hidden"
        onChange={(e) => accept(e.target.files?.[0])}
      />
    </div>
  );
}

function RowMenu({
  isActive,
  onActivate,
  onDeleteFloor,
  t,
}: {
  isActive: boolean;
  onActivate: () => void;
  onDeleteFloor: () => void;
  t: TranslateFn;
}) {
  const [open, setOpen] = useState(false);
  const rootRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!open) return;
    const handle = (event: MouseEvent) => {
      if (!rootRef.current?.contains(event.target as Node)) setOpen(false);
    };
    document.addEventListener('mousedown', handle);
    return () => document.removeEventListener('mousedown', handle);
  }, [open]);

  return (
    <div ref={rootRef} className="relative inline-block">
      <button
        type="button"
        aria-label={t('common.actions')}
        onClick={() => setOpen((v) => !v)}
        className="inline-flex h-8 w-8 items-center justify-center rounded-full text-slate-500 transition-colors hover:bg-slate-100"
      >
        <MdMoreVert />
      </button>
      {open ? (
        <div className="absolute right-0 z-10 mt-1 w-56 rounded-lg border border-slate-200 bg-white py-1 text-left shadow-lg">
          {!isActive ? (
            <button
              type="button"
              onClick={() => {
                setOpen(false);
                onActivate();
              }}
              className="flex w-full items-center gap-2 px-3 py-2 text-sm text-slate-700 hover:bg-slate-50"
            >
              <MdCheckCircle className="text-emerald-600" /> {t('maps.activateThis')}
            </button>
          ) : null}
          <button
            type="button"
            onClick={() => {
              setOpen(false);
              onDeleteFloor();
            }}
            className="flex w-full items-center gap-2 px-3 py-2 text-sm text-red-600 hover:bg-red-50"
          >
            <MdDelete /> {t('maps.deleteFloor')}
          </button>
        </div>
      ) : null}
    </div>
  );
}
