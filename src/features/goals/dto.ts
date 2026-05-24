import { z } from 'zod';
import { GoalSchema } from '@/core/domain/goal';

const Basics = z.object({
  label: GoalSchema.shape.label,
  targetAmount: GoalSchema.shape.targetAmount,
  currency: GoalSchema.shape.currency,
  targetDate: GoalSchema.shape.targetDate,
  accountId: GoalSchema.shape.accountId,
});

export const CreateGoalInputSchema = Basics;
export type CreateGoalInput = z.infer<typeof CreateGoalInputSchema>;

export const UpdateGoalInputSchema = Basics.partial().extend({
  id: GoalSchema.shape.id,
});
export type UpdateGoalInput = z.infer<typeof UpdateGoalInputSchema>;
