import { createZodDto } from 'nestjs-zod';
import { z } from 'zod';

export const uploadResultSchema = z.object({
  status: z.enum(['created', 'updated', 'unchanged']),
  buildingCode: z.string(),
  buildingId: z.string().uuid(),
  buildingStatus: z.enum(['draft', 'live']),
  floorNumber: z.number().int(),
  floorId: z.string().uuid(),
  assetId: z.string().uuid(),
  version: z.number().int(),
  sha256: z.string(),
});

export class UploadResultDto extends createZodDto(uploadResultSchema) {}
