// Виставляємо змінні оточення ДО завантаження тестових модулів, щоб Zod fail-fast
// у `EnvModule` (через `ConfigModule.forRoot({ validate })`) пройшов успішно.
// Використовується через `setupFiles` у `jest-e2e.config.ts`.
process.env.NODE_ENV ??= 'test';
process.env.PORT ??= '3000';
process.env.CORS_ORIGIN ??= 'http://localhost:3001';
process.env.APP_URL ??= 'http://localhost:3001';
process.env.DATABASE_URL ??= 'postgresql://test:test@localhost:5432/test';

process.env.REDIS_HOST ??= 'localhost';
process.env.REDIS_PORT ??= '6379';

process.env.JWT_ACCESS_SECRET ??= 'test-access-secret-test-access-secret-test-access';
process.env.JWT_REFRESH_SECRET ??= 'test-refresh-secret-test-refresh-secret-test-refresh';
process.env.JWT_ACCESS_TTL ??= '15m';
process.env.JWT_REFRESH_TTL ??= '30d';

process.env.COOKIE_SECRET ??= 'test-cookie-secret-test-cookie-secret-test-cookie';

process.env.SMTP_HOST ??= 'localhost';
process.env.SMTP_PORT ??= '1025';
process.env.SMTP_FROM ??= 'no-reply@unimap.local';

process.env.THROTTLE_TTL_MS ??= '60000';
process.env.THROTTLE_LIMIT ??= '60';

process.env.EMAIL_VERIFICATION_TTL_MIN ??= '60';
process.env.BCRYPT_PASSWORD_COST ??= '4';
process.env.BCRYPT_TOKEN_COST ??= '4';

process.env.S3_ENDPOINT ??= 'http://localhost:9000';
process.env.S3_REGION ??= 'us-east-1';
process.env.S3_ACCESS_KEY ??= 'test-access-key';
process.env.S3_SECRET_KEY ??= 'test-secret-key';
process.env.S3_BUCKET_MAPS ??= 'maps';
process.env.S3_FORCE_PATH_STYLE ??= 'true';
process.env.S3_PRESIGN_TTL_SEC ??= '300';

process.env.MAP_UPLOAD_MAX_BYTES ??= '10485760';
process.env.MAP_BUILDING_MAX_FLOORS ??= '50';

process.env.PANORAMA_UPLOAD_MAX_BYTES ??= '26214400';
process.env.PANORAMA_S3_PREFIX ??= 'panoramas';

process.env.HISTORY_MAX_PER_USER ??= '100';

process.env.SHORTEST_PATH_CACHE_SIZE ??= '64';
