'use client';

import { useQuery } from '@tanstack/react-query';

import { authKeys } from '@/constants/query-keys';
import { authService } from '@/services/api/auth.service';

export function useMe() {
  return useQuery({
    queryKey: authKeys.me(),
    queryFn: () => authService.me(),
    staleTime: 30_000,
  });
}
