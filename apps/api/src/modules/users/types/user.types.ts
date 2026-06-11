import type { UserRole } from '@core/database/schema/enums';

export type { UserRole };

export interface User {
  id: string;
  email: string | null;
  role: UserRole;
  isAnonymous: boolean;
  emailVerifiedAt: Date | null;
  createdAt: Date;
  updatedAt: Date;
}

export interface UserWithCredentials extends User {
  passwordHash: string | null;
}
