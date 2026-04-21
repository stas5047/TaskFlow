import { z } from 'zod';

export const loginSchema = z.object({
  email: z.string().email('Invalid email'),
  password: z.string().min(1, 'Required'),
});

export const registerSchema = z.object({
  name: z.string().min(2, 'Min 2 chars').max(100),
  email: z.string().email('Invalid email'),
  password: z.string().min(8, 'Min 8 chars').max(72, 'Max 72 chars'),
});

export type LoginFormValues = z.infer<typeof loginSchema>;
export type RegisterFormValues = z.infer<typeof registerSchema>;