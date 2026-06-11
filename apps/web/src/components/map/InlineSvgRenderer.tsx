'use client';

import { useEffect, useMemo, useRef } from 'react';

import { EmptyState } from '@/components/common/EmptyState';
import { Skeleton } from '@/components/common/Skeleton';
import { useFloorSvgText } from '@/hooks/maps/useFloorSvgText';
import { cn } from '@/lib/cn';
import { sanitizeSvgMarkup } from '@/lib/svg-inline';
import { useMapStore } from '@/store/map.store';
import { useUiStore } from '@/store/ui.store';

import type { FloorRendererProps } from './FloorRenderer';
import { useMapController } from './MapControllerContext';

/** Unordered key for a pair of node ids (matches an edge's data-nodes-id). */
function pairKey(a: string, b: string): string {
  return a < b ? `${a}|${b}` : `${b}|${a}`;
}

/**
 * Inline SVG renderer — fetches the floor plan as raw text (via the Next
 * route proxy) and injects it into the DOM, then layers interaction on top:
 *  - click a room group -> open the room details dialog,
 *  - reflect `highlightedRoomCodes` (search / category) as an accent outline,
 *  - reveal the real hidden edge/node layers along the active route.
 * Edges/nodes are hidden by default via the `.unimap-floor` CSS scope.
 *
 * IMPORTANT: the SVG subtree is owned by `dangerouslySetInnerHTML`, and React
 * may re-commit that innerHTML on unrelated re-renders (replacing the whole
 * subtree and wiping imperatively applied classes). All decoration effects
 * below therefore run after EVERY render (no dependency arrays) and reconcile
 * the DOM idempotently, so any swap of the SVG heals itself on the next
 * commit. The reconciliation is a cheap loop over <100 groups.
 */
