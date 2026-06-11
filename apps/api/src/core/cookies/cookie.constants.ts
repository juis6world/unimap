/**
 * Auth cookies are scoped per frontend "audience". The web app (3001) and the
 * admin panel (3002) are separate applications sharing one API host, and
 * browsers attach cookies per host (ports ignored) — so without distinct
 * names, signing in to one app would silently sign you into the other.
 */
export type CookieAudience = 'web' | 'admin';

const ACCESS_TOKEN_COOKIES: Record<CookieAudience, string> = {
  web: 'unimap_at',
  admin: 'unimap_admin_at',
};

const REFRESH_TOKEN_COOKIES: Record<CookieAudience, string> = {
  web: 'unimap_rt',
  admin: 'unimap_admin_rt',
};

export function accessTokenCookieName(audience: CookieAudience): string {
  return ACCESS_TOKEN_COOKIES[audience];
}

export function refreshTokenCookieName(audience: CookieAudience): string {
  return REFRESH_TOKEN_COOKIES[audience];
}

export const REFRESH_COOKIE_PATH = '/api/auth';
export const ROOT_COOKIE_PATH = '/';
