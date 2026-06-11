'use client';

import { useQuery } from '@tanstack/react-query';

import { historyKeys } from '@/constants/query-keys';
import { historyService } from '@/services/api/history.service';

export function usePathHistory(enabled: boolean, limit?: number) {
  return useQuery({
    queryKey: historyKeys.path(),
    queryFn: () => historyService.listPath(limit),
    enabled,
    staleTime: 30_000,
  });
}
