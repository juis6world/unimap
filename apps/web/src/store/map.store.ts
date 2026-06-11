import { create } from 'zustand';

import { HIGHLIGHT_ORANGE } from '@/constants/map.constants';
import type { FindPathResult } from '@/types/api.types';

export type MapTool = 'saved' | 'history' | 'navigation' | 'events';

type MapState = {
  /** Currently selected building code. */
  buildingCode: string | null;
  /** Currently selected floor number (the active SVG plan). */
  floorNumber: number | null;
  /** Toggled category filters. */
  selectedCategories: string[];

  /** Expanded side-rail tool (null = collapsed). */
  activeTool: MapTool | null;
  /** Room codeIds ("33-...") currently outlined on the map. */
  highlightedRoomCodes: string[];
  /** Per-room outline color (RGB triplet). Falls back to orange when absent. */
  highlightColors: Record<string, string>;
  /** Active wayfinding route (null = none). */
  route: FindPathResult | null;
  /** One-shot prefill for the navigation "to" field (room codeId). */
  navPrefillTo: string | null;
  /** Room codeId the map should pan/zoom to once its floor SVG is ready. */
  focusRoomCode: string | null;
  /** Event whose detail should be shown in the Events panel (null = list). */
  selectedEventId: string | null;

  setBuildingCode: (code: string | null) => void;
  setFloorNumber: (floor: number | null) => void;
  toggleCategory: (category: string) => void;
  clearCategories: () => void;

  setActiveTool: (tool: MapTool | null) => void;
  setHighlightedRoomCodes: (codes: string[], colors?: Record<string, string>) => void;
  clearHighlights: () => void;
  setRoute: (route: FindPathResult | null) => void;
  clearRoute: () => void;
  setNavPrefillTo: (codeId: string | null) => void;
  setFocusRoomCode: (codeId: string | null) => void;
  setSelectedEventId: (id: string | null) => void;
  /** Open the Events tool and show a specific event's detail. */
  openEvent: (id: string) => void;
  /** Open the navigation tool with a prefilled destination room. */
  startNavigationTo: (codeId: string) => void;
  /** Highlight + focus a room, switching floor if needed. */
  focusRoom: (codeId: string, floorNumber: number, color?: string) => void;
  /**
   * Confirmed search (Enter): highlight ALL matches in their category colors —
   * like category filters do — switch to the top match's floor and zoom to it.
   */
  focusSearchResults: (
    results: Array<{ codeId: string; color?: string }>,
    floorNumber: number,
  ) => void;
  /** Highlight + focus a room, switching building and floor if needed. */
  showRoom: (buildingCode: string, codeId: string, floorNumber: number | null) => void;
};

export const useMapStore = create<MapState>((set) => ({
  buildingCode: null,
  floorNumber: null,
  selectedCategories: [],

  activeTool: null,
  highlightedRoomCodes: [],
  highlightColors: {},
  route: null,
  navPrefillTo: null,
  focusRoomCode: null,
  selectedEventId: null,

  setBuildingCode: (code) => set({ buildingCode: code }),
  setFloorNumber: (floor) => set({ floorNumber: floor }),
  toggleCategory: (category) =>
    set((state) => ({
      selectedCategories: state.selectedCategories.includes(category)
        ? state.selectedCategories.filter((value) => value !== category)
        : [...state.selectedCategories, category],
    })),
  clearCategories: () => set({ selectedCategories: [] }),

  setActiveTool: (tool) =>
    set((state) => ({ activeTool: state.activeTool === tool ? null : tool })),
  setHighlightedRoomCodes: (codes, colors) =>
    set({ highlightedRoomCodes: codes, highlightColors: colors ?? {} }),
  clearHighlights: () => set({ highlightedRoomCodes: [], highlightColors: {} }),
  setRoute: (route) => set({ route }),
  clearRoute: () => set({ route: null }),
  setNavPrefillTo: (codeId) => set({ navPrefillTo: codeId }),
  setFocusRoomCode: (codeId) => set({ focusRoomCode: codeId }),
  setSelectedEventId: (id) => set({ selectedEventId: id }),
  openEvent: (id) => set({ activeTool: 'events', selectedEventId: id }),
  startNavigationTo: (codeId) => set({ activeTool: 'navigation', navPrefillTo: codeId }),
  focusRoom: (codeId, floorNumber, color) =>
    set({
      floorNumber,
      selectedCategories: [],
      highlightedRoomCodes: [codeId],
      highlightColors: { [codeId]: color ?? HIGHLIGHT_ORANGE },
      focusRoomCode: codeId,
    }),
  focusSearchResults: (results, floorNumber) =>
    set({
      floorNumber,
      selectedCategories: [],
      highlightedRoomCodes: results.map((r) => r.codeId),
      highlightColors: Object.fromEntries(
        results.map((r) => [r.codeId, r.color ?? HIGHLIGHT_ORANGE]),
      ),
      focusRoomCode: results[0]?.codeId ?? null,
    }),
  showRoom: (buildingCode, codeId, floorNumber) =>
    set((state) => ({
      buildingCode: buildingCode || state.buildingCode,
      floorNumber: floorNumber ?? state.floorNumber,
      selectedCategories: [],
      highlightedRoomCodes: [codeId],
      highlightColors: { [codeId]: HIGHLIGHT_ORANGE },
      focusRoomCode: codeId,
    })),
}));

// Dev-only escape hatch so the store can be inspected from the browser
// console / UI tests (window.__mapStore.getState()).
if (process.env.NODE_ENV === 'development' && typeof window !== 'undefined') {
  (window as unknown as { __mapStore?: typeof useMapStore }).__mapStore = useMapStore;
}
