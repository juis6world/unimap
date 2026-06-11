/**
 * Client-safe environment access. Only NEXT_PUBLIC_* values are consumable in browser bundles.
 * We fail-fast in development with helpful errors to avoid silent misconfiguration.
 */

function requirePublicEnv(name: string, fallback?: string): string {
  const raw = process.env[name];
  if (raw && raw.length > 0) return raw;
  if (fallback !== undefined) return fallback;
  throw new Error(`Missing required environment variable: ${name}`);
}

export const env = {
  apiUrl: requirePublicEnv('NEXT_PUBLIC_API_URL', 'http://localhost:3000/api'),
  defaultBuildingCode: requirePublicEnv('NEXT_PUBLIC_DEFAULT_BUILDING_CODE', '10'),
} as const;
