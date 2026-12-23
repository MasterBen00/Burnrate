import 'server-only';
import { and, asc, eq, isNull } from 'drizzle-orm';
import { db } from '@/core/db/client';
import { accounts, categories, recurringRules, transactions } from '@/core/db/schema';
import { TransactionSchema, type Transaction } from '@/core/domain/transaction';
import { AccountSchema, type Account } from '@/core/domain/account';
import { CategorySchema, type Category } from '@/core/domain/category';
import { RecurringRuleSchema, type RecurringRule } from '@/core/domain/recurringRule';
import { runDashboardPipeline, type DashboardData } from '@/core/analytics/pipelines/dashboardPipeline';
import { liquidAssets } from '@/core/analytics/metrics/runway';
import { projectBalance, type ProjectionResult } from '@/core/analytics/metrics/projection';
import { buildWhatIfBasis, type WhatIfBasis } from '@/core/analytics/metrics/whatIf';
import { DEFAULT_CURRENCY } from '@/core/config/constants';
import { rangeLastNDays, type DateRange } from '@/core/lib/dates';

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
export async function loadDashboard(userId: string, range: DateRange): Promise<DashboardData> {
  const [txRows, accountRows, categoryRows] = await Promise.all([
    db.select().from(transactions).where(eq(transactions.userId, userId)),
    db.select().from(accounts).where(and(eq(accounts.userId, userId), isNull(accounts.archivedAt))),
    db.select().from(categories).where(eq(categories.userId, userId)),
  ]);

  const tx: Transaction[] = txRows.map((r) => TransactionSchema.parse(r));
  const acct: Account[] = accountRows.map((r) => AccountSchema.parse(r));
  const cat: Category[] = categoryRows.map((r) => CategorySchema.parse(r));

  return runDashboardPipeline({ transactions: tx, accounts: acct, categories: cat, range });
}

/**
 * Forward-looking balance projection. Uses observed net flow over the last 30
 * days as the baseline, then layers active recurring rule fires on top.
 */
export async function loadProjection(userId: string, todayIso: string, horizonDays = 90): Promise<ProjectionResult> {
  const [txRows, accountRows, ruleRows] = await Promise.all([
    db.select().from(transactions).where(eq(transactions.userId, userId)),
    db.select().from(accounts).where(and(eq(accounts.userId, userId), isNull(accounts.archivedAt))),
    db.select().from(recurringRules).where(eq(recurringRules.userId, userId)),
  ]);

  const tx: Transaction[] = txRows.map((r) => TransactionSchema.parse(r));
  const acct: Account[] = accountRows.map((r) => AccountSchema.parse(r));
  const rules: RecurringRule[] = ruleRows.map((r) => RecurringRuleSchema.parse(r));

  const startingBalance = liquidAssets({ accounts: acct, transactions: tx });
  const baselineRange = rangeLastNDays(30, todayIso);
  const baselineNetMinor = observedNetPerDay(tx, baselineRange);

  return projectBalance({
    startingBalance,
    baselineNetMinor,
    rules,
    todayIso,
    horizonDays,
  });
}

/**
 * Totals behind the "What if" simulator. Read-only; the scenario itself never leaves
 * the browser. The currency is the first account's, as on the dashboard.
 */
export async function loadWhatIfBasis(userId: string, range: DateRange, todayIso: string): Promise<WhatIfBasis> {
  const [txRows, accountRows, categoryRows, ruleRows] = await Promise.all([
    db.select().from(transactions).where(eq(transactions.userId, userId)),
    db
      .select()
      .from(accounts)
      .where(and(eq(accounts.userId, userId), isNull(accounts.archivedAt)))
      .orderBy(asc(accounts.name)),
    db.select().from(categories).where(eq(categories.userId, userId)),
    db.select().from(recurringRules).where(eq(recurringRules.userId, userId)),
  ]);

  const acct = accountRows.map((r) => AccountSchema.parse(r));
  return buildWhatIfBasis({
    transactions: txRows.map((r) => TransactionSchema.parse(r)),
    accounts: acct,
    categories: categoryRows.map((r) => CategorySchema.parse(r)),
    rules: ruleRows.map((r) => RecurringRuleSchema.parse(r)),
    range,
    todayIso,
    currency: acct[0]?.currency ?? DEFAULT_CURRENCY,
  });
}

const SPENDING_KINDS = new Set([
  'expense',
  'recurring_instance',
  'installment_payment',
  'debt_payment',
] as const);

function observedNetPerDay(tx: readonly Transaction[], range: DateRange): number {
  let inSum = 0;
  let outSum = 0;
  for (const t of tx) {
    if (t.occurredAt < range.start || t.occurredAt > range.end) continue;
    if (t.kind === 'income') inSum += t.amount;
    else if (SPENDING_KINDS.has(t.kind as 'expense')) outSum += t.amount;
  }
  return Math.round((inSum - outSum) / 30);
}
