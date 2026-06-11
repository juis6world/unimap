/**
 * Centralized React Query keys.
 * Each domain exposes a hierarchical factory (`all` root + parameterized leaves)
 * so invalidations stay scoped and predictable.
 */

export const authKeys = {
  all: ['auth'] as const,
  me: () => [...authKeys.all, 'me'] as const,
};

export const mapsKeys = {
  all: ['maps'] as const,
  buildings: () => [...mapsKeys.all, 'buildings'] as const,
  building: (code: string) => [...mapsKeys.all, 'building', code] as const,
  floor: (code: string, floor: number) => [...mapsKeys.all, 'floor', code, floor] as const,
  floorSvg: (code: string, floor: number) => [...mapsKeys.all, 'floorSvg', code, floor] as const,
};

export const roomsKeys = {
  all: ['rooms'] as const,
  categories: () => [...roomsKeys.all, 'categories'] as const,
  search: (params: { q?: string; buildingCode?: string; category?: string[] }) =>
    [...roomsKeys.all, 'search', params] as const,
  details: (buildingCode: string, codeId: string) =>
    [...roomsKeys.all, 'details', buildingCode, codeId] as const,
};

export const wayfindingKeys = {
  all: ['wayfinding'] as const,
  path: (code: string, from: string, to: string) =>
    [...wayfindingKeys.all, 'path', code, from, to] as const,
};

export const historyKeys = {
  all: ['history'] as const,
  roomSearch: () => [...historyKeys.all, 'room-search'] as const,
  path: () => [...historyKeys.all, 'path'] as const,
};

export const savedKeys = {
  all: ['saved'] as const,
  rooms: () => [...savedKeys.all, 'rooms'] as const,
  routes: () => [...savedKeys.all, 'routes'] as const,
};

export const eventsKeys = {
  all: ['events'] as const,
  list: (buildingCode?: string) => [...eventsKeys.all, 'list', buildingCode ?? null] as const,
  upcoming: () => [...eventsKeys.all, 'upcoming'] as const,
  detail: (id: string) => [...eventsKeys.all, 'detail', id] as const,
};
