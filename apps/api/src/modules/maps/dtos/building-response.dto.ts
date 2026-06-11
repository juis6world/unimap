import { createZodDto } from 'nestjs-zod';
import { z } from 'zod';

export const buildingStatusSchema = z.enum(['draft', 'live']);

export const buildingSummarySchema = z.object({
  id: z.string().uuid(),
  code: z.string(),
  name: z.string(),
  address: z.string().nullable(),
  status: buildingStatusSchema,
  finalizedAt: z.string().nullable(),
  createdAt: z.string(),
  updatedAt: z.string(),
  floorCount: z.number().int().nonnegative(),
});

export class BuildingSummaryDto extends createZodDto(buildingSummarySchema) {}

export const floorSummarySchema = z.object({
  id: z.string().uuid(),
  number: z.number().int(),
  name: z.string().nullable(),
  activeAssetId: z.string().uuid().nullable(),
  activeVersion: z.number().int().nullable(),
  nodesCount: z.number().int().nonnegative().nullable(),
  edgesCount: z.number().int().nonnegative().nullable(),
  roomsCount: z.number().int().nonnegative().nullable(),
});

export class FloorSummaryDto extends createZodDto(floorSummarySchema) {}

export const buildingDetailsSchema = buildingSummarySchema.extend({
  floors: z.array(floorSummarySchema),
});

export class BuildingDetailsDto extends createZodDto(buildingDetailsSchema) {}
