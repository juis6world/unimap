import {
  CanActivate,
  ExecutionContext,
  Inject,
  Injectable,
  Logger,
  UnauthorizedException,
} from '@nestjs/common';
import { Reflector } from '@nestjs/core';
import type { FastifyRequest } from 'fastify';
import { resolveAudience } from '@core/auth/audience';
import { ALLOW_GUEST_KEY } from '@core/auth/decorators/allow-guest.decorator';
import { IS_PUBLIC_KEY } from '@core/auth/decorators/public.decorator';
import {
  AUTH_TOKEN_VERIFIER,
  type TokenVerifier,
} from '@core/auth/contracts/token-verifier.contract';
import type { AuthContext } from '@core/auth/types/auth-context.type';
import { EnvService } from '@core/config/env.service';
import { accessTokenCookieName } from '@core/cookies/cookie.constants';

import '@core/auth/types/fastify-request.augment';

@Injectable()
export class JwtAuthGuard implements CanActivate {
  private readonly logger = new Logger(JwtAuthGuard.name);

  constructor(
    private readonly reflector: Reflector,
    @Inject(AUTH_TOKEN_VERIFIER) private readonly tokenVerifier: TokenVerifier,
    private readonly envService: EnvService,
  ) {}

  async canActivate(context: ExecutionContext): Promise<boolean> {
    if (context.getType() !== 'http') {
      return true;
    }

    const isPublic = this.reflector.getAllAndOverride<boolean>(IS_PUBLIC_KEY, [
      context.getHandler(),
      context.getClass(),
    ]);
    if (isPublic) {
      return true;
    }

    const allowGuest = this.reflector.getAllAndOverride<boolean>(ALLOW_GUEST_KEY, [
      context.getHandler(),
      context.getClass(),
    ]);

    const request = context.switchToHttp().getRequest<FastifyRequest>();
    const token = this.extractAccessToken(request);

    if (!token) {
      if (allowGuest) {
        request.authContext = JwtAuthGuard.guestContext();
        return true;
      }
      throw new UnauthorizedException('Authentication required');
    }

    try {
      const payload = await this.tokenVerifier.verifyAccessToken(token);
      const authContext: AuthContext = {
        kind: 'authenticated',
        userId: payload.sub,
        role: payload.role,
        sessionId: payload.sid,
      };
      request.authContext = authContext;
      return true;
    } catch (error) {
      this.logger.debug(`Access token verification failed: ${(error as Error).message}`);
      // A token WAS supplied but is invalid/expired. Always surface 401 — even
      // on @AllowGuest routes — so the client can transparently refresh the
      // access token and retry. Silently degrading to a guest here would make
      // user-scoped operations fail with a non-recoverable 403 once the short
      // access-token TTL elapses (and would hide the user's own data).
      throw new UnauthorizedException('Invalid or expired access token');
    }
  }

  /**
   * Each frontend (web / admin) carries its own cookie pair; pick the one
   * matching the request's origin so the two sessions stay independent.
   */
  private extractAccessToken(request: FastifyRequest): string | null {
    const audience = resolveAudience(request, this.envService.get('ADMIN_URL'));
    const cookies = request.cookies as Record<string, string | undefined> | undefined;
    return cookies?.[accessTokenCookieName(audience)] ?? null;
  }

  private static guestContext(): AuthContext {
    return { kind: 'guest', role: 'guest' };
  }
}
