'use client';

import { useMutation, useQueryClient } from '@tanstack/react-query';

import { authKeys } from '@/constants/query-keys';
import { authService } from '@/services/api/auth.service';

export function useLogin() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (payload: { email: string; password: string }) => authService.login(payload),
    onSuccess: async () => {
      await queryClient.invalidateQueries({ queryKey: authKeys.me() });
    },
  });
}
