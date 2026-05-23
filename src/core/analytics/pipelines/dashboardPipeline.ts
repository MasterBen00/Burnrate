import type { Transaction } from '@/core/domain/transaction';
import type { Account } from '@/core/domain/account';
import type { Category } from '@/core/domain/category';
import type { DateRange } from '@/core/lib/dates';

import { dailyBurn, monthlyBurn, totalSpend } from '@/core/analytics/metrics/burnRate';
import { runwayMonths } from '@/core/analytics/metrics/runway';
import { savingsRate, incomeTotal, spendTotal } from '@/core/analytics/metrics/savingsRate';
import { discretionaryRatio, mandatoryRatio } from '@/core/analytics/metrics/discretionaryRatio';
import { categoryBreakdown, type CategoryBreakdownItem } from '@/core/analytics/metrics/categoryBreakdown';
import { cashflowSeries, type CashflowPoint, type CashflowUnit } from '@/core/analytics/metrics/cashflow';
import { topTransactions } from '@/core/analytics/metrics/topTransactions';
import { recurringRatio } from '@/core/analytics/metrics/recurringRatio';

/**
 * Single source of truth for "what the dashboard shows" and the data shape exports
 * mirror. Keeping the metric values identical between dashboard and exports is the
 * acceptance criterion in docs/features/004-dashboard.md.
 */

export type DashboardMetrics = {
  dailyBurn: number;
  monthlyBurn: number;
  totalSpend: number;
  income: number;
  runwayMonths: number | null;
  savingsRate: number | null;
  discretionaryRatio: number | null;
  mandatoryRatio: number | null;
  recurringRatio: number;
};

export type DashboardData = {
  range: DateRange;
  metrics: DashboardMetrics;
  cashflow: { unit: CashflowUnit; points: CashflowPoint[] };
  categoryBreakdown: CategoryBreakdownItem[];
  topTransactions: Transaction[];
  recent: Transaction[];
};

export type DashboardInput = {
  transactions: readonly Transaction[];
  accounts: readonly Account[];
  categories: readonly Category[];
  range: DateRange;
  /** Number of top transactions to include. Defaults to 5 per spec. */
  topN?: number;
  /** Number of recent transactions to include. Defaults to 5 per spec. */
  recentN?: number;
};

export function runDashboardPipeline(input: DashboardInput): DashboardData {
  const { transactions, accounts, categories, range } = input;
  const topN = input.topN ?? 5;
  const recentN = input.recentN ?? 5;

  const daily = dailyBurn({ transactions, range });
  const monthly = monthlyBurn({ transactions, range });
  const spent = totalSpend({ transactions, range });
  const income = incomeTotal({ transactions, range });
  const _spendSanity = spendTotal({ transactions, range });
  void _spendSanity; // identical to totalSpend; kept for clarity in the imports.

  const metrics: DashboardMetrics = {
    dailyBurn: daily,
    monthlyBurn: monthly,
    totalSpend: spent,
    income,
    runwayMonths: runwayMonths({ accounts, transactions, monthlyBurn: monthly }),
    savingsRate: savingsRate({ transactions, range }),
    discretionaryRatio: discretionaryRatio({ transactions, categories, range }),
    mandatoryRatio: mandatoryRatio({ transactions, categories, range }),
    recurringRatio: recurringRatio({ transactions, range }),
  };

  const cashflow = cashflowSeries({ transactions, range });
  const breakdown = categoryBreakdown({ transactions, categories, range });
  const top = topTransactions({ transactions, range, limit: topN });

  // "Recent" = newest transactions in the range, by occurredAt DESC then id DESC.
  const recent = [...transactions]
    .filter((t) => t.occurredAt >= range.start && t.occurredAt <= range.end)
    .sort((a, b) => {
      if (a.occurredAt !== b.occurredAt) return a.occurredAt > b.occurredAt ? -1 : 1;
      return b.id.localeCompare(a.id);
    })
    .slice(0, recentN);

  return {
    range,
    metrics,
    cashflow,
    categoryBreakdown: breakdown,
    topTransactions: top,
    recent,
  };
}
