'use server';

import { isNull } from 'drizzle-orm';
import { db } from '@/core/db/client';
import { accounts, categories, transactions } from '@/core/db/schema';
import { TransactionSchema, type Transaction } from '@/core/domain/transaction';
import { AccountSchema, type Account } from '@/core/domain/account';
import { CategorySchema, type Category } from '@/core/domain/category';
import { runRangeExporter, type ExportArtifact } from '@/core/exports/exporters/RangeExporter';
import { ExportRequestSchema, type ExportRequest } from './dto';
import { DEFAULT_CURRENCY, DEFAULT_TIMEZONE } from '@/core/config/constants';
import { nowIso } from '@/core/lib/dates';

/**
 * Server action: load DB data, hand to the pure exporter, return the artifact.
 * Per BOUNDARY_RULES.md, the exporter itself is pure; only this action touches DB.
 */
export async function generateExport(input: ExportRequest): Promise<ExportArtifact> {
  const request = ExportRequestSchema.parse(input);

  const [txRows, accountRows, categoryRows] = await Promise.all([
    db.select().from(transactions),
    db.select().from(accounts).where(isNull(accounts.archivedAt)),
    db.select().from(categories),
  ]);

  const tx: Transaction[] = txRows.map((r) => TransactionSchema.parse(r));
  const acct: Account[] = accountRows.map((r) => AccountSchema.parse(r));
  const cat: Category[] = categoryRows.map((r) => CategorySchema.parse(r));

  const currency = acct[0]?.currency ?? DEFAULT_CURRENCY;

  return runRangeExporter({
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
  });
}
