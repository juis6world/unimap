import type { UserRole } from '@core/database/schema/enums';

export interface AuthenticatedContext {
  readonly kind: 'authenticated';
  readonly userId: string;
  readonly role: UserRole;
  readonly sessionId: string;
}

export interface GuestContext {
  readonly kind: 'guest';
  readonly role: 'guest';
}

export type AuthContext = AuthenticatedContext | GuestContext;
