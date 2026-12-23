import type { Account } from '@/core/domain/account';
import type { Category } from '@/core/domain/category';
import type { RecurringRule } from '@/core/domain/recurringRule';
import type { Transaction } from '@/core/domain/transaction';
import { rangeLastNDays, startOfDayIso, type DateRange } from '@/core/lib/dates';
import { monthlyBurn } from './burnRate';
import { categoryBreakdown } from './categoryBreakdown';
import { isActiveOn, monthlyEquivalent, projectBalance } from './projection';
import { liquidAssets } from './runway';
import { incomeTotal, spendTotal } from './savingsRate';

/**
 * "What if" runway simulator.
 *
 * `buildWhatIfBasis` condenses already-scoped rows into the totals the simulator needs.
 * `simulateWhatIf` applies a temporary scenario to them. Both are pure, and an empty
 * scenario reproduces the dashboard's runway and projection exactly.
 *
 * Runway cuts come from actual spend in the selected period, which already contains any
 * logged recurring expense, so rules are never subtracted again there. In the projection
 * a rule is only cut for the part of its monthly cost missing from recent actual spend.
 */

export const BASELINE_DAYS = 30;
export const WHAT_IF_HORIZON_DAYS = 730;
export const UNCATEGORIZED_KEY = 'uncategorized';
const MAX_CHANGE_MINOR = 1_000_000_000_000;

export type WhatIfCategory = {
  key: string;
  name: string;
  /** Cuttable spend in the selected period (drives runway). */
  rangeSpendMinor: number;
  /** Cuttable spend in the last 30 days (drives the projection). */
  recentSpendMinor: number;
  /** Active expense rules in this category. */
  ruleIds: string[];
  /** Share (0..1) of those rules' monthly cost that recent spend does not already cover. */
  unseenRuleShare: number;
};

export type WhatIfBasis = {
  currency: string;
  range: DateRange;
  todayIso: string;
  liquidMinor: number;
  rangeSpendMinor: number;
  recentIncomeMinor: number;
  recentSpendMinor: number;
  rules: RecurringRule[];
  categories: WhatIfCategory[];
  /** Rows in another currency were left out rather than added together. */
  hasOtherCurrencies: boolean;
  /** Some spend sits on accounts with includeInBurn = false, so it cannot be cut. */
  hasLockedSpend: boolean;
};

export type WhatIfScenario = {
  cuts: readonly { categoryKey: string; percent: number }[];
  change?: {
    direction: 'income' | 'expense';
    frequency: 'monthly' | 'one-off';
    amountMinor: number;
  } | null;
};

export type WhatIfOutcome = {
  liquidMinor: number;
  monthlyBurnMinor: number;
  /** Whole days as the dashboard shows them; null when nothing is burning. */
  runwayDays: number | null;
  /** First projected day at or below zero, or null if not within the horizon. */
  zeroCrossDate: string | null;
};

export type WhatIfResult = {
  current: WhatIfOutcome;
  scenario: WhatIfOutcome;
  /** Positive = burning less per month. Excludes one-off changes. */
  monthlyDifferenceMinor: number;
  /** null when either side has no finite runway. */
  runwayDaysDifference: number | null;
};

type BasisInput = {
  transactions: readonly Transaction[];
  accounts: readonly Account[];
  categories: readonly Category[];
  rules: readonly RecurringRule[];
  range: DateRange;
  todayIso: string;
  currency: string;
};

