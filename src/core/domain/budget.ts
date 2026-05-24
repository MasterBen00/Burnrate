import { z } from 'zod';

export const BudgetPeriodSchema = z.enum(['monthly']);
export type BudgetPeriod = z.infer<typeof BudgetPeriodSchema>;

/**
 * Canonical Budget. Source of truth for:
 *   - Drizzle row validation
 *   - Server action inputs/outputs
 *
 * Field shape mirrors the `budgets` Drizzle table in core/db/schema.ts.
 */
export const BudgetSchema = z.object({
  id: z.string().min(1),
  userId: z.string().min(1),
  categoryId: z.string().min(1),
  amount: z.number().int().positive(),
  currency: z.string().length(3),
  period: BudgetPeriodSchema,
  createdAt: z.string(),
  updatedAt: z.string(),
});

export type Budget = z.infer<typeof BudgetSchema>;
