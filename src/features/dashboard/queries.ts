import 'server-only';
import { isNull } from 'drizzle-orm';
import { db } from '@/core/db/client';
import { accounts, categories, transactions } from '@/core/db/schema';
import { TransactionSchema, type Transaction } from '@/core/domain/transaction';
import { AccountSchema, type Account } from '@/core/domain/account';
import { CategorySchema, type Category } from '@/core/domain/category';
import { runDashboardPipeline, type DashboardData } from '@/core/analytics/pipelines/dashboardPipeline';
import type { DateRange } from '@/core/lib/dates';

/**
 * Load everything the dashboard pipeline needs, then run it.
 *
 * Note: we fetch ALL transactions, not just in-range. Range-filtering happens inside
 * each pure analyzer; account-balance derivation (used by runway) needs full history.
 * At MVP scale (<2000 rows) this is a non-issue. Add a balance-aggregate query later
 * if BUDGETS.md thresholds tighten.
 *
 * Validation: every row is Zod-parsed on the way out (per ADR-0002).
 */
export async function loadDashboard(range: DateRange): Promise<DashboardData> {
  const [txRows, accountRows, categoryRows] = await Promise.all([
    db.select().from(transactions),
    db.select().from(accounts).where(isNull(accounts.archivedAt)),
    db.select().from(categories),
  ]);

  const tx: Transaction[] = txRows.map((r) => TransactionSchema.parse(r));
  const acct: Account[] = accountRows.map((r) => AccountSchema.parse(r));
  const cat: Category[] = categoryRows.map((r) => CategorySchema.parse(r));

  return runDashboardPipeline({ transactions: tx, accounts: acct, categories: cat, range });
}
