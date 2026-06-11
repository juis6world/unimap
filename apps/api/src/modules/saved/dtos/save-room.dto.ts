import { createZodDto } from 'nestjs-zod';
import { z } from 'zod';

export const saveRoomSchema = z
  .object({
    buildingCode: z.string().trim().min(1).max(20),
    codeId: z.string().trim().min(1).max(64),
    floorNumber: z.coerce.number().int().optional(),
    label: z.string().trim().max(200).nullish(),
    category: z.string().trim().max(60).nullish(),
  })
  .strict();

export class SaveRoomDto extends createZodDto(saveRoomSchema) {}
