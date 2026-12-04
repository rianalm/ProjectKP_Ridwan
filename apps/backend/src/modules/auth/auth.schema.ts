import { z } from 'zod';

export const LoginSchema = z.object({
  email: z.string().email('Invalid email format'),
  // No length constraint on login — only enforce on registration
  password: z.string().min(1, 'Password wajib diisi'),
});

export type LoginDto = z.infer<typeof LoginSchema>;
