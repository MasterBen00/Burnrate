import { z } from 'zod';

export const CadenceSchema = z.enum(['daily', 'weekly', 'monthly', 'yearly']);
export type Cadence = z.infer<typeof CadenceSchema>;

/**
 * Canonical RecurringRule. Source of truth for:
 *   - Drizzle row validation
 *   - Server action inputs/outputs
 *   - Client form types
 *   - AI export JSON entries
 *
 * Field shape mirrors the `recurring_rules` Drizzle table in core/db/schema.ts.
 */
export const RecurringRuleSchema = z.object({
  id: z.string().min(1),
  userId: z.string().min(1),
  label: z.string().min(1).max(80),
  amount: z.number().int().positive(),
  currency: z.string().length(3),
  accountId: z.string().min(1),
  categoryId: z.string().min(1).nullable(),
  kind: z.enum(['expense', 'income']),
  cadence: CadenceSchema,
  dayOfMonth: z.number().int().min(1).max(31).nullable(),
  dayOfWeek: z.number().int().min(0).max(6).nullable(),
  startDate: z.string().datetime({ offset: true }),
  endDate: z.string().datetime({ offset: true }).nullable(),
  pausedAt: z.string().datetime({ offset: true }).nullable(),
  createdAt: z.string().datetime({ offset: true }),
  updatedAt: z.string().datetime({ offset: true }),
});

export type RecurringRule = z.infer<typeof RecurringRuleSchema>;
export const RecurringRuleExportSchema = RecurringRuleSchema.omit({ userId: true });
