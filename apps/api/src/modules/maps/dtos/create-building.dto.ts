import { createZodDto } from 'nestjs-zod';
import { z } from 'zod';

export const createBuildingSchema = z
  .object({
    /** Short building code used in SVG ids and URLs (e.g. "01", "B2"). */
    code: z
      .string()
      .trim()
      .min(1)
      .max(20)
      .regex(/^[A-Za-z0-9-]+$/, 'Code may contain only letters, digits and dashes'),
    name: z.string().trim().min(1).max(200),
    address: z.string().trim().min(1).max(500).nullish(),
  })
  .strict();

export class CreateBuildingDto extends createZodDto(createBuildingSchema) {}
