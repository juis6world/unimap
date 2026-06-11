'use client';

import { useQuery } from '@tanstack/react-query';

import { mapsKeys } from '@/constants/query-keys';

async function fetchFloorSvg(code: string, floor: number): Promise<string> {
  const response = await fetch(`/api/maps/${encodeURIComponent(code)}/floors/${floor}/svg`, {
    credentials: 'include',
    cache: 'no-store',
  });
  if (!response.ok) {
    throw new Error(`Failed to load floor SVG (HTTP ${response.status})`);
  }
  return response.text();
}

export function useFloorSvgText(code: string | undefined | null, floor: number | undefined | null) {
  return useQuery({
    queryKey: mapsKeys.floorSvg(code ?? '', floor ?? -1),
    queryFn: () => fetchFloorSvg(code as string, floor as number),
    enabled: Boolean(code) && typeof floor === 'number' && Number.isFinite(floor),
    staleTime: 5 * 60_000,
  });
}
