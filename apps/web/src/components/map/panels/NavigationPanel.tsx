'use client';

import { useTranslations } from 'next-intl';
import { useEffect, useState } from 'react';
import { MdBookmarkAdd, MdLayers, MdMyLocation, MdPlace, MdSwapVert } from 'react-icons/md';
import { toast } from 'sonner';

import { Button } from '@/components/common/Button';
import { IconButton } from '@/components/common/IconButton';
import { useSaveRoute } from '@/hooks/saved/useSaved';
import { useFindPath } from '@/hooks/wayfinding/useFindPath';
import { useRoomDetails } from '@/hooks/rooms/useRoomDetails';
import { cn } from '@/lib/cn';
import { useAuthStore } from '@/store/auth.store';
import { useMapStore } from '@/store/map.store';
import { useUiStore } from '@/store/ui.store';
import type { RoomSearchItem } from '@/types/api.types';

import { RoomAutocomplete } from '../RoomAutocomplete';

export function NavigationPanel() {
  const t = useTranslations('map.tools');
  const tErr = useTranslations('auth.errors');

  const buildingCode = useMapStore((s) => s.buildingCode);
  const floorNumber = useMapStore((s) => s.floorNumber);
  const setFloorNumber = useMapStore((s) => s.setFloorNumber);
  const route = useMapStore((s) => s.route);
  const setRoute = useMapStore((s) => s.setRoute);
  const clearRoute = useMapStore((s) => s.clearRoute);
  const navPrefillTo = useMapStore((s) => s.navPrefillTo);
  const setNavPrefillTo = useMapStore((s) => s.setNavPrefillTo);

  const [from, setFrom] = useState<RoomSearchItem | null>(null);
  const [to, setTo] = useState<RoomSearchItem | null>(null);

  const isAuthenticated = useAuthStore((s) => s.isAuthenticated);
  const openAuthDialog = useUiStore((s) => s.openAuthDialog);

  const findPath = useFindPath();
  const saveRoute = useSaveRoute();

  // Resolve a prefilled destination (from "Navigate here" in room details).
  const prefillQuery = useRoomDetails(buildingCode, navPrefillTo);
  useEffect(() => {
    if (navPrefillTo && prefillQuery.data) {
      setTo(prefillQuery.data);
      setNavPrefillTo(null);
    }
  }, [navPrefillTo, prefillQuery.data, setNavPrefillTo]);

  const swap = () => {
    setFrom(to);
    setTo(from);
  };

  const handleFindRoute = () => {
    if (!buildingCode || !from || !to) return;
    findPath.mutate(
      { buildingCode, from: from.codeId, to: to.codeId },
      {
        onSuccess: (result) => {
          setRoute(result);
          if (result.floorsTraversed.length > 0) {
            setFloorNumber(result.floorsTraversed[0]);
          } else {
            setFloorNumber(from.floorNumber);
          }
        },
        onError: () => toast.error(tErr('generic')),
      },
    );
  };

  const handleClear = () => {
    clearRoute();
    setFrom(null);
    setTo(null);
  };

  const handleSaveRoute = () => {
    if (!buildingCode || !route) return;
    if (!isAuthenticated) {
      openAuthDialog('signIn');
      return;
    }
    saveRoute.mutate(
      {
        buildingCode,
        fromRoomCode: route.fromRoomCode,
        toRoomCode: route.toRoomCode,
        fromLabel: from?.label ?? null,
        toLabel: to?.label ?? null,
        totalDistance: route.totalDistance,
        floorsTraversed: route.floorsTraversed,
      },
      {
        onSuccess: () => toast.success(t('routeSaved')),
        onError: () => toast.error(tErr('generic')),
      },
    );
  };

  return (
    <div className="flex flex-col gap-4">
      <div className="flex items-start gap-2">
        <div className="flex flex-1 flex-col gap-3">
          <RoomAutocomplete
            buildingCode={buildingCode}
            value={from}
            onChange={setFrom}
            label={t('from')}
            placeholder={t('fromPlaceholder')}
            leading={<MdMyLocation />}
          />
          <RoomAutocomplete
            buildingCode={buildingCode}
            value={to}
            onChange={setTo}
            label={t('to')}
            placeholder={t('toPlaceholder')}
            leading={<MdPlace />}
          />
        </div>
        <IconButton
          icon={<MdSwapVert />}
          label={t('swap')}
          onClick={swap}
          size="sm"
          className="mt-7"
        />
      </div>

      <div className="flex gap-2">
        <Button
          variant="filled"
          fullWidth
          loading={findPath.isPending}
          disabled={!from || !to}
          onClick={handleFindRoute}
        >
          {t('findRoute')}
        </Button>
        {route ? (
          <Button variant="text" onClick={handleClear}>
            {t('clear')}
          </Button>
        ) : null}
      </div>

      {route ? (
        <>
          {route.floorsTraversed.length > 0 ? (
            <div className="flex flex-col gap-2">
              <div className="flex items-center gap-1.5 text-label-medium text-on-surface-variant">
                <MdLayers aria-hidden="true" />
                {route.floorsTraversed.length > 1
                  ? t('routeAcrossFloors', { count: route.floorsTraversed.length })
                  : t('floors')}
              </div>
              <div className="flex flex-wrap gap-1.5">
                {route.floorsTraversed.map((floor, index) => (
                  <button
                    key={floor}
                    type="button"
                    onClick={() => setFloorNumber(floor)}
                    className={cn(
                      'inline-flex h-8 items-center gap-1 rounded-full px-3 text-label-large transition-colors',
                      floor === floorNumber
                        ? 'bg-primary text-on-primary'
                        : 'bg-surface-container text-on-surface hover:bg-on-surface/8',
                    )}
                  >
                    {index > 0 ? <span aria-hidden="true">→</span> : null}
                    {t('floorShort', { floor })}
                  </button>
                ))}
              </div>
              {route.floorsTraversed.length > 1 ? (
                <p className="text-body-small text-on-surface-variant">{t('multiFloorHint')}</p>
              ) : null}
            </div>
          ) : null}

          <Button
            variant="tonal"
            fullWidth
            leading={<MdBookmarkAdd />}
            loading={saveRoute.isPending}
            onClick={handleSaveRoute}
          >
            {t('saveRoute')}
          </Button>
        </>
      ) : null}
    </div>
  );
}
