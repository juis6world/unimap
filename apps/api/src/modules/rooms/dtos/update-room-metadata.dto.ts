import { createZodDto } from 'nestjs-zod';
import { z } from 'zod';

export const updateRoomMetadataSchema = z
  .object({
    label: z.string().trim().max(200).nullish(),
    category: z.string().trim().max(60).nullish(),
    keywords: z.array(z.string().trim().min(1).max(60)).max(50).optional(),
    accessible: z.boolean().nullish(),
  })
  .strict();

export class UpdateRoomMetadataDto extends createZodDto(updateRoomMetadataSchema) {}
