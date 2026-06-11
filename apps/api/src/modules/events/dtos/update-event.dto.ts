import { createZodDto } from 'nestjs-zod';
import { z } from 'zod';

export const updateEventSchema = z
  .object({
    title: z.string().trim().min(1).max(200).optional(),
    description: z.string().trim().max(5000).nullish(),
    buildingCode: z.string().trim().min(1).max(20).optional(),
    roomCodeId: z.string().trim().min(1).max(64).optional(),
    floorNumber: z.coerce.number().int().nullish(),
    roomLabel: z.string().trim().max(200).nullish(),
    startsAt: z.coerce.date().optional(),
    endsAt: z.coerce.date().nullish(),
  })
  .strict();

export class UpdateEventDto extends createZodDto(updateEventSchema) {}
