import { createZodDto } from 'nestjs-zod';
import { z } from 'zod';

export const floorGraphResponseSchema = z.object({
  buildingCode: z.string(),
  buildingName: z.string(),
  floorNumber: z.number().int(),
  floorName: z.string().nullable(),
  activeAssetId: z.string().uuid(),
  activeVersion: z.number().int(),
  sha256: z.string(),
  graph: z.object({
    nodes: z.array(z.unknown()),
    edges: z.array(z.unknown()),
    rooms: z.array(z.unknown()),
  }),
});

export class FloorGraphResponseDto extends createZodDto(floorGraphResponseSchema) {}

export const floorVersionSchema = z.object({
  id: z.string().uuid(),
  version: z.number().int(),
  sha256: z.string(),
  bytes: z.number().int().nonnegative(),
  mime: z.string(),
  nodesCount: z.number().int().nonnegative(),
  edgesCount: z.number().int().nonnegative(),
  roomsCount: z.number().int().nonnegative(),
  uploadedAt: z.string(),
  isActive: z.boolean(),
});

export class FloorVersionDto extends createZodDto(floorVersionSchema) {}
