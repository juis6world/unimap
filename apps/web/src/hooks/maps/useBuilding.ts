'use client';

import { useQuery } from '@tanstack/react-query';

import { mapsKeys } from '@/constants/query-keys';
import { mapsService } from '@/services/api/maps.service';

export function useBuilding(code: string | undefined | null) {
  return useQuery({
    queryKey: mapsKeys.building(code ?? ''),
    queryFn: () => mapsService.getBuilding(code as string),
    enabled: Boolean(code),
    staleTime: 60_000,
  });
}
