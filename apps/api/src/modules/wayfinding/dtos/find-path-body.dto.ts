import { createZodDto } from 'nestjs-zod';
import { z } from 'zod';

export const findPathBodySchema = z
  .object({
    from: z.string().trim().min(1).max(40),
    to: z.string().trim().min(1).max(40),
    /** false = replay (history/saved) — do not record into path history. */
    record: z.boolean().optional(),
  })
  .strict();

export class FindPathBodyDto extends createZodDto(findPathBodySchema) {}