export function buildWhatIfBasis(input: BasisInput): WhatIfBasis {
  const { currency, range, todayIso, categories } = input;
  const inCurrency = (row: { currency: string }) => row.currency === currency;
  const transactions = input.transactions.filter(inCurrency);
  const accounts = input.accounts.filter(inCurrency);
  const rules = input.rules.filter(inCurrency);

  const lockedAccounts = new Set(input.accounts.filter((a) => !a.includeInBurn).map((a) => a.id));
  const cuttable = transactions.filter((t) => !lockedAccounts.has(t.accountId));
  const recent = rangeLastNDays(BASELINE_DAYS, todayIso);
  const rangeSpendMinor = spendTotal({ transactions, range });
  const recentSpendMinor = spendTotal({ transactions, range: recent });

  const byKey = new Map<string, WhatIfCategory>();
  const names = new Map(categories.map((c) => [c.id, c.name] as const));
  const entry = (categoryId: string | null): WhatIfCategory => {
    const key = categoryId ?? UNCATEGORIZED_KEY;
    let item = byKey.get(key);
    if (!item) {
      const name = (categoryId && names.get(categoryId)) || 'Uncategorized';
      item = { key, name, rangeSpendMinor: 0, recentSpendMinor: 0, ruleIds: [], unseenRuleShare: 0 };
      byKey.set(key, item);
    }
    return item;
  };

  for (const c of categoryBreakdown({ transactions: cuttable, categories, range })) {
    entry(c.categoryId).rangeSpendMinor = c.total;
  }
  for (const c of categoryBreakdown({ transactions: cuttable, categories, range: recent })) {
    entry(c.categoryId).recentSpendMinor = c.total;
  }

  const todayMs = Date.parse(startOfDayIso(todayIso));
  const ruleMonthly = new Map<string, number>();
  for (const r of rules) {
    if (r.kind !== 'expense' || lockedAccounts.has(r.accountId) || !isActiveOn(r, todayMs)) continue;
    const item = entry(r.categoryId);
    item.ruleIds.push(r.id);
    ruleMonthly.set(item.key, (ruleMonthly.get(item.key) ?? 0) + monthlyEquivalent(r.amount, r.cadence));
  }
  for (const [key, monthly] of ruleMonthly) {
    const item = byKey.get(key);
    if (item) item.unseenRuleShare = Math.max(0, monthly - item.recentSpendMinor) / monthly;
  }

  const sumOf = (field: 'rangeSpendMinor' | 'recentSpendMinor') =>
    [...byKey.values()].reduce((total, c) => total + c[field], 0);

  return {
    currency,
    range,
    todayIso,
    liquidMinor: liquidAssets({ accounts, transactions }),
    rangeSpendMinor,
    recentIncomeMinor: incomeTotal({ transactions, range: recent }),
    recentSpendMinor,
    rules,
    categories: [...byKey.values()].sort(
      (a, b) =>
        b.rangeSpendMinor - a.rangeSpendMinor || a.name.localeCompare(b.name) || a.key.localeCompare(b.key),
    ),
    hasOtherCurrencies:
      transactions.length !== input.transactions.length ||
      accounts.length !== input.accounts.length ||
      rules.length !== input.rules.length,
    hasLockedSpend:
      sumOf('rangeSpendMinor') !== rangeSpendMinor || sumOf('recentSpendMinor') !== recentSpendMinor,
  };
}

/** Cuts run from 0% to 100%. Anything outside is clamped; non-numbers become 0. */
export function normalizeCutPercent(percent: number): number {
  return Number.isFinite(percent) ? Math.min(100, Math.max(0, percent)) : 0;
}

/** Changes are non-negative whole minor units; the direction carries the sign. */
export function normalizeChangeMinor(amountMinor: number): number {
  return Number.isFinite(amountMinor)
    ? Math.min(MAX_CHANGE_MINOR, Math.max(0, Math.round(amountMinor)))
    : 0;
}

export function simulateWhatIf(basis: WhatIfBasis, scenario: WhatIfScenario): WhatIfResult {
  const current = outcome(basis, { cuts: [] });
  const next = outcome(basis, scenario);
  return {
    current,
    scenario: next,
    monthlyDifferenceMinor: current.monthlyBurnMinor - next.monthlyBurnMinor,
    runwayDaysDifference:
      current.runwayDays === null || next.runwayDays === null ? null : next.runwayDays - current.runwayDays,
  };
}

function outcome(basis: WhatIfBasis, scenario: WhatIfScenario): WhatIfOutcome {
  const cutByKey = new Map(scenario.cuts.map((c) => [c.categoryKey, normalizeCutPercent(c.percent) / 100]));

  let rangeCut = 0;
  let recentCut = 0;
  const keepByRule = new Map<string, number>();
  for (const c of basis.categories) {
    const cut = cutByKey.get(c.key) ?? 0;
    if (cut === 0) continue;
    rangeCut += Math.round(c.rangeSpendMinor * cut);
    recentCut += Math.round(c.recentSpendMinor * cut);
    for (const id of c.ruleIds) keepByRule.set(id, 1 - cut * c.unseenRuleShare);
  }

  const change = scenario.change;
  const signed = change ? normalizeChangeMinor(change.amountMinor) * (change.direction === 'income' ? 1 : -1) : 0;
  const monthlyChange = change?.frequency === 'monthly' ? signed : 0;
  const liquidMinor = basis.liquidMinor + (change?.frequency === 'one-off' ? signed : 0);

  // Feed the remaining spend back through the canonical burn metric so rounding matches.
  const monthlyBurnMinor =
    monthlyBurn({
      transactions: [
        { kind: 'expense', amount: basis.rangeSpendMinor - rangeCut, occurredAt: basis.range.start },
      ],
      range: basis.range,
    }) - monthlyChange;

  const recentNet = basis.recentIncomeMinor - (basis.recentSpendMinor - recentCut) + monthlyChange;
  const projection = projectBalance({
    startingBalance: liquidMinor,
    baselineNetMinor: Math.round(recentNet / BASELINE_DAYS),
    rules: basis.rules.map((r) => {
      const keep = keepByRule.get(r.id);
      return keep === undefined ? r : { ...r, amount: Math.round(r.amount * keep) };
    }),
    todayIso: basis.todayIso,
    horizonDays: WHAT_IF_HORIZON_DAYS,
  });

  return {
    liquidMinor,
    monthlyBurnMinor,
    runwayDays:
      monthlyBurnMinor > 0 ? Math.max(0, Math.round((liquidMinor / monthlyBurnMinor) * 30)) : null,
    zeroCrossDate: projection.zeroCrossDate,
  };
}
