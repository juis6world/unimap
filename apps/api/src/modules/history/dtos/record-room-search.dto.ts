import { createZodDto } from 'nestjs-zod';
import { z } from 'zod';

export const recordRoomSearchSchema = z
  .object({
    query: z.string().trim().min(1).max(200),
    buildingCode: z.string().trim().min(1).max(20).optional(),
  })
  .strict();

export class RecordRoomSearchDto extends createZodDto(recordRoomSearchSchema) {}
