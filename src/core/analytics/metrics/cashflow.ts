import type { Transaction } from '@/core/domain/transaction';
import { type DateRange, diffInDays, formatDateOnly } from '@/core/lib/dates';

/**
 * Cashflow series — in / out / net / cumulative per time bucket.
 *
 * Transfers don't show on cashflow (they're internal movements, not in/out of the system).
 * Spending-flavored kinds (recurring/installment/debt) count as "out".
 *
 * Determinism: bucket boundaries are computed from `range.start` only. No clock reads.
 */

export type CashflowUnit = 'day' | 'week' | 'month';

export type CashflowPoint = {
  date: string; // ISO date (start of bucket)
  in: number;
  out: number;
  net: number;
  cumulative: number;
};

const SPENDING_KINDS = new Set([
  'expense',
  'recurring_instance',
  'installment_payment',
  'debt_payment',
] as const);

/**
 * Pick a bucket unit so the series stays roughly under 120 points
 * (target from docs/features/004-dashboard.md).
 */
export function chooseUnit(range: DateRange): CashflowUnit {
  const days = diffInDays(range.start, range.end);
  if (days <= 60) return 'day';
  if (days <= 365) return 'week';
  return 'month';
}

function bucketKey(iso: string, unit: CashflowUnit): string {
  const d = new Date(iso);
  if (unit === 'day') {
    return formatDateOnly(d.toISOString());
  }
  if (unit === 'week') {
    // ISO-week-like: align to Monday. Compute days since epoch and round to weeks.
    const u = new Date(Date.UTC(d.getUTCFullYear(), d.getUTCMonth(), d.getUTCDate()));
    const day = u.getUTCDay(); // 0=Sun, 1=Mon, ...
    const offset = day === 0 ? -6 : 1 - day; // back up to Monday
    u.setUTCDate(u.getUTCDate() + offset);
    return formatDateOnly(u.toISOString());
  }
  // month
  return `${d.getUTCFullYear()}-${String(d.getUTCMonth() + 1).padStart(2, '0')}-01`;
}

type Input = {
  transactions: readonly Pick<Transaction, 'kind' | 'amount' | 'occurredAt'>[];
  range: DateRange;
  unit?: CashflowUnit;
};

export function cashflowSeries(input: Input): { unit: CashflowUnit; points: CashflowPoint[] } {
  const unit = input.unit ?? chooseUnit(input.range);

  const buckets = new Map<string, { in: number; out: number }>();
  for (const t of input.transactions) {
    if (t.occurredAt < input.range.start || t.occurredAt > input.range.end) continue;
    // Transfers don't show on cashflow.
    const isIncome = t.kind === 'income';
    const isSpend = SPENDING_KINDS.has(t.kind as 'expense');
    if (!isIncome && !isSpend) continue;
    const key = bucketKey(t.occurredAt, unit);
    const cur = buckets.get(key) ?? { in: 0, out: 0 };
    if (isIncome) cur.in += t.amount;
    else cur.out += t.amount;
    buckets.set(key, cur);
  }

  const keys = Array.from(buckets.keys()).sort();
  let cumulative = 0;
  const points: CashflowPoint[] = keys.map((k) => {
    const b = buckets.get(k)!;
    const net = b.in - b.out;
    cumulative += net;
    return { date: k, in: b.in, out: b.out, net, cumulative };
  });

  return { unit, points };
}
