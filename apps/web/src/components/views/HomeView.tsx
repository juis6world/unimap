'use client';

import { useTranslations } from 'next-intl';
import { Suspense, useCallback, useEffect, useMemo, useRef } from 'react';

import { AuthDialog } from '@/components/auth/AuthDialog';
import { VerifiedToastListener } from '@/components/auth/VerifiedToastListener';
import { Button } from '@/components/common/Button';
import { EmptyState } from '@/components/common/EmptyState';
import { ErrorBoundary } from '@/components/common/ErrorBoundary';
import { Spinner } from '@/components/common/Spinner';
import { MapLayout } from '@/components/layouts/MapLayout';
import { CategoryChipsRow } from '@/components/map/CategoryChipsRow';
import { FloorSwitcher } from '@/components/map/FloorSwitcher';
import { InlineSvgRenderer } from '@/components/map/InlineSvgRenderer';
import { MapCanvas, type MapCanvasHandle } from '@/components/map/MapCanvas';
import { BuildingPicker } from '@/components/map/BuildingPicker';
import { MapControllerProvider, useMapController } from '@/components/map/MapControllerContext';
import { RoomDetailsDialog } from '@/components/map/RoomDetailsDialog';
import { SearchPill } from '@/components/map/SearchPill';
import { UpcomingEventBadge } from '@/components/map/UpcomingEventBadge';
import { SideRail } from '@/components/map/SideRail';
import { ToolPanel } from '@/components/map/ToolPanel';
import { UserAvatarMenu } from '@/components/map/UserAvatarMenu';
import { ZoomControls } from '@/components/map/ZoomControls';
import { describeCategory } from '@/constants/categories.icons';
import { useBuilding } from '@/hooks/maps/useBuilding';
import { useBuildings } from '@/hooks/maps/useBuildings';
import { useFloorGraph } from '@/hooks/maps/useFloorGraph';
import { env } from '@/lib/env';
import { useMapStore } from '@/store/map.store';
import type { GraphRoom } from '@/types/api.types';

