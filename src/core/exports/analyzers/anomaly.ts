import type { Transaction } from '@/core/domain/transaction';
import type { Category } from '@/core/domain/category';
import type { DateRange } from '@/core/lib/dates';

/**
 * Rule-based anomaly detection over a user's own transaction history. Pure.
 *
 * Two signals — kept simple by design (we are not building a fraud-detection ML system):
 *
 *   1. Spike vs rolling median for the category. A spending transaction whose amount is
 *      >= 3x the rolling-7-day median for the same category over the prior 30 days.
 *
 *   2. Unfamiliar note. A spending transaction whose note has zero token overlap with
 *      any prior note in the same category over the prior 90 days.
 *
 * Output is bounded: top 5 spikes by magnitude, top 3 unfamiliar by recency.
 */
export type Anomaly = {
  transactionId: string;
  date: string;
  amount: number;
  currency: string;
  category: string | null;
  note: string | null;
  reason: 'spike' | 'unfamiliar';
  detail: string;
};

const SPENDING_KINDS = new Set([
  'expense',
  'recurring_instance',
  'installment_payment',
  'debt_payment',
] as const);

type ComputeInput = {
  transactions: readonly Transaction[];
  categories: readonly Category[];
  range: DateRange;
};

export function computeAnomalies(input: ComputeInput): Anomaly[] {
  const { transactions, categories, range } = input;

  const categoryName = new Map(categories.map((c) => [c.id, c.name]));

  const inRange = transactions.filter(
    (t) => t.occurredAt >= range.start && t.occurredAt <= range.end && SPENDING_KINDS.has(t.kind as 'expense'),
  );
  const beforeRange = transactions.filter(
    (t) => t.occurredAt < range.start && SPENDING_KINDS.has(t.kind as 'expense'),
  );

  const spikes = detectSpikes(inRange, beforeRange, categoryName);
  const unfamiliar = detectUnfamiliar(inRange, beforeRange, categoryName);

  return [...spikes, ...unfamiliar];
}

function detectSpikes(
  inRange: readonly Transaction[],
  history: readonly Transaction[],
  categoryName: Map<string, string>,
): Anomaly[] {
  const SPIKE_MULTIPLIER = 3;
  const HISTORY_WINDOW_DAYS = 30;

  const results: { anomaly: Anomaly; magnitude: number }[] = [];

  for (const t of inRange) {
    const cutoff = new Date(Date.parse(t.occurredAt) - HISTORY_WINDOW_DAYS * 24 * 60 * 60 * 1000).toISOString();
    const sameCat = history.filter(
      (h) => h.categoryId === t.categoryId && h.occurredAt >= cutoff && h.occurredAt < t.occurredAt,
    );
    if (sameCat.length < 3) continue;
    const median = computeMedian(sameCat.map((h) => h.amount));
    if (median <= 0) continue;
    const ratio = t.amount / median;
    if (ratio < SPIKE_MULTIPLIER) continue;
    results.push({
      magnitude: ratio,
      anomaly: {
        transactionId: t.id,
        date: t.occurredAt,
        amount: t.amount,
        currency: t.currency,
        category: t.categoryId ? categoryName.get(t.categoryId) ?? null : null,
        note: t.note,
        reason: 'spike',
        detail: `${ratio.toFixed(1)}× rolling 30-day median for ${categoryName.get(t.categoryId ?? '') ?? 'uncategorized'}`,
      },
    });
  }

  return results
    .sort((a, b) => b.magnitude - a.magnitude)
    .slice(0, 5)
    .map((r) => r.anomaly);
}

function detectUnfamiliar(
  inRange: readonly Transaction[],
  history: readonly Transaction[],
  categoryName: Map<string, string>,
): Anomaly[] {
  const HISTORY_WINDOW_DAYS = 90;
  const results: Anomaly[] = [];

  for (const t of inRange) {
    if (!t.note || t.note.trim().length === 0) continue;
    const tokens = tokenize(t.note);
    if (tokens.size === 0) continue;
    const cutoff = new Date(Date.parse(t.occurredAt) - HISTORY_WINDOW_DAYS * 24 * 60 * 60 * 1000).toISOString();
    const priorTokens = new Set<string>();
    for (const h of history) {
      if (h.categoryId !== t.categoryId) continue;
      if (h.occurredAt < cutoff || h.occurredAt >= t.occurredAt) continue;
      if (!h.note) continue;
      for (const tok of tokenize(h.note)) priorTokens.add(tok);
    }
    if (priorTokens.size === 0) continue;
    const overlap = [...tokens].some((tok) => priorTokens.has(tok));
    if (overlap) continue;
    results.push({
      transactionId: t.id,
      date: t.occurredAt,
      amount: t.amount,
      currency: t.currency,
      category: t.categoryId ? categoryName.get(t.categoryId) ?? null : null,
      note: t.note,
      reason: 'unfamiliar',
      detail: `No matching prior payee/note in 90 days for ${categoryName.get(t.categoryId ?? '') ?? 'uncategorized'}`,
    });
  }

  return results
    .sort((a, b) => (a.date < b.date ? 1 : -1))
    .slice(0, 3);
}

function computeMedian(values: number[]): number {
  if (values.length === 0) return 0;
  const sorted = values.slice().sort((a, b) => a - b);
  const mid = Math.floor(sorted.length / 2);
  return sorted.length % 2 === 0 ? (sorted[mid - 1]! + sorted[mid]!) / 2 : sorted[mid]!;
}

function tokenize(s: string): Set<string> {
  return new Set(
    s
      .toLowerCase()
      .replace(/[^a-z0-9\s]+/g, ' ')
      .split(/\s+/)
      .filter((tok) => tok.length >= 3),
  );
}
