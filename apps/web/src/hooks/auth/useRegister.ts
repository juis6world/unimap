'use client';

import { useMutation } from '@tanstack/react-query';

import { authService } from '@/services/api/auth.service';

export function useRegister() {
  return useMutation({
    mutationFn: (payload: { email: string; password: string }) => authService.register(payload),
  });
}
