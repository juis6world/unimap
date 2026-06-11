import { createZodDto } from 'nestjs-zod';
import { z } from 'zod';

export const healthResponseSchema = z.object({
  status: z.enum(['ok', 'degraded']),
  service: z.string(),
  environment: z.string(),
  uptimeSeconds: z.number().nonnegative(),
  db: z.enum(['ok', 'down']),
  timestamp: z.string(),
});

export class HealthResponseDto extends createZodDto(healthResponseSchema) {}
