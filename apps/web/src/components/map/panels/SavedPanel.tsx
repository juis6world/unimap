'use client';

import { useLocale, useTranslations } from 'next-intl';
import { useState } from 'react';
import { MdBookmark, MdDelete, MdPlace, MdRoute } from 'react-icons/md';
import { toast } from 'sonner';

import { Button } from '@/components/common/Button';
import { EmptyState } from '@/components/common/EmptyState';
import { Spinner } from '@/components/common/Spinner';
import { describeCategory } from '@/constants/categories.icons';
import { localizeRoomLabel } from '@/lib/room-l10n';
import {
  useDeleteSavedRoom,
  useDeleteSavedRoute,
  useSavedRooms,
  useSavedRoutes,
} from '@/hooks/saved/useSaved';
import { useFindPath } from '@/hooks/wayfinding/useFindPath';
import { cn } from '@/lib/cn';
import { useAuthStore } from '@/store/auth.store';
import { useMapStore } from '@/store/map.store';
import { useUiStore } from '@/store/ui.store';

type Tab = 'rooms' | 'routes';

export function SavedPanel() {
  const t = useTranslations('map.tools');
  const tErr = useTranslations('auth.errors');
  const locale = useLocale();

  const isAuthenticated = useAuthStore((s) => s.isAuthenticated);
  const isRegistered = useAuthStore((s) => s.isRegistered);
  const openAuthDialog = useUiStore((s) => s.openAuthDialog);

  const buildingCode = useMapStore((s) => s.buildingCode);
  const focusRoom = useMapStore((s) => s.focusRoom);
  const setFloorNumber = useMapStore((s) => s.setFloorNumber);
  const setRoute = useMapStore((s) => s.setRoute);

  const [tab, setTab] = useState<Tab>('rooms');
  const rooms = useSavedRooms(isRegistered);
  const routes = useSavedRoutes(isRegistered);
  const deleteRoom = useDeleteSavedRoom();
  const deleteRoute = useDeleteSavedRoute();
  const findPath = useFindPath();

  if (!isRegistered) {
    return (
      <div className="flex flex-col items-center gap-4 py-6 text-center">
        <MdBookmark className="text-4xl text-on-surface-variant" aria-hidden="true" />
        <p className="text-body-medium text-on-surface-variant">{t('signInToSeeSaved')}</p>
        <Button
          variant="tonal"
          onClick={() => openAuthDialog(isAuthenticated ? 'register' : 'signIn')}
        >
          {t('signIn')}
        </Button>
      </div>
    );
  }

  const openSavedRoute = (fromRoomCode: string, toRoomCode: string) => {
    if (!buildingCode) return;
    // Replaying a saved route must not append it to the path history again.
    findPath.mutate(
      { buildingCode, from: fromRoomCode, to: toRoomCode, record: false },
      {
        onSuccess: (result) => {
          setRoute(result);
          if (result.floorsTraversed.length > 0) setFloorNumber(result.floorsTraversed[0]);
        },
        onError: () => toast.error(tErr('generic')),
      },
    );
  };

  return (
    <div className="flex flex-col gap-3">
      <div className="inline-flex self-start rounded-full bg-surface-container p-1">
        {(['rooms', 'routes'] as const).map((key) => (
          <button
            key={key}
            type="button"
            onClick={() => setTab(key)}
            className={cn(
              'h-8 rounded-full px-3 text-label-large transition-colors',
              tab === key
                ? 'bg-primary text-on-primary'
                : 'text-on-surface-variant hover:text-on-surface',
            )}
          >
            {t(key === 'rooms' ? 'savedRooms' : 'savedRoutes')}
          </button>
        ))}
      </div>

      {tab === 'rooms' ? (
        rooms.isLoading ? (
          <Loading />
        ) : (rooms.data?.length ?? 0) === 0 ? (
          <EmptyState title={t('savedRoomsEmpty')} />
        ) : (
          <ul className="flex max-h-72 flex-col gap-1 overflow-y-auto">
            {rooms.data?.map((item) => (
              <li key={item.id} className="flex items-center gap-1">
                <button
                  type="button"
                  onClick={() =>
                    focusRoom(
                      item.codeId,
                      item.floorNumber ?? 1,
                      describeCategory(item.category ?? '').color,
                    )
                  }
                  className="flex min-w-0 flex-1 items-center gap-3 rounded-xl px-3 py-2 text-left transition-colors hover:bg-on-surface/8"
                >
                  <MdPlace className="text-lg text-on-surface-variant" aria-hidden="true" />
                  <span className="min-w-0 flex-1 truncate text-body-medium text-on-surface">
                    {localizeRoomLabel(item.label, locale) ?? item.codeId}
                  </span>
                </button>
                <button
                  type="button"
                  aria-label={t('remove')}
                  onClick={() =>
                    deleteRoom.mutate(item.id, { onError: () => toast.error(tErr('generic')) })
                  }
                  className="inline-flex rounded-full p-2 text-on-surface-variant transition-colors hover:bg-on-surface/8"
                >
                  <MdDelete />
                </button>
              </li>
            ))}
          </ul>
        )
      ) : routes.isLoading ? (
        <Loading />
      ) : (routes.data?.length ?? 0) === 0 ? (
        <EmptyState title={t('savedRoutesEmpty')} />
      ) : (
        <ul className="flex max-h-72 flex-col gap-1 overflow-y-auto">
          {routes.data?.map((item) => (
            <li key={item.id} className="flex items-center gap-1">
              <button
                type="button"
                onClick={() => openSavedRoute(item.fromRoomCode, item.toRoomCode)}
                className="flex min-w-0 flex-1 items-center gap-3 rounded-xl px-3 py-2 text-left transition-colors hover:bg-on-surface/8"
              >
                <MdRoute className="text-lg text-on-surface-variant" aria-hidden="true" />
                <span className="min-w-0 flex-1 truncate text-body-medium text-on-surface">
                  {(localizeRoomLabel(item.fromLabel, locale) ?? item.fromRoomCode) +
                    ' → ' +
                    (localizeRoomLabel(item.toLabel, locale) ?? item.toRoomCode)}
                </span>
              </button>
              <button
                type="button"
                aria-label={t('remove')}
                onClick={() =>
                  deleteRoute.mutate(item.id, { onError: () => toast.error(tErr('generic')) })
                }
                className="inline-flex rounded-full p-2 text-on-surface-variant transition-colors hover:bg-on-surface/8"
              >
                <MdDelete />
              </button>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}

function Loading() {
  return (
    <div className="flex justify-center py-6">
      <Spinner size={24} />
    </div>
  );
}
