import { create } from 'zustand';

import type { MeResponse, UserRole } from '@/types/api.types';

type AuthSnapshot =
  | {
      kind: 'guest';
      userId: null;
      role: 'guest';
      email: null;
      isAnonymous: true;
      emailVerifiedAt: null;
    }
  | {
      kind: 'authenticated';
      userId: string;
      role: UserRole;
      email: string | null;
      isAnonymous: boolean;
      emailVerifiedAt: string | null;
    };

type AuthState = {
  snapshot: AuthSnapshot;
  isAuthenticated: boolean;
  /** Authenticated with a real (non-anonymous) account. */
  isRegistered: boolean;
  isAdmin: boolean;
  set: (snapshot: MeResponse) => void;
  clear: () => void;
};

const guestSnapshot: AuthSnapshot = {
  kind: 'guest',
  userId: null,
  role: 'guest',
  email: null,
  isAnonymous: true,
  emailVerifiedAt: null,
};

export const useAuthStore = create<AuthState>((set) => ({
  snapshot: guestSnapshot,
  isAuthenticated: false,
  isRegistered: false,
  isAdmin: false,
  set: (snapshot) =>
    set({
      snapshot,
      isAuthenticated: snapshot.kind === 'authenticated',
      isRegistered: snapshot.kind === 'authenticated' && !snapshot.isAnonymous,
      isAdmin: snapshot.kind === 'authenticated' && snapshot.role === 'admin',
    }),
  clear: () =>
    set({
      snapshot: guestSnapshot,
      isAuthenticated: false,
      isRegistered: false,
      isAdmin: false,
    }),
}));
