'use client';

import { useEffect, type ReactNode } from 'react';

import { useEnsureGuest } from '@/hooks/auth/useEnsureGuest';
import { useMe } from '@/hooks/auth/useMe';
import { useAuthStore } from '@/store/auth.store';

export function AuthProvider({ children }: { children: ReactNode }) {
  const { data, isSuccess, isError } = useMe();
  const ensureGuest = useEnsureGuest();
  const setSnapshot = useAuthStore((s) => s.set);

  useEffect(() => {
    if (isSuccess && data) {
      setSnapshot(data);
      if (data.kind === 'guest' && data.userId === null && !ensureGuest.isPending) {
        ensureGuest.mutate();
      }
    }
  }, [isSuccess, data, setSnapshot, ensureGuest]);

  useEffect(() => {
    if (isError && !ensureGuest.isPending && !ensureGuest.isSuccess) {
      ensureGuest.mutate();
    }
  }, [isError, ensureGuest]);

  return <>{children}</>;
}
