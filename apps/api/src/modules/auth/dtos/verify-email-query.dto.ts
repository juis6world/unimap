import { createZodDto } from 'nestjs-zod';
import { z } from 'zod';

export const verifyEmailQuerySchema = z
  .object({
    token: z.string().min(8).max(512),
  })
  .strict();

export class VerifyEmailQueryDto extends createZodDto(verifyEmailQuerySchema) {}
