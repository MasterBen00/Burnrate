import { z } from 'zod';

export const GoalSchema = z.object({
  id: z.string().min(1),
  userId: z.string().min(1),
  label: z.string().min(1).max(80),
  targetAmount: z.number().int().positive(),
  currency: z.string().length(3),
  targetDate: z.string().min(1),
  accountId: z.string().nullable(),
  completedAt: z.string().nullable(),
  createdAt: z.string(),
  updatedAt: z.string(),
});

export type Goal = z.infer<typeof GoalSchema>;
