import 'server-only';
import { asc, eq, isNull } from 'drizzle-orm';
import { db } from '@/core/db/client';
import { recurringRules } from '@/core/db/schema';
import { RecurringRuleSchema, type RecurringRule } from '@/core/domain/recurringRule';

export async function listRecurringRules(includePaused = true): Promise<RecurringRule[]> {
  const rows = await db
    .select()
    .from(recurringRules)
    .where(includePaused ? undefined : isNull(recurringRules.pausedAt))
    .orderBy(asc(recurringRules.label));
  return rows.map((r) => RecurringRuleSchema.parse(r));
}

export async function recurringRuleById(id: string): Promise<RecurringRule | null> {
  const rows = await db.select().from(recurringRules).where(eq(recurringRules.id, id)).limit(1);
  if (rows.length === 0) return null;
  return RecurringRuleSchema.parse(rows[0]!);
}

/**
 * Lite list for selectors in Quick-add and Edit. Only unpaused, sorted by label.
 */
export async function listRecurringRulesForSelector(): Promise<
  { id: string; label: string; amount: number; currency: string; accountId: string; categoryId: string | null; kind: 'expense' | 'income' }[]
> {
  const rows = await db
    .select({
      id: recurringRules.id,
      label: recurringRules.label,
      amount: recurringRules.amount,
      currency: recurringRules.currency,
      accountId: recurringRules.accountId,
      categoryId: recurringRules.categoryId,
      kind: recurringRules.kind,
    })
    .from(recurringRules)
    .where(isNull(recurringRules.pausedAt))
    .orderBy(asc(recurringRules.label));
  return rows;
}
