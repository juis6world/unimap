import { createZodDto } from 'nestjs-zod';
import { z } from 'zod';

export const saveRouteSchema = z
  .object({
    buildingCode: z.string().trim().min(1).max(20),
    fromRoomCode: z.string().trim().min(1).max(64),
    toRoomCode: z.string().trim().min(1).max(64),
    fromLabel: z.string().trim().max(200).nullish(),
    toLabel: z.string().trim().max(200).nullish(),
    totalDistance: z.coerce.number().optional(),
    floorsTraversed: z.array(z.coerce.number().int()).max(50).optional(),
  })
  .strict();

export class SaveRouteDto extends createZodDto(saveRouteSchema) {}
