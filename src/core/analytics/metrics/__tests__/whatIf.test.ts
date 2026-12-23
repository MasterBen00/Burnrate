import { describe, expect, it } from 'vitest';
import type { Account } from '@/core/domain/account';
import type { Category } from '@/core/domain/category';
import type { RecurringRule } from '@/core/domain/recurringRule';
import type { Transaction } from '@/core/domain/transaction';
import { projectBalance } from '../projection';
import {
  buildWhatIfBasis,
  normalizeChangeMinor,
  normalizeCutPercent,
  simulateWhatIf,
  WHAT_IF_HORIZON_DAYS,
} from '../whatIf';

const TODAY = '2026-05-30T10:00:00.000Z';
const range = { start: '2026-05-01T00:00:00.000Z', end: '2026-05-30T23:59:59.999Z' }; // 30 days, same as baseline
const stamp = '2026-01-01T00:00:00.000Z';
const meta = { userId: 'u', createdAt: stamp, updatedAt: stamp };

const account = (o: Partial<Account> = {}): Account => ({
  ...meta, id: 'A', name: 'Cash', type: 'cash', currency: 'BDT', openingBalance: 0,
  includeInBurn: true, includeInRunway: true, archivedAt: null, ...o,
});
const category = (id: string): Category => ({
  ...meta, id, name: id, parentId: null, nature: 'discretionary', icon: null, color: null, sortOrder: 0, archivedAt: null,
});
let seq = 0;
const tx = (o: Partial<Transaction> = {}): Transaction => ({
  ...meta, id: `t${seq++}`, kind: 'expense', amount: 100, currency: 'BDT', accountId: 'A', toAccountId: null,
  categoryId: null, paymentMethod: null, note: null, location: null, receiptRef: null,
  occurredAt: '2026-05-15T12:00:00.000Z', timezone: 'UTC', sourceRuleId: null, syncStatus: 'synced', ...o,
});
const rule = (o: Partial<RecurringRule> = {}): RecurringRule => ({
  ...meta, id: 'rent', label: 'Rent', amount: 300_000, currency: 'BDT', accountId: 'A', categoryId: 'housing',
  kind: 'expense', cadence: 'monthly', dayOfMonth: 5, dayOfWeek: null, startDate: stamp, endDate: null, pausedAt: null, ...o,
});
const basis = (o: Partial<Parameters<typeof buildWhatIfBasis>[0]> = {}) =>
  buildWhatIfBasis({
    transactions: [], accounts: [account()], categories: [category('dining'), category('housing')],
    rules: [], range, todayIso: TODAY, currency: 'BDT', ...o,
  });
const cut = (categoryKey: string, percent: number) => ({ cuts: [{ categoryKey, percent }] });

describe('simulateWhatIf', () => {
  const dining = () =>
    basis({
      accounts: [account({ openingBalance: 1_200_000 })],
      transactions: [
        tx({ categoryId: 'dining', amount: 300_000 }),
        tx({ categoryId: 'housing', amount: 300_000 }),
      ],
    });

  it('cuts one category', () => {
    const r = simulateWhatIf(dining(), cut('dining', 50));
    expect(r.current).toMatchObject({ monthlyBurnMinor: 600_000, runwayDays: 30, zeroCrossDate: '2026-06-29' });
    expect(r.scenario).toMatchObject({ monthlyBurnMinor: 450_000, runwayDays: 40, zeroCrossDate: '2026-07-09' });
    expect(r.monthlyDifferenceMinor).toBe(150_000);
    expect(r.runwayDaysDifference).toBe(10);
  });

  it('changes nothing for an empty, zero, negative or unknown cut', () => {
    const b = dining();
    for (const s of [{ cuts: [] }, cut('dining', 0), cut('dining', -20), cut('dining', NaN), cut('nope', 50)]) {
      const r = simulateWhatIf(b, s);
      expect(r.scenario).toEqual(r.current);
      expect(r.monthlyDifferenceMinor).toBe(0);
    }
  });

  it('clamps cuts over 100% and bad amounts', () => {
    const b = dining();
    expect(simulateWhatIf(b, cut('dining', 250))).toEqual(simulateWhatIf(b, cut('dining', 100)));
    expect(normalizeCutPercent(Infinity)).toBe(0);
    expect(normalizeChangeMinor(-5)).toBe(0);
    expect(normalizeChangeMinor(NaN)).toBe(0);
    expect(normalizeChangeMinor(10.6)).toBe(11);
  });

  it('adds monthly and one-off changes', () => {
    const b = dining();
    const run = (direction: 'income' | 'expense', frequency: 'monthly' | 'one-off', amountMinor: number) =>
      simulateWhatIf(b, { cuts: [], change: { direction, frequency, amountMinor } });
    expect(run('income', 'monthly', 300_000).scenario.runwayDays).toBe(60);
    expect(run('expense', 'monthly', 600_000).scenario.runwayDays).toBe(15);
    expect(run('income', 'monthly', 600_000).scenario).toMatchObject({ runwayDays: null, zeroCrossDate: null });
    expect(run('income', 'one-off', 600_000)).toMatchObject({
      monthlyDifferenceMinor: 0, scenario: { runwayDays: 60, monthlyBurnMinor: 600_000 },
    });
    expect(run('expense', 'one-off', 5_000_000).scenario).toMatchObject({ runwayDays: 0, zeroCrossDate: '2026-05-30' });
  });

  it('handles no spending, all spending cut, and an account already at zero', () => {
    const none = simulateWhatIf(basis({ accounts: [account({ openingBalance: 500 })] }), { cuts: [] });
    expect(none.current).toMatchObject({ runwayDays: null, zeroCrossDate: null });
    expect(none.runwayDaysDifference).toBeNull();

    const all = simulateWhatIf(dining(), {
      cuts: [{ categoryKey: 'dining', percent: 100 }, { categoryKey: 'housing', percent: 100 }],
    });
    expect(all.scenario).toMatchObject({ monthlyBurnMinor: 0, runwayDays: null, zeroCrossDate: null });

    const broke = simulateWhatIf(basis({ transactions: [tx({ categoryId: 'dining' })] }), cut('dining', 50));
    expect(broke.current).toMatchObject({ runwayDays: 0, zeroCrossDate: '2026-05-30' });
    expect(broke.scenario).toMatchObject({ runwayDays: 0, zeroCrossDate: '2026-05-30' });
  });

  it('is deterministic and does not mutate the basis', () => {
    const b = dining();
    const before = JSON.stringify(b);
    expect(simulateWhatIf(b, cut('dining', 33.3))).toEqual(simulateWhatIf(b, cut('dining', 33.3)));
    expect(JSON.stringify(b)).toBe(before);
  });
});

