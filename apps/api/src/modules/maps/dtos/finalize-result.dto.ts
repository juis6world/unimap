import { createZodDto } from 'nestjs-zod';
import { z } from 'zod';

export const disconnectedComponentSchema = z.object({
  floors: z.array(z.number().int()),
  nodeCount: z.number().int().nonnegative(),
  nodeSamples: z.array(z.string()),
});

export const finalizeResultSchema = z.object({
  status: z.enum(['live', 'rejected']),
  buildingId: z.string().uuid().optional(),
  buildingCode: z.string().optional(),
  finalizedAt: z.string().optional(),
  reason: z.enum(['EMPTY', 'DISCONNECTED']).optional(),
  components: z.array(disconnectedComponentSchema).optional(),
});

export class FinalizeResultDto extends createZodDto(finalizeResultSchema) {}
