import type { Account } from '@/core/domain/account';
import type { Category } from '@/core/domain/category';
import type { DateRange } from '@/core/lib/dates';
import { formatMoneyExport, formatDelta } from '@/core/lib/money';
import { formatDateOnly } from '@/core/lib/dates';

/**
 * Compact entity summaries for use in prompts. The goal is one short line per entity,
 * cheap on tokens and unambiguous to the LLM.
 *
 * All functions are pure.
 */

export function summarizeAccount(account: Account, balance: number): string {
  return `${account.name} · ${formatMoneyExport(balance, account.currency)} (${account.type})`;
}

export function summarizeCategory(category: Pick<Category, 'name' | 'nature'>, total: number, currency: string, percent: number): string {
  return `${category.name} · ${formatMoneyExport(total, currency)} · ${Math.round(percent * 100)}% (${category.nature})`;
}

export function summarizePeriod(range: DateRange, transactionCount: number): string {
  return `${formatDateOnly(range.start)} → ${formatDateOnly(range.end)} · ${transactionCount} transactions`;
}

export function summarizeNetFlow(net: number, currency: string): string {
  return `${formatDelta(net, currency)} over the period`;
}

export function summarizeRunway(months: number | null, priorMonths: number | null): string {
  if (months === null) return 'indefinite (no burn detected)';
  const change =
    priorMonths === null
      ? ''
      : `, ${Math.abs(months - priorMonths).toFixed(1)}mo ${months >= priorMonths ? 'longer' : 'shorter'} than prior`;
  return `${months.toFixed(1)} months${change}`;
}
