import type { AccessTokenPayload } from '@core/auth/types/jwt-payload.type';

export const AUTH_TOKEN_VERIFIER = Symbol('AUTH_TOKEN_VERIFIER');

export interface TokenVerifier {
  verifyAccessToken(token: string): Promise<AccessTokenPayload> | AccessTokenPayload;
}
