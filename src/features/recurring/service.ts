import { v7 as uuidv7 } from 'uuid';
import type { RecurringRule } from '@/core/domain/recurringRule';
import type { CreateRecurringRuleInput } from './dto';
import { nowIso } from '@/core/lib/dates';

export function buildRecurringRuleRow(input: CreateRecurringRuleInput, userId: string): RecurringRule {
  const now = nowIso();
  return {
    id: uuidv7(),
    userId,
    label: input.label,
    amount: input.amount,
    currency: input.currency,
    accountId: input.accountId,
    categoryId: input.categoryId,
    kind: input.kind,
    cadence: input.cadence,
    dayOfMonth: input.dayOfMonth,
    dayOfWeek: input.dayOfWeek,
    startDate: input.startDate,
    endDate: input.endDate,
    pausedAt: null,
    createdAt: now,
    updatedAt: now,
  };
}
