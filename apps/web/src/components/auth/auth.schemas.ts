import { z } from 'zod';

export const signInSchema = z.object({
  email: z.string().min(1, 'emailRequired').email('emailInvalid'),
  password: z.string().min(1, 'passwordRequired'),
});

export type SignInValues = z.infer<typeof signInSchema>;

export const registerSchema = z
  .object({
    email: z.string().min(1, 'emailRequired').email('emailInvalid'),
    password: z.string().min(8, 'passwordMin'),
    passwordConfirm: z.string().min(1, 'passwordRequired'),
  })
  .refine((values) => values.password === values.passwordConfirm, {
    path: ['passwordConfirm'],
    message: 'passwordMismatch',
  });

export type RegisterValues = z.infer<typeof registerSchema>;
