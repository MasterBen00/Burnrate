import type { Transaction } from '@/core/domain/transaction';
import type { Account } from '@/core/domain/account';
import type { Category } from '@/core/domain/category';
import type { RecurringRule } from '@/core/domain/recurringRule';
import type { DateRange } from '@/core/lib/dates';
import {
  runDashboardPipeline,
  type DashboardData,
  type DashboardMetrics,
} from '@/core/analytics/pipelines/dashboardPipeline';
import { computeBalance } from '@/core/analytics/metrics/balance';
import { computeRecurringMatches, type RecurringMatch } from '@/core/exports/analyzers/recurring';
import { computeAnomalies, type Anomaly } from '@/core/exports/analyzers/anomaly';

const SPENDING_KINDS = new Set([
  'expense',
  'recurring_instance',
  'installment_payment',
  'debt_payment',
] as const);

/**
 * Per-account snapshot for the export's "Accounts" section.
 */
export type AccountSnapshot = {
  id: string;
  name: string;
  type: Account['type'];
  currency: string;
  balance: number; // minor units
  deltaInRange: number; // signed; net in − net out within the range
};

/**
 * Full payload for the formatters. Built once per export.
 */
export type AnalysisBundle = {
  range: DateRange;
  priorRange: DateRange | null;
  current: DashboardData;
  prior: DashboardData | null;
  accountsSnapshot: AccountSnapshot[];
  recurring: RecurringMatch[];
  anomalies: Anomaly[];
  rawTransactions: Transaction[]; // sorted (occurredAt ASC, id ASC) restricted to range
  tagsByTransactionId: Record<string, string[]>; // tag names per transaction id
  meta: {
    currency: string;
    timezone: string;
    transactionCount: number; // count in range
    schemaVersion: '1.0.0';
    generatedAt: string;
    sourceHash: string;
  };
};

/**
 * Same-length range immediately preceding `range`. Returns null when there is
 * no historical transaction earlier than range.start (no comparable prior).
 */
export function priorPeriodOf(range: DateRange, earliestTxAt: string | null): DateRange | null {
  const lengthMs = Date.parse(range.end) - Date.parse(range.start);
  const priorEnd = new Date(Date.parse(range.start) - 1).toISOString();
  const priorStart = new Date(Date.parse(priorEnd) - lengthMs).toISOString();
  if (earliestTxAt && earliestTxAt > priorEnd) return null;
  return { start: priorStart, end: priorEnd };
}

export type BuildBundleInput = {
  transactions: readonly Transaction[];
  accounts: readonly Account[];
  categories: readonly Category[];
  recurringRules: readonly RecurringRule[];
  range: DateRange;
  generatedAt: string;
  currency: string;
  timezone: string;
  /** Map of transaction id -> tag names. Empty by default. */
  tagsByTransactionId?: Record<string, string[]>;
};

export function buildAnalysisBundle(input: BuildBundleInput): AnalysisBundle {
  const { transactions, accounts, categories, recurringRules, range, generatedAt, currency, timezone } = input;
  const tagsByTransactionId = input.tagsByTransactionId ?? {};

  const earliest = transactions.reduce<string | null>(
    (min, t) => (min === null || t.occurredAt < min ? t.occurredAt : min),
    null,
  );
  const priorRange = priorPeriodOf(range, earliest);

  const current = runDashboardPipeline({
    transactions,
    accounts,
    categories,
    range,
    topN: 10,
    recentN: 0,
  });
  const prior = priorRange
    ? runDashboardPipeline({
        transactions,
        accounts,
        categories,
        range: priorRange,
        topN: 0,
        recentN: 0,
      })
    : null;

  // Accounts snapshot: balance + delta restricted to the range.
  const accountsSnapshot: AccountSnapshot[] = accounts
    .filter((a) => a.archivedAt === null)
    .map((a) => {
      const balance = computeBalance(a, transactions);
      let delta = 0;
      for (const t of transactions) {
        if (t.occurredAt < range.start || t.occurredAt > range.end) continue;
        if (t.accountId === a.id) {
          if (t.kind === 'income') delta += t.amount;
          else if (SPENDING_KINDS.has(t.kind as 'expense')) delta -= t.amount;
          else if (t.kind === 'transfer') delta -= t.amount;
        }
        if (t.toAccountId === a.id && t.kind === 'transfer') delta += t.amount;
      }
      return { id: a.id, name: a.name, type: a.type, currency: a.currency, balance, deltaInRange: delta };
    })
    .sort((a, b) => a.type.localeCompare(b.type) || a.name.localeCompare(b.name));

  // Raw transactions in range, deterministically ordered.
  const rawTransactions = transactions
    .filter((t) => t.occurredAt >= range.start && t.occurredAt <= range.end)
    .slice()
    .sort((a, b) => (a.occurredAt === b.occurredAt ? a.id.localeCompare(b.id) : a.occurredAt < b.occurredAt ? -1 : 1));
  const recurring = computeRecurringMatches({
    rules: recurringRules.filter((r) => r.currency === currency),
    transactions,
    range,
  });
  const anomalies = computeAnomalies({ transactions, categories, range });

  return {
    range,
    priorRange,
    current,
    prior,
    accountsSnapshot,
    recurring,
    anomalies,
    rawTransactions,
    tagsByTransactionId,
    meta: {
      currency,
      timezone,
      transactionCount: rawTransactions.length,
      schemaVersion: '1.0.0',
      generatedAt,
      sourceHash: computeSourceHash(rawTransactions, range),
    },
  };
}

/**
 * Cheap, deterministic hash of inputs. Not cryptographic; used for cache keys + change detection.
 * Avoids `crypto` imports so the pure pipeline stays I/O-free.
 */
function computeSourceHash(transactions: readonly Transaction[], range: DateRange): string {
  let h1 = 0x811c9dc5; // FNV-1a 32-bit base
  const seed = `${range.start}|${range.end}|${transactions.length}`;
  for (let i = 0; i < seed.length; i++) {
    h1 ^= seed.charCodeAt(i);
    h1 = (h1 + ((h1 << 1) + (h1 << 4) + (h1 << 7) + (h1 << 8) + (h1 << 24))) >>> 0;
  }
  for (const t of transactions) {
    const s = `${t.id}|${t.amount}|${t.occurredAt}`;
    for (let i = 0; i < s.length; i++) {
      h1 ^= s.charCodeAt(i);
      h1 = (h1 + ((h1 << 1) + (h1 << 4) + (h1 << 7) + (h1 << 8) + (h1 << 24))) >>> 0;
    }
  }
  return h1.toString(16).padStart(8, '0');
}

export type { DashboardMetrics };
