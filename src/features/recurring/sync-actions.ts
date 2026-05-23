'use server';

import { db } from '@/core/db/client';
import { recurringRules } from '@/core/db/schema';
import { RecurringRuleSchema, type RecurringRule } from '@/core/domain/recurringRule';

export async function dumpRecurringRules(): Promise<RecurringRule[]> {
  const rows = await db.select().from(recurringRules);
  return rows.map((r) => RecurringRuleSchema.parse(r));
}
