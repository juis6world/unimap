import { z } from 'zod';

export const envSchema = z.object({
  NODE_ENV: z.enum(['development', 'test', 'production']).default('development'),
  PORT: z.coerce.number().int().positive().default(3000),
  CORS_ORIGIN: z.string().min(1).default('http://localhost:3001,http://localhost:3002'),
  APP_URL: z.string().url().default('http://localhost:3001'),
  /** Public base URL of this API (used in email links). */
  API_PUBLIC_URL: z.string().url().default('http://localhost:3000'),
  /** Admin panel URL — requests from this origin get a separate session. */
  ADMIN_URL: z.string().url().default('http://localhost:3002'),

  DATABASE_URL: z.string().url(),

  REDIS_HOST: z.string().min(1).default('localhost'),
  REDIS_PORT: z.coerce.number().int().positive().default(6379),
  REDIS_PASSWORD: z.string().optional(),

  JWT_ACCESS_SECRET: z.string().min(32),
  JWT_REFRESH_SECRET: z.string().min(32),
  JWT_ACCESS_TTL: z.string().min(1).default('15m'),
  JWT_REFRESH_TTL: z.string().min(1).default('30d'),

  COOKIE_SECRET: z.string().min(32),
  COOKIE_DOMAIN: z.string().optional(),

  SMTP_HOST: z.string().min(1).default('localhost'),
  SMTP_PORT: z.coerce.number().int().positive().default(1025),
  SMTP_USER: z.string().optional(),
  SMTP_PASSWORD: z.string().optional(),
  SMTP_FROM: z.string().email().default('no-reply@unimap.local'),

  THROTTLE_TTL_MS: z.coerce.number().int().positive().default(60_000),
  THROTTLE_LIMIT: z.coerce.number().int().positive().default(60),

  EMAIL_VERIFICATION_TTL_MIN: z.coerce.number().int().positive().default(60),
  BCRYPT_PASSWORD_COST: z.coerce.number().int().min(4).max(15).default(12),
  BCRYPT_TOKEN_COST: z.coerce.number().int().min(4).max(15).default(10),

  S3_ENDPOINT: z.string().url(),
  S3_REGION: z.string().min(1).default('us-east-1'),
  S3_ACCESS_KEY: z.string().min(1),
  S3_SECRET_KEY: z.string().min(1),
  S3_BUCKET_MAPS: z.string().min(1).default('maps'),
  S3_FORCE_PATH_STYLE: z.coerce.boolean().default(true),
  S3_PRESIGN_TTL_SEC: z.coerce.number().int().positive().default(300),

  MAP_UPLOAD_MAX_BYTES: z.coerce
    .number()
    .int()
    .positive()
    .default(10 * 1024 * 1024),
  MAP_BUILDING_MAX_FLOORS: z.coerce.number().int().positive().default(50),

  HISTORY_MAX_PER_USER: z.coerce.number().int().positive().default(100),

  SHORTEST_PATH_CACHE_SIZE: z.coerce.number().int().positive().default(64),
});

export type EnvConfig = z.infer<typeof envSchema>;

export function validateEnv(rawConfig: Record<string, unknown>): EnvConfig {
  const parsed = envSchema.safeParse(rawConfig);

  if (!parsed.success) {
    const issues = parsed.error.issues
      .map((issue) => `  - ${issue.path.join('.') || '(root)'}: ${issue.message}`)
      .join('\n');

    throw new Error(`Environment validation failed:\n${issues}`);
  }

  return parsed.data;
}
