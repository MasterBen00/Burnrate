import { and, eq, isNull } from 'drizzle-orm';
import { db } from '@/core/db/client';
import { accounts, categories, recurringRules, transactions } from '@/core/db/schema';
import { AccountSchema } from '@/core/domain/account';
import { CategorySchema } from '@/core/domain/category';
import { RecurringRuleSchema } from '@/core/domain/recurringRule';
import { TransactionSchema } from '@/core/domain/transaction';
import { runRangeExporter } from '@/core/exports/exporters/RangeExporter';
import { DEFAULT_CURRENCY, DEFAULT_TIMEZONE } from '@/core/config/constants';
import { nowIso } from '@/core/lib/dates';
import { ExportRequestSchema } from '@/features/exports/dto';
import { tagsByTransactionIds } from '@/features/tags/queries';
import { mobileError, mobileOptions, ok, requireMobileUser } from '../_lib';

export const dynamic = 'force-dynamic';
export const OPTIONS = mobileOptions;

export async function POST(request: Request) {
  try {
    const user = await requireMobileUser(request);
    const exportRequest = ExportRequestSchema.parse(await request.json());
    const [txRows, accountRows, categoryRows, ruleRows] = await Promise.all([
      db.select().from(transactions).where(eq(transactions.userId, user.id)),
      db.select().from(accounts).where(and(eq(accounts.userId, user.id), isNull(accounts.archivedAt))),
      db.select().from(categories).where(eq(categories.userId, user.id)),
      db.select().from(recurringRules).where(eq(recurringRules.userId, user.id)),
    ]);
    const tx = txRows.map((row) => TransactionSchema.parse(row));
    const acct = accountRows.map((row) => AccountSchema.parse(row));
    const cat = categoryRows.map((row) => CategorySchema.parse(row));
    const rules = ruleRows.map((row) => RecurringRuleSchema.parse(row));
    const inRangeIds = tx.filter((t) => t.occurredAt >= exportRequest.range.start && t.occurredAt <= exportRequest.range.end).map((t) => t.id);
    const tagMap = await tagsByTransactionIds(user.id, inRangeIds);
    const tagsByTransactionId: Record<string, string[]> = {};
    for (const [txId, tags] of tagMap.entries()) tagsByTransactionId[txId] = tags.map((tag) => tag.name);
    const artifact = await runRangeExporter({
      request: {
        range: exportRequest.range,
        format: exportRequest.format,
        modelTarget: exportRequest.modelTarget,
        intent: exportRequest.intent,
        currency: acct[0]?.currency ?? DEFAULT_CURRENCY,
        timezone: DEFAULT_TIMEZONE,
        generatedAt: nowIso(),
      },
      transactions: tx,
      accounts: acct,
      categories: cat,
      recurringRules: rules,
      tagsByTransactionId,
    });
    return ok({ artifact });
  } catch (error) {
    return mobileError(error);
  }
}
