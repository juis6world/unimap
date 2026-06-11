import { Injectable } from '@nestjs/common';
import type { FastifyReply } from 'fastify';
import type { CookieSerializeOptions } from '@fastify/cookie';
import { EnvService } from '@core/config/env.service';
import {
  accessTokenCookieName,
  refreshTokenCookieName,
  REFRESH_COOKIE_PATH,
  ROOT_COOKIE_PATH,
  type CookieAudience,
} from '@core/cookies/cookie.constants';

@Injectable()
export class CookieService {
  constructor(private readonly envService: EnvService) {}

  setAccessToken(
    reply: FastifyReply,
    token: string,
    maxAgeSeconds: number,
    audience: CookieAudience,
  ): void {
    reply.setCookie(
      accessTokenCookieName(audience),
      token,
      this.buildOptions(ROOT_COOKIE_PATH, maxAgeSeconds),
    );
  }

  setRefreshToken(
    reply: FastifyReply,
    token: string,
    maxAgeSeconds: number,
    audience: CookieAudience,
  ): void {
    reply.setCookie(
      refreshTokenCookieName(audience),
      token,
      this.buildOptions(REFRESH_COOKIE_PATH, maxAgeSeconds),
    );
  }

  clearAccessToken(reply: FastifyReply, audience: CookieAudience): void {
    reply.clearCookie(accessTokenCookieName(audience), this.buildOptions(ROOT_COOKIE_PATH));
  }

  clearRefreshToken(reply: FastifyReply, audience: CookieAudience): void {
    reply.clearCookie(refreshTokenCookieName(audience), this.buildOptions(REFRESH_COOKIE_PATH));
  }

  clearAuthCookies(reply: FastifyReply, audience: CookieAudience): void {
    this.clearAccessToken(reply, audience);
    this.clearRefreshToken(reply, audience);
  }

  private buildOptions(path: string, maxAgeSeconds?: number): CookieSerializeOptions {
    const isProd = this.envService.get('NODE_ENV') === 'production';
    const domain = this.envService.get('COOKIE_DOMAIN');

    const options: CookieSerializeOptions = {
      httpOnly: true,
      sameSite: 'lax',
      secure: isProd,
      path,
      signed: false,
    };

    if (typeof maxAgeSeconds === 'number') {
      options.maxAge = maxAgeSeconds;
    }
    if (domain) {
      options.domain = domain;
    }

    return options;
  }
}
