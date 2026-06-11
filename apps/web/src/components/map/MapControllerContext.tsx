'use client';

import { createContext, useContext, useMemo, useRef, type ReactNode } from 'react';

import type { MapCanvasHandle } from './MapCanvas';

type MapController = {
  registerCanvas: (handle: MapCanvasHandle | null) => void;
  registerSvgRoot: (root: SVGSVGElement | null) => void;
  /**
   * Pan/zoom so the given room ("33-...") fills the viewport.
   * Returns `true` only when the canvas was ready and the target element was
   * found — callers can retry while it returns `false` (e.g. right after a
   * floor change remounts the canvas and the SVG is still mounting).
   */
  zoomToRoom: (codeId: string) => boolean;
  resetView: () => void;
};

const MapControllerCtx = createContext<MapController | null>(null);

export function MapControllerProvider({ children }: { children: ReactNode }) {
  const canvasRef = useRef<MapCanvasHandle | null>(null);
  const svgRootRef = useRef<SVGSVGElement | null>(null);

  const controller = useMemo<MapController>(
    () => ({
      registerCanvas: (handle) => {
        canvasRef.current = handle;
      },
      registerSvgRoot: (root) => {
        svgRootRef.current = root;
      },
      zoomToRoom: (codeId) => {
        const root = svgRootRef.current;
        const canvas = canvasRef.current;
        if (!root || !canvas || !canvas.isReady()) return false;
        const target = root.querySelector<SVGGraphicsElement>(`[id="${CSS.escape(codeId)}"]`);
        if (!target) return false;
        canvas.zoomToElement(target);
        return true;
      },
      resetView: () => {
        canvasRef.current?.reset();
      },
    }),
    [],
  );

  return <MapControllerCtx.Provider value={controller}>{children}</MapControllerCtx.Provider>;
}

export function useMapController(): MapController {
  const ctx = useContext(MapControllerCtx);
  if (!ctx) {
    throw new Error('useMapController must be used within a MapControllerProvider');
  }
  return ctx;
}
