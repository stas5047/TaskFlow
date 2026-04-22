import { z } from 'zod';

export const taskFormSchema = z.object({
  title: z.string().min(1, 'Title is required').max(255, 'Title must be 255 characters or less'),
  description: z.string().max(2000).optional(),
  status: z.enum(['todo', 'in_progress', 'done']),
  deadline: z.string().optional(),
  assigneeId: z.string().optional(),
  criticality: z.number().int().min(1).max(5),
  dependsOnTaskIds: z.array(z.string().uuid()).default([]),
});

export type TaskFormValues = z.infer<typeof taskFormSchema>;
