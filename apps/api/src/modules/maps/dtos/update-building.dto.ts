import { createZodDto } from 'nestjs-zod';
import { z } from 'zod';

export const updateBuildingSchema = z
  .object({
    name: z.string().min(1).max(200).optional(),
    address: z.string().min(1).max(500).nullable().optional(),
  })
  .strict();

export class UpdateBuildingDto extends createZodDto(updateBuildingSchema) {}
