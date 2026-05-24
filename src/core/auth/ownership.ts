import 'server-only';

import { eq } from 'drizzle-orm';
import { db } from '@/core/db/client';
import { accounts, budgets, categories, goals, recurringRules, subscriptions, tags, transactions } from '@/core/db/schema';
import { NotFoundError } from '@/core/lib/errors';

type OwnedTable =
  | 'account'
  | 'category'
  | 'transaction'
  | 'recurringRule'
  | 'subscription'
  | 'budget'
  | 'tag'
  | 'goal';

const tables = {
  account: accounts,
  category: categories,
  transaction: transactions,
  recurringRule: recurringRules,
  subscription: subscriptions,
  budget: budgets,
  tag: tags,
  goal: goals,
} as const;

export async function assertOwnership(userId: string, tableName: OwnedTable, id: string): Promise<void> {
  const table = tables[tableName];
  const [row] = await db.select({ userId: table.userId }).from(table).where(eq(table.id, id)).limit(1);
  if (!row || row.userId !== userId) {
    throw new NotFoundError('Not found');
  }
}
