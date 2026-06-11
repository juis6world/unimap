'use client';

import { useQuery } from '@tanstack/react-query';

import { mapsKeys } from '@/constants/query-keys';
import { mapsService } from '@/services/api/maps.service';

export function useBuildings() {
  return useQuery({
    queryKey: mapsKeys.buildings(),
    queryFn: () => mapsService.listBuildings(),
    staleTime: 5 * 60_000,
  });
}
