import { z } from 'zod';
import { CadenceSchema, RecurringRuleSchema } from '@/core/domain/recurringRule';

const Basics = z.object({
  label: RecurringRuleSchema.shape.label,
  amount: RecurringRuleSchema.shape.amount,
  currency: RecurringRuleSchema.shape.currency,
  accountId: RecurringRuleSchema.shape.accountId,
  categoryId: RecurringRuleSchema.shape.categoryId,
  kind: RecurringRuleSchema.shape.kind,
  cadence: CadenceSchema,
  dayOfMonth: RecurringRuleSchema.shape.dayOfMonth,
  dayOfWeek: RecurringRuleSchema.shape.dayOfWeek,
  startDate: RecurringRuleSchema.shape.startDate,
  endDate: RecurringRuleSchema.shape.endDate,
});

export const RecurringRuleBasicsInputSchema = Basics.superRefine((val, ctx) => {
  if (val.cadence === 'monthly' || val.cadence === 'yearly') {
    if (val.dayOfMonth === null) {
      ctx.addIssue({ code: z.ZodIssueCode.custom, path: ['dayOfMonth'], message: 'Day of month is required.' });
    }
  }
  if (val.cadence === 'weekly') {
    if (val.dayOfWeek === null) {
      ctx.addIssue({ code: z.ZodIssueCode.custom, path: ['dayOfWeek'], message: 'Day of week is required.' });
    }
  }
  if (val.endDate !== null && Date.parse(val.endDate) < Date.parse(val.startDate)) {
    ctx.addIssue({ code: z.ZodIssueCode.custom, path: ['endDate'], message: 'End date cannot be before start date.' });
  }
});
export type RecurringRuleBasicsInput = z.infer<typeof RecurringRuleBasicsInputSchema>;

export const CreateRecurringRuleInputSchema = RecurringRuleBasicsInputSchema;
export type CreateRecurringRuleInput = z.infer<typeof CreateRecurringRuleInputSchema>;

export const UpdateRecurringRuleInputSchema = Basics.partial()
  .extend({
    id: RecurringRuleSchema.shape.id,
    pausedAt: RecurringRuleSchema.shape.pausedAt.optional(),
  })
  .superRefine((val, ctx) => {
    if (val.endDate && val.startDate && Date.parse(val.endDate) < Date.parse(val.startDate)) {
      ctx.addIssue({ code: z.ZodIssueCode.custom, path: ['endDate'], message: 'End date cannot be before start date.' });
    }
  });
export type UpdateRecurringRuleInput = z.infer<typeof UpdateRecurringRuleInputSchema>;
