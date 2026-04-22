import { z } from 'zod';

export const createProjectSchema = z.object({
  title: z.string().min(1).max(200),
  description: z.string().max(2000).optional(),
});

export type CreateProjectFormValues = z.infer<typeof createProjectSchema>;

export const joinProjectSchema = z.object({
  inviteCode: z.string().min(1),
});

export type JoinProjectFormValues = z.infer<typeof joinProjectSchema>;
