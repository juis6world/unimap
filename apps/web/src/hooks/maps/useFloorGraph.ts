'use client';

import { useQuery } from '@tanstack/react-query';

import { mapsKeys } from '@/constants/query-keys';
import { mapsService } from '@/services/api/maps.service';

export function useFloorGraph(code: string | undefined | null, floor: number | undefined | null) {
  return useQuery({
    queryKey: mapsKeys.floor(code ?? '', floor ?? -1),
    queryFn: () => mapsService.getFloorGraph(code as string, floor as number),
    enabled: Boolean(code) && typeof floor === 'number' && Number.isFinite(floor),
    staleTime: 60_000,
  });
}
