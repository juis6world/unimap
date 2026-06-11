'use client';

import type { ReactNode } from 'react';

import { cn } from '@/lib/cn';

type MapLayoutProps = {
  /** The main interactive map canvas. Fills the viewport behind chrome. */
  canvas: ReactNode;
  /** Search pill — desktop top-left, mobile full-width sticky-top. */
  search?: ReactNode;
  /** Top-right user / avatar menu. */
  userMenu?: ReactNode;
  /** Category chips row — below search on desktop; under search on mobile. */
  chips?: ReactNode;
  /** Vertical side rail (desktop) / horizontal bottom rail (mobile). */
  sideRail?: ReactNode;
  /** Expanding tool panel anchored next to the side rail. */
  toolPanel?: ReactNode;
  /** Floor switcher (bottom-right). */
  floorSwitcher?: ReactNode;
  /** Zoom controls (bottom-right, above floor switcher). */
  zoomControls?: ReactNode;
  className?: string;
};

/**
 * MapLayout — Google-Maps-like full-bleed shell.
 * - `canvas` renders behind everything (z-0).
 * - Chrome slots are absolutely positioned with pointer-events-auto so the
 *   map underneath can still receive pan/zoom gestures around them.
 * - Mobile (< md): chips wrap, side rail is moved to a bottom horizontal bar.
 */
export function MapLayout({
  canvas,
  search,
  userMenu,
  chips,
  sideRail,
  toolPanel,
  floorSwitcher,
  zoomControls,
  className,
}: MapLayoutProps) {
  return (
    <div
      className={cn(
        'relative h-dvh w-dvw overflow-hidden bg-background text-on-surface',
        className,
      )}
    >
      <div className="absolute inset-0 z-0">{canvas}</div>

      {/* Top chrome: search + user menu (desktop & mobile) */}
      <div className="pointer-events-none absolute inset-x-0 top-0 z-20 flex flex-col gap-3 p-3 sm:p-4">
        <div className="flex w-full items-start gap-3">
          <div className="pointer-events-auto flex-1">{search}</div>
          {userMenu ? <div className="pointer-events-auto shrink-0">{userMenu}</div> : null}
        </div>
        {chips ? (
          <div className="pointer-events-auto -mx-1 [scrollbar-width:none] overflow-x-auto px-1 [&::-webkit-scrollbar]:hidden">
            {chips}
          </div>
        ) : null}
      </div>

      {/* Side rail: vertical on desktop (left middle), horizontal at bottom on mobile */}
      {sideRail ? (
        <div className="pointer-events-none absolute inset-x-0 bottom-3 z-10 flex justify-center sm:inset-x-auto sm:top-1/2 sm:bottom-auto sm:left-3 sm:-translate-y-1/2">
          <div className="pointer-events-auto">{sideRail}</div>
        </div>
      ) : null}

      {/* Tool panel: bottom sheet (mobile) / left sheet next to the rail (desktop) */}
      {toolPanel ? (
        <div className="pointer-events-none absolute inset-x-3 bottom-24 z-20 flex justify-center sm:inset-x-auto sm:top-1/2 sm:bottom-auto sm:left-24 sm:-translate-y-1/2 sm:justify-start">
          {toolPanel}
        </div>
      ) : null}

      {/* Bottom-right: zoom + floor switcher */}
      <div className="pointer-events-none absolute right-3 bottom-3 z-10 flex flex-col items-end gap-3 sm:right-4 sm:bottom-4">
        {zoomControls ? <div className="pointer-events-auto">{zoomControls}</div> : null}
        {floorSwitcher ? <div className="pointer-events-auto">{floorSwitcher}</div> : null}
      </div>
    </div>
  );
}