function HomeViewInner() {
  const tMap = useTranslations('map');
  const tCommon = useTranslations('common');

  const storedBuildingCode = useMapStore((s) => s.buildingCode);
  const setBuildingCode = useMapStore((s) => s.setBuildingCode);
  const floorNumber = useMapStore((s) => s.floorNumber);
  const setFloorNumber = useMapStore((s) => s.setFloorNumber);
  const selectedCategories = useMapStore((s) => s.selectedCategories);
  const setHighlightedRoomCodes = useMapStore((s) => s.setHighlightedRoomCodes);

  const controller = useMapController();

  const buildingsQuery = useBuildings();

  const effectiveBuildingCode = useMemo<string | null>(() => {
    const list = buildingsQuery.data;
    if (!list) return null;
    const codes = new Set(list.map((b) => b.code));
    if (storedBuildingCode && codes.has(storedBuildingCode)) return storedBuildingCode;
    if (codes.has(env.defaultBuildingCode)) return env.defaultBuildingCode;
    return list[0]?.code ?? null;
  }, [buildingsQuery.data, storedBuildingCode]);

  useEffect(() => {
    if (effectiveBuildingCode && effectiveBuildingCode !== storedBuildingCode) {
      setBuildingCode(effectiveBuildingCode);
    }
  }, [effectiveBuildingCode, storedBuildingCode, setBuildingCode]);

  const buildingQuery = useBuilding(effectiveBuildingCode);

  const floors = useMemo(() => {
    const list = buildingQuery.data?.floors ?? [];
    return [...list].sort((a, b) => a.number - b.number);
  }, [buildingQuery.data?.floors]);

  useEffect(() => {
    if (floors.length === 0) return;
    const current = useMapStore.getState().floorNumber;
    if (current === null || !floors.some((f) => f.number === current)) {
      setFloorNumber(floors[0].number);
    }
  }, [floors, setFloorNumber]);

  const floorQuery = useFloorGraph(effectiveBuildingCode, floorNumber);
  const floorRooms = useMemo<GraphRoom[]>(
    () => floorQuery.data?.graph?.rooms ?? [],
    [floorQuery.data?.graph?.rooms],
  );

  // When the floor changes while categories are active, recompute the
  // highlighted rooms for the newly visible floor.
  useEffect(() => {
    if (selectedCategories.length === 0) return;
    const set = new Set(selectedCategories);
    const matches: string[] = [];
    const colors: Record<string, string> = {};
    floorRooms.forEach((room) => {
      if (room.category != null && set.has(room.category)) {
        matches.push(room.id);
        colors[room.id] = describeCategory(room.category).color;
      }
    });
    setHighlightedRoomCodes(matches, colors);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [floorNumber, floorRooms]);

  const canvasRef = useRef<MapCanvasHandle | null>(null);
  const setCanvas = useCallback(
    (handle: MapCanvasHandle | null) => {
      canvasRef.current = handle;
      controller.registerCanvas(handle);
    },
    [controller],
  );

  // Reset the pan/zoom when the floor or building changes — but never when a
  // room focus is pending (search / saved / "show on map"), so the canvas can
  // zoom straight to the target. The canvas stays mounted across floor changes
  // (no remount), which keeps the transform initialised and makes
  // zoom-to-room/highlight reliable.
  useEffect(() => {
    if (!useMapStore.getState().focusRoomCode) {
      controller.resetView();
    }
  }, [floorNumber, effectiveBuildingCode, controller]);

  const canvasContent = (() => {
    if (buildingsQuery.isLoading) {
      return (
        <div className="flex h-full w-full items-center justify-center">
          <div className="flex flex-col items-center gap-3">
            <Spinner size={32} />
            <span className="text-body-medium text-on-surface-variant">
              {tMap('building.loading')}
            </span>
          </div>
        </div>
      );
    }

    if (buildingsQuery.isError) {
      return (
        <EmptyState
          title={tMap('building.loadFailed')}
          action={
            <Button variant="tonal" onClick={() => buildingsQuery.refetch()}>
              {tCommon('retry')}
            </Button>
          }
        />
      );
    }

    if (!effectiveBuildingCode) {
      return (
        <EmptyState
          title={tMap('building.noneAvailable')}
          description={tMap('building.noneAvailableHint')}
          action={
            <Button variant="tonal" onClick={() => buildingsQuery.refetch()}>
              {tCommon('retry')}
            </Button>
          }
        />
      );
    }

    if (buildingQuery.isLoading) {
      return (
        <div className="flex h-full w-full items-center justify-center">
          <div className="flex flex-col items-center gap-3">
            <Spinner size={32} />
            <span className="text-body-medium text-on-surface-variant">
              {tMap('building.loading')}
            </span>
          </div>
        </div>
      );
    }

    if (buildingQuery.isError || !buildingQuery.data) {
      return (
        <EmptyState
          title={tMap('building.notFound', { code: effectiveBuildingCode })}
          action={
            <Button variant="tonal" onClick={() => buildingQuery.refetch()}>
              {tCommon('retry')}
            </Button>
          }
        />
      );
    }

    if (floors.length === 0) {
      return <EmptyState title={tMap('floor.noFloors')} />;
    }

    if (typeof floorNumber !== 'number') {
      return (
        <div className="flex h-full w-full items-center justify-center">
          <Spinner size={32} />
        </div>
      );
    }

    return (
      <ErrorBoundary>
        <InlineSvgRenderer
          buildingCode={effectiveBuildingCode}
          floorNumber={floorNumber}
          graph={floorQuery.data?.graph ?? undefined}
        />
      </ErrorBoundary>
    );
  })();

  return (
    <>
      <MapLayout
        canvas={<MapCanvas ref={setCanvas}>{canvasContent}</MapCanvas>}
        search={
          <div className="flex items-center gap-2">
            <BuildingPicker />
            <SearchPill floorNumber={floorNumber} />
          </div>
        }
        userMenu={
          <div className="flex items-center gap-2">
            <UpcomingEventBadge />
            <UserAvatarMenu />
          </div>
        }
        chips={<CategoryChipsRow rooms={floorRooms} />}
        sideRail={<SideRail />}
        toolPanel={<ToolPanel />}
        zoomControls={
          <ZoomControls
            onZoomIn={() => canvasRef.current?.zoomIn()}
            onZoomOut={() => canvasRef.current?.zoomOut()}
            onReset={() => {
              // Back to the pristine default: no highlights, no route, no
              // category filters, initial pan/zoom.
              const store = useMapStore.getState();
              store.clearHighlights();
              store.clearRoute();
              store.clearCategories();
              store.setFocusRoomCode(null);
              canvasRef.current?.reset();
            }}
          />
        }
        floorSwitcher={
          <FloorSwitcher
            floors={floors}
            activeFloor={floorNumber}
            onSelect={(next) => setFloorNumber(next)}
          />
        }
      />
      <AuthDialog />
      <RoomDetailsDialog />
      <Suspense fallback={null}>
        <VerifiedToastListener />
      </Suspense>
    </>
  );
}

export function HomeView() {
  return (
    <MapControllerProvider>
      <HomeViewInner />
    </MapControllerProvider>
  );
}
