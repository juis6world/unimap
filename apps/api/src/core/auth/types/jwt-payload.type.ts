import type { UserRole } from '@core/database/schema/enums';

export interface AccessTokenPayload {
  readonly [key: string]: unknown;
  readonly sub: string;
  readonly role: UserRole;
  readonly sid: string;
}

export interface RefreshTokenPayload {
  readonly [key: string]: unknown;
  readonly sub: string;
  readonly jti: string;
  readonly fid: string;
}
