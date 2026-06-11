import { createZodDto } from 'nestjs-zod';
import { z } from 'zod';

export const registerResponseSchema = z.object({
  status: z.literal('verification_email_sent'),
  userId: z.string().uuid(),
});

export class RegisterResponseDto extends createZodDto(registerResponseSchema) {}

export const meResponseSchema = z.object({
  kind: z.enum(['authenticated', 'guest']),
  userId: z.string().uuid().nullable(),
  role: z.enum(['guest', 'user', 'admin']),
  email: z.string().email().nullable(),
  isAnonymous: z.boolean(),
  emailVerifiedAt: z.string().nullable(),
});

export class MeResponseDto extends createZodDto(meResponseSchema) {}

export const sessionResponseSchema = z.object({
  status: z.literal('ok'),
  role: z.enum(['guest', 'user', 'admin']),
  userId: z.string().uuid(),
});

export class SessionResponseDto extends createZodDto(sessionResponseSchema) {}
