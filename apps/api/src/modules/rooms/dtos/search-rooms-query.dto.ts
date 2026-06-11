import { createZodDto } from 'nestjs-zod';
import { z } from 'zod';

export const searchRoomsQuerySchema = z
  .object({
    q: z.string().trim().max(200).optional(),
    buildingCode: z.string().trim().min(1).max(20).optional(),
    category: z
      .union([z.string().trim().min(1).max(60), z.array(z.string().trim().min(1).max(60))])
      .optional(),
    limit: z.coerce.number().int().min(1).max(100).optional(),
    offset: z.coerce.number().int().min(0).optional(),
  })
  .strict();

export class SearchRoomsQueryDto extends createZodDto(searchRoomsQuerySchema) {}
