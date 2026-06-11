'use client';

import { useMutation, useQueryClient } from '@tanstack/react-query';

import { authKeys } from '@/constants/query-keys';
import { authService } from '@/services/api/auth.service';
import { useAuthStore } from '@/store/auth.store';

export function useLogout() {
  const queryClient = useQueryClient();
  const clearAuth = useAuthStore((s) => s.clear);
  return useMutation({
    mutationFn: () => authService.logout(),
    onSuccess: async () => {
      clearAuth();
      await queryClient.invalidateQueries({ queryKey: authKeys.me() });
    },
  });
}
