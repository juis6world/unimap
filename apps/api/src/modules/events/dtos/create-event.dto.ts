import { createZodDto } from 'nestjs-zod';
import { z } from 'zod';

export const createEventSchema = z
  .object({
    title: z.string().trim().min(1).max(200),
    description: z.string().trim().max(5000).nullish(),
    buildingCode: z.string().trim().min(1).max(20),
    roomCodeId: z.string().trim().min(1).max(64),
    floorNumber: z.coerce.number().int().optional(),
    roomLabel: z.string().trim().max(200).nullish(),
    startsAt: z.coerce.date(),
    endsAt: z.coerce.date().nullish(),
  })
  .strict();

export class CreateEventDto extends createZodDto(createEventSchema) {}
