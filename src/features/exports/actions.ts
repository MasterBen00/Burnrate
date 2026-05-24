'use server';

import { and, eq, isNull } from 'drizzle-orm';
import { db } from '@/core/db/client';
import { accounts, categories, recurringRules, transactions } from '@/core/db/schema';
import { TransactionSchema, type Transaction } from '@/core/domain/transaction';
import { AccountSchema, type Account } from '@/core/domain/account';
import { CategorySchema, type Category } from '@/core/domain/category';
import { RecurringRuleSchema, type RecurringRule } from '@/core/domain/recurringRule';
import { runRangeExporter, type ExportArtifact } from '@/core/exports/exporters/RangeExporter';
import { ExportRequestSchema, type ExportRequest } from './dto';
import { DEFAULT_CURRENCY, DEFAULT_TIMEZONE } from '@/core/config/constants';
import { nowIso } from '@/core/lib/dates';
import { requireActionUser } from '@/core/auth/session';
import { tagsByTransactionIds } from '@/features/tags/queries';

/**
 * Server action: load DB data, hand to the pure exporter, return the artifact.
 * Per BOUNDARY_RULES.md, the exporter itself is pure; only this action touches DB.
 */
export async function generateExport(input: ExportRequest): Promise<ExportArtifact> {
  const user = await requireActionUser();
  const request = ExportRequestSchema.parse(input);

  const [txRows, accountRows, categoryRows, ruleRows] = await Promise.all([
    db.select().from(transactions).where(eq(transactions.userId, user.id)),
    db.select().from(accounts).where(and(eq(accounts.userId, user.id), isNull(accounts.archivedAt))),
    db.select().from(categories).where(eq(categories.userId, user.id)),
    db.select().from(recurringRules).where(eq(recurringRules.userId, user.id)),
  ]);

  const tx: Transaction[] = txRows.map((r) => TransactionSchema.parse(r));
  const acct: Account[] = accountRows.map((r) => AccountSchema.parse(r));
  const cat: Category[] = categoryRows.map((r) => CategorySchema.parse(r));
  const rules: RecurringRule[] = ruleRows.map((r) => RecurringRuleSchema.parse(r));

  // Pre-fetch tag names per transaction (only for tx in the requested range).
  const inRangeIds = tx
    .filter((t) => t.occurredAt >= request.range.start && t.occurredAt <= request.range.end)
    .map((t) => t.id);
  const tagMap = await tagsByTransactionIds(user.id, inRangeIds);
  const tagsByTransactionId: Record<string, string[]> = {};
  for (const [txId, tags] of tagMap.entries()) {
    tagsByTransactionId[txId] = tags.map((tag) => tag.name);
  }

  const currency = acct[0]?.currency ?? DEFAULT_CURRENCY;

  return await runRangeExporter({
    request: {
      range: request.range,
      format: request.format,
      modelTarget: request.modelTarget,
      intent: request.intent,
      currency,
      timezone: DEFAULT_TIMEZONE,
      generatedAt: nowIso(),
    },
    transactions: tx,
    accounts: acct,
    categories: cat,
    recurringRules: rules,
    tagsByTransactionId,
  });
}
