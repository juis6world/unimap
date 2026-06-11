'use client';

import { useQuery } from '@tanstack/react-query';

import { historyKeys } from '@/constants/query-keys';
import { historyService } from '@/services/api/history.service';

export function useRoomSearchHistory(enabled: boolean, limit?: number) {
  return useQuery({
    queryKey: historyKeys.roomSearch(),
    queryFn: () => historyService.listRoomSearch(limit),
    enabled,
    staleTime: 30_000,
  });
}
