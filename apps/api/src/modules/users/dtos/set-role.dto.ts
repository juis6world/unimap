import { createZodDto } from 'nestjs-zod';
import { z } from 'zod';

export const setRoleSchema = z
  .object({
    role: z.enum(['guest', 'user', 'admin']),
  })
  .strict();

export class SetRoleDto extends createZodDto(setRoleSchema) {}
