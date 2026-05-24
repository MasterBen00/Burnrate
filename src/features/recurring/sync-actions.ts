'use server';

import { db } from '@/core/db/client';
import { recurringRules } from '@/core/db/schema';
import { RecurringRuleSchema, type RecurringRule } from '@/core/domain/recurringRule';
import { requireActionUser } from '@/core/auth/session';
import { eq } from 'drizzle-orm';

export async function dumpRecurringRules(): Promise<RecurringRule[]> {
  const user = await requireActionUser();
  const rows = await db.select().from(recurringRules).where(eq(recurringRules.userId, user.id));
  return rows.map((r) => RecurringRuleSchema.parse(r));
}
