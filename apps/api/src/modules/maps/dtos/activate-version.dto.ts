import { createZodDto } from 'nestjs-zod';
import { z } from 'zod';

export const activateVersionSchema = z
  .object({
    assetId: z.string().uuid(),
  })
  .strict();

export class ActivateVersionDto extends createZodDto(activateVersionSchema) {}
