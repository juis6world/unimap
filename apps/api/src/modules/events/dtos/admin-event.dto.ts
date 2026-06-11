import { createZodDto } from 'nestjs-zod';
import { z } from 'zod';

export const adminCreateEventSchema = z
  .object({
    title: z.string().trim().min(1).max(200),
    description: z.string().trim().max(5000).nullish(),
    buildingCode: z.string().trim().min(1).max(20),
    roomCodeId: z.string().trim().min(1).max(64),
    floorNumber: z.coerce.number().int().nullish(),
    roomLabel: z.string().trim().max(200).nullish(),
    startsAt: z.coerce.date(),
    endsAt: z.coerce.date().nullish(),
    isPublished: z.coerce.boolean().optional(),
  })
  .strict();

export class AdminCreateEventDto extends createZodDto(adminCreateEventSchema) {}

export const adminUpdateEventSchema = z
  .object({
    title: z.string().trim().min(1).max(200).optional(),
    description: z.string().trim().max(5000).nullish(),
    buildingCode: z.string().trim().min(1).max(20).optional(),
    roomCodeId: z.string().trim().min(1).max(64).optional(),
    floorNumber: z.coerce.number().int().nullish(),
    roomLabel: z.string().trim().max(200).nullish(),
    startsAt: z.coerce.date().optional(),
    endsAt: z.coerce.date().nullish(),
    isPublished: z.coerce.boolean().optional(),
  })
  .strict();

export class AdminUpdateEventDto extends createZodDto(adminUpdateEventSchema) {}
