'use client';

import { useMutation, useQueryClient } from '@tanstack/react-query';

import { authKeys } from '@/constants/query-keys';
import { authService } from '@/services/api/auth.service';

export function useEnsureGuest() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: () => authService.ensureGuest(),
    onSuccess: async () => {
      await queryClient.invalidateQueries({ queryKey: authKeys.me() });
    },
  });
}
