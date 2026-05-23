import { z } from 'zod';
import { BudgetSchema } from '@/core/domain/budget';

export const SetBudgetInputSchema = z.object({
  categoryId: BudgetSchema.shape.categoryId,
  amount: BudgetSchema.shape.amount,
  currency: BudgetSchema.shape.currency,
});
export type SetBudgetInput = z.infer<typeof SetBudgetInputSchema>;

export const RemoveBudgetInputSchema = z.object({
  categoryId: BudgetSchema.shape.categoryId,
});
export type RemoveBudgetInput = z.infer<typeof RemoveBudgetInputSchema>;