describe('recurring expenses', () => {
  const funded = [account({ openingBalance: 2_000_000 })];

  it('cuts a logged rule once, from the baseline', () => {
    const b = basis({
      accounts: funded,
      transactions: [tx({ kind: 'recurring_instance', categoryId: 'housing', amount: 300_000, sourceRuleId: 'rent' })],
      rules: [rule()],
    });
    expect(b.categories[0]).toMatchObject({ ruleIds: ['rent'], unseenRuleShare: 0 });
    const r = simulateWhatIf(b, cut('housing', 50));
    expect(r.monthlyDifferenceMinor).toBe(150_000);
    // Same date as saving exactly 150,000 a month with the rule left whole.
    const expected = projectBalance({
      startingBalance: b.liquidMinor, baselineNetMinor: -5_000, rules: b.rules, todayIso: TODAY,
      horizonDays: WHAT_IF_HORIZON_DAYS,
    });
    expect(r.scenario.zeroCrossDate).toBe(expected.zeroCrossDate);
  });

  it('cuts a rule that is not in recent spending through its scheduled payments', () => {
    const b = basis({ accounts: funded, rules: [rule()] });
    expect(b.categories[0]).toMatchObject({ key: 'housing', rangeSpendMinor: 0, unseenRuleShare: 1 });
    const r = simulateWhatIf(b, cut('housing', 100));
    expect(r.current.zeroCrossDate).not.toBeNull();
    expect(r.scenario.zeroCrossDate).toBeNull();
    expect(r.monthlyDifferenceMinor).toBe(0);
  });

  it('only cuts the uncovered part of a partly logged rule and skips paused rules', () => {
    const transactions = [tx({ categoryId: 'housing', amount: 100_000 })];
    expect(basis({ transactions, rules: [rule()] }).categories[0]?.unseenRuleShare).toBeCloseTo(2 / 3);
    expect(basis({ transactions, rules: [rule({ pausedAt: stamp })] }).categories[0]?.ruleIds).toEqual([]);
  });
});

describe('buildWhatIfBasis', () => {
  it('ignores transfers as spending and skips accounts left out of runway', () => {
    const b = basis({
      accounts: [account({ openingBalance: 1_000 }), account({ id: 'B', openingBalance: 9_000, includeInRunway: false })],
      transactions: [tx({ kind: 'transfer', amount: 400, toAccountId: 'B' })],
    });
    expect(b).toMatchObject({ liquidMinor: 600, rangeSpendMinor: 0, categories: [] });
  });

  it('keeps spend from burn-excluded accounts in the total but does not let it be cut', () => {
    const b = basis({
      accounts: [account({ openingBalance: 10_000 }), account({ id: 'B', includeInBurn: false })],
      transactions: [
        tx({ categoryId: 'dining', amount: 3_000 }),
        tx({ categoryId: 'dining', amount: 3_000, accountId: 'B' }),
      ],
    });
    expect(b).toMatchObject({ rangeSpendMinor: 6_000, hasLockedSpend: true });
    expect(b.categories[0]?.rangeSpendMinor).toBe(3_000);
    expect(simulateWhatIf(b, cut('dining', 100)).scenario.monthlyBurnMinor).toBe(3_000);
  });

  it('never adds another currency', () => {
    const b = basis({
      accounts: [account({ openingBalance: 1_000 }), account({ id: 'U', currency: 'USD', openingBalance: 7_000 })],
      transactions: [tx({ amount: 100 }), tx({ amount: 50, currency: 'USD', accountId: 'U' })],
      rules: [rule({ currency: 'USD' })],
    });
    expect(b).toMatchObject({ liquidMinor: 900, rangeSpendMinor: 100, rules: [], hasOtherCurrencies: true });
  });
});