export function InlineSvgRenderer({ buildingCode, floorNumber, className }: FloorRendererProps) {
  const { data, isLoading, isError, refetch } = useFloorSvgText(buildingCode, floorNumber);
  const containerRef = useRef<HTMLDivElement>(null);

  const controller = useMapController();
  const openRoomDialog = useUiStore((s) => s.openRoomDialog);
  const highlightedRoomCodes = useMapStore((s) => s.highlightedRoomCodes);
  const highlightColors = useMapStore((s) => s.highlightColors);
  const route = useMapStore((s) => s.route);
  const focusRoomCode = useMapStore((s) => s.focusRoomCode);
  const setFocusRoomCode = useMapStore((s) => s.setFocusRoomCode);

  const sanitized = useMemo(() => (data ? sanitizeSvgMarkup(data) : null), [data]);

  // Register / unregister the live <svg> root with the controller so
  // imperative zoom-to-room can locate elements. Runs every render because the
  // svg node can be replaced by an innerHTML re-commit at any time.
  useEffect(() => {
    const root = containerRef.current?.querySelector('svg') as SVGSVGElement | null;
    controller.registerSvgRoot(root);
    return () => controller.registerSvgRoot(null);
  });

  // Delegate room clicks (listener sits on the persistent container div, so it
  // survives svg swaps; rebind only when inputs change).
  useEffect(() => {
    const container = containerRef.current;
    if (!container) return;
    const handleClick = (event: MouseEvent) => {
      const target = event.target as Element | null;
      const roomGroup = target?.closest('g[data-name="room"]');
      const codeId = roomGroup?.getAttribute('id');
      if (codeId) {
        openRoomDialog(buildingCode, codeId);
      }
    };
    container.addEventListener('click', handleClick);
    return () => container.removeEventListener('click', handleClick);
  }, [buildingCode, openRoomDialog, sanitized]);

  // Reflect highlighted rooms with a per-room accent color (orange for search,
  // category colors for filters). Runs every render; fully reconciles classes
  // so a freshly swapped svg is re-decorated immediately.
  useEffect(() => {
    const root = containerRef.current?.querySelector('svg');
    if (!root) return;
    const highlighted = new Set(highlightedRoomCodes);
    const groups = root.querySelectorAll('g[data-name="room"]');
    groups.forEach((group) => {
      const id = group.getAttribute('id');
      const isOn = Boolean(id && highlighted.has(id));
      group.classList.toggle('is-highlighted', isOn);
      const el = group as SVGElement;
      if (isOn && id) {
        el.style.setProperty('--hl-color', highlightColors[id] ?? '234 88 12');
      } else {
        el.style.removeProperty('--hl-color');
      }
    });
  });

  // Reveal the real edge/node layers that make up the active route.
  // Runs every render for the same self-healing reason as highlights.
  useEffect(() => {
    const root = containerRef.current?.querySelector('svg');
    if (!root) return;

    root
      .querySelectorAll('.is-route, .is-route-endpoint')
      .forEach((el) => el.classList.remove('is-route', 'is-route-endpoint'));

    if (!route) return;

    // Lookup edge group by its unordered node-id pair.
    const edgeByPair = new Map<string, Element>();
    root.querySelectorAll('g[data-name="edge"]').forEach((edge) => {
      const nodes = edge.getAttribute('data-nodes-id');
      if (!nodes) return;
      const parts = nodes.split(',').map((s) => s.trim());
      if (parts.length === 2) {
        edgeByPair.set(pairKey(parts[0], parts[1]), edge);
      }
    });

    const steps = route.steps;
    for (let i = 0; i < steps.length; i += 1) {
      const nodeEl = root.querySelector(`[id="${CSS.escape(steps[i].nodeId)}"]`);
      if (nodeEl?.getAttribute('data-name') === 'node') {
        nodeEl.classList.add('is-route');
      }
      if (i < steps.length - 1) {
        const edgeEl = edgeByPair.get(pairKey(steps[i].nodeId, steps[i + 1].nodeId));
        edgeEl?.classList.add('is-route');
      }
    }

    [route.fromRoomCode, route.toRoomCode].forEach((code) => {
      const roomEl = root.querySelector(`[id="${CSS.escape(code)}"]`);
      if (roomEl?.getAttribute('data-name') === 'room') {
        roomEl.classList.add('is-route-endpoint');
      }
    });
  });

  // Pan/zoom to a pending focus room once its SVG is mounted. Retries until
  // the zoom actually lands (the canvas needs a few frames to measure itself
  // after a floor change) instead of firing a single frame that no-ops.
  useEffect(() => {
    if (!focusRoomCode || !sanitized) return;
    let cancelled = false;
    let raf = 0;
    const startedAt = performance.now();
    const MAX_WAIT_MS = 3000;

    const attempt = () => {
      if (cancelled) return;
      if (controller.zoomToRoom(focusRoomCode)) {
        setFocusRoomCode(null);
        return;
      }
      if (performance.now() - startedAt > MAX_WAIT_MS) {
        setFocusRoomCode(null);
        return;
      }
      raf = window.requestAnimationFrame(attempt);
    };

    raf = window.requestAnimationFrame(attempt);
    return () => {
      cancelled = true;
      window.cancelAnimationFrame(raf);
    };
  }, [focusRoomCode, sanitized, controller, setFocusRoomCode]);

  if (isLoading) {
    return (
      <div className={cn('flex h-full w-full items-center justify-center', className)}>
        <Skeleton className="h-3/4 w-3/4" rounded="lg" />
      </div>
    );
  }

  if (isError || !sanitized) {
    return (
      <div className={cn('flex h-full w-full items-center justify-center', className)}>
        <EmptyState
          title="Could not load floor plan"
          action={
            <button
              type="button"
              onClick={() => refetch()}
              className="text-label-large text-primary hover:underline"
            >
              Retry
            </button>
          }
        />
      </div>
    );
  }

  return (
    <div
      ref={containerRef}
      data-floor={floorNumber}
      data-building={buildingCode}
      className={cn('unimap-floor [&_svg]:h-full [&_svg]:w-full [&_svg]:select-none', className)}
      dangerouslySetInnerHTML={{ __html: sanitized }}
    />
  );
}
