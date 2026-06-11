import { createZodDto } from 'nestjs-zod';
import { z } from 'zod';

const clientLogEntrySchema = z.object({
  app: z.enum(['web', 'admin']),
  level: z.enum(['error', 'warn', 'info']).default('error'),
  message: z.string().min(1).max(2000),
  method: z.string().max(10).optional(),
  url: z.string().max(2000).optional(),
  status: z.number().int().min(0).max(599).optional(),
  details: z.unknown().optional(),
});

const clientLogBatchSchema = z.object({
  entries: z.array(clientLogEntrySchema).min(1).max(20),
});

export class ClientLogBatchDto extends createZodDto(clientLogBatchSchema) {}
export type ClientLogEntryInput = z.infer<typeof clientLogEntrySchema>;
