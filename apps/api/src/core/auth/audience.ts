import type { FastifyRequest } from 'fastify';
import type { CookieAudience } from '@core/cookies/cookie.constants';

/**
 * Determine which frontend a request originates from. Browser XHR always
 * carries an Origin header on cross-origin requests (both frontends are
 * cross-origin to the API), so requests from the admin panel are recognised
 * by its configured URL. Everything else — the web app, top-level navigations
 * (e.g. email verification links), curl — is treated as the web audience.
 */
export function resolveAudience(request: FastifyRequest, adminUrl: string): CookieAudience {
  const origin = request.headers.origin ?? request.headers.referer;
  if (typeof origin === 'string' && adminUrl.length > 0 && origin.startsWith(adminUrl)) {
    return 'admin';
  }
  return 'web';
}
