'use client';

import { useMemo, useState } from 'react';
import { Plus, X } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Select } from '@/components/ui/select';
import {
  simulateWhatIf,
  type WhatIfBasis,
  type WhatIfOutcome,
  type WhatIfScenario,
} from '@/core/analytics/metrics/whatIf';
import { formatMoneyDisplay, toMinorUnits } from '@/core/lib/money';

type Cut = { categoryKey: string; percent: string };
type Change = NonNullable<WhatIfScenario['change']>;

const DEFAULT_CUT = '30';

function cutHint(raw: string): string | null {
  if (raw.trim() === '') return null;
  const value = Number(raw);
  if (!Number.isFinite(value)) return 'Enter a number from 0 to 100.';
  if (value < 0) return 'A cut can’t be negative, so this counts as 0%.';
  if (value > 100) return 'You can’t cut more than all of it, so this counts as 100%.';
  return null;
}

function amountHint(raw: string): string | null {
  if (raw.trim() === '') return null;
  const value = Number(raw);
  if (!Number.isFinite(value)) return 'Enter a plain number.';
  if (value < 0) return 'Use a positive amount and choose income or expense. This counts as 0.';
  return null;
}

export function WhatIfSimulator({ basis }: { basis: WhatIfBasis }) {
  const { currency } = basis;
  const [cuts, setCuts] = useState<Cut[]>([]);
  const [picked, setPicked] = useState('');
  const [direction, setDirection] = useState<Change['direction']>('income');
  const [frequency, setFrequency] = useState<Change['frequency']>('monthly');
  const [amount, setAmount] = useState('');

  const result = useMemo(
    () =>
      simulateWhatIf(basis, {
        cuts: cuts.map((c) => ({ categoryKey: c.categoryKey, percent: Number(c.percent) })),
        change: { direction, frequency, amountMinor: toMinorUnits(Number(amount), currency) },
      }),
    [basis, cuts, direction, frequency, amount, currency],
  );

  const byKey = new Map(basis.categories.map((c) => [c.key, c] as const));
  const available = basis.categories.filter((c) => !cuts.some((cut) => cut.categoryKey === c.key));
  const selected = available.some((c) => c.key === picked) ? picked : (available[0]?.key ?? '');
  const changeHint = amountHint(amount);

  const setPercent = (key: string, percent: string) =>
    setCuts((prev) => prev.map((c) => (c.categoryKey === key ? { ...c, percent } : c)));

  const reset = () => {
    setCuts([]);
    setPicked('');
    setDirection('income');
    setFrequency('monthly');
    setAmount('');
  };

  return (
    <div className="grid items-start gap-6 lg:grid-cols-[minmax(0,1fr)_minmax(0,1fr)]">
      <Card>
        <CardHeader className="flex-row items-center justify-between space-y-0">
          <CardTitle>Your changes</CardTitle>
          <Button
            type="button"
            variant="ghost"
            size="sm"
            className="h-11 sm:h-9"
            disabled={cuts.length === 0 && amount === ''}
            onClick={reset}
          >
            Reset
          </Button>
        </CardHeader>
        <CardContent className="space-y-6">
          <section className="space-y-3" aria-label="Spending cuts">
            {basis.categories.length === 0 ? (
              <p className="text-sm text-muted-foreground">
                No spending to cut in this period. You can still try an income or expense change below.
              </p>
            ) : available.length > 0 ? (
              <div className="flex items-end gap-2">
                <div className="min-w-0 flex-1 space-y-1">
                  <Label htmlFor="what-if-category">Spend less on</Label>
                  <Select
                    id="what-if-category"
                    className="h-11"
                    value={selected}
                    onChange={(e) => setPicked(e.target.value)}
                  >
                    {available.map((c) => (
                      <option key={c.key} value={c.key}>
                        {c.name} ({formatMoneyDisplay(c.rangeSpendMinor, currency)})
                      </option>
                    ))}
                  </Select>
                </div>
                <Button
                  type="button"
                  className="h-11"
                  onClick={() => setCuts((prev) => [...prev, { categoryKey: selected, percent: DEFAULT_CUT }])}
                >
                  <Plus className="h-4 w-4" aria-hidden />
                  Add
                </Button>
              </div>
            ) : null}

            {cuts.length > 0 && (
              <ul className="divide-y divide-border rounded-md border border-border">
                {cuts.map((cut) => {
                  const category = byKey.get(cut.categoryKey);
                  if (!category) return null;
                  const id = `what-if-cut-${cut.categoryKey}`;
                  const hint = cutHint(cut.percent);
                  return (
                    <li key={cut.categoryKey} className="space-y-1 px-3 py-2">
                      <div className="flex items-center gap-2">
                        <label htmlFor={id} className="min-w-0 flex-1 text-sm text-foreground">
                          <span className="block truncate">{category.name}</span>
                          <span className="block text-xs text-muted-foreground">
                            {formatMoneyDisplay(category.rangeSpendMinor, currency)} in this period
                          </span>
                          <span className="sr-only">, percent to cut</span>
                        </label>
                        <Input
                          id={id}
                          type="number"
                          inputMode="decimal"
                          min={0}
                          max={100}
                          className="numeric h-11 w-20 text-right"
                          value={cut.percent}
                          onChange={(e) => setPercent(cut.categoryKey, e.target.value)}
                          aria-invalid={hint !== null}
                          aria-describedby={hint ? `${id}-hint` : undefined}
                        />
                        <span className="text-sm text-muted-foreground" aria-hidden>
                          %
                        </span>
                        <Button
                          type="button"
                          variant="ghost"
                          size="icon"
                          className="h-11 w-11 shrink-0"
                          aria-label={`Remove ${category.name}`}
                          onClick={() => setCuts((prev) => prev.filter((c) => c.categoryKey !== cut.categoryKey))}
                        >
                          <X className="h-4 w-4" aria-hidden />
                        </Button>
                      </div>
                      {hint && (
                        <p id={`${id}-hint`} className="text-xs text-danger">
                          {hint}
                        </p>
                      )}
                    </li>
                  );
                })}
              </ul>
            )}
          </section>

          <section className="space-y-3 border-t border-border pt-5" aria-label="Income or expense change">
            <div className="grid grid-cols-2 gap-2">
              <div className="space-y-1">
                <Label htmlFor="what-if-direction">Add</Label>
                <Select
                  id="what-if-direction"
                  className="h-11"
                  value={direction}
                  onChange={(e) => setDirection(e.target.value === 'expense' ? 'expense' : 'income')}
                >
                  <option value="income">Extra income</option>
                  <option value="expense">Extra expense</option>
                </Select>
              </div>
              <div className="space-y-1">
                <Label htmlFor="what-if-frequency">How often</Label>
                <Select
                  id="what-if-frequency"
                  className="h-11"
                  value={frequency}
                  onChange={(e) => setFrequency(e.target.value === 'one-off' ? 'one-off' : 'monthly')}
                >
                  <option value="monthly">Every month</option>
                  <option value="one-off">Once, today</option>
                </Select>
              </div>
            </div>
            <div className="space-y-1">
              <Label htmlFor="what-if-amount">Amount ({currency})</Label>
              <Input
                id="what-if-amount"
                inputMode="decimal"
                placeholder="0"
                className="h-11"
                value={amount}
                onChange={(e) => setAmount(e.target.value)}
                aria-invalid={changeHint !== null}
                aria-describedby={changeHint ? 'what-if-amount-hint' : undefined}
              />
              {changeHint && (
                <p id="what-if-amount-hint" className="text-xs text-danger">
                  {changeHint}
                </p>
              )}
            </div>
          </section>
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle>Result</CardTitle>
        </CardHeader>
        <CardContent className="space-y-5">
          <div role="status" aria-live="polite" className="space-y-5">
            <div className="grid grid-cols-2 gap-4">
              <RunwayFigure label="Current runway" outcome={result.current} />
              <RunwayFigure label="New runway" outcome={result.scenario} />
            </div>
            <dl className="divide-y divide-border border-y border-border text-sm">
              <ResultRow label="Runway change" value={daysDifference(result.runwayDaysDifference)} />
              <ResultRow
                label="Monthly difference"
                value={monthlyDifference(result.monthlyDifferenceMinor, currency)}
              />
              <ResultRow label="Current zero date" value={zeroDate(result.current)} />
              <ResultRow label="New zero date" value={zeroDate(result.scenario)} />
            </dl>
          </div>
          <div className="space-y-2 text-xs text-muted-foreground">
            <p>
              Runway is your available money divided by spending, as on the dashboard. It leaves out the income you
              already earn. Extra monthly income you enter here is set against spending.
            </p>
            <p>
              The zero date comes from the balance projection, which also counts your usual income and scheduled
              recurring rules, so it can differ from the runway.
            </p>
            {basis.hasOtherCurrencies && (
              <p className="text-foreground">
                Only {currency} is included here. The dashboard adds every currency together, so its runway may differ.
              </p>
            )}
            {basis.hasLockedSpend && (
              <p>Spending from accounts left out of burn still counts, as on the dashboard, but can’t be cut here.</p>
            )}
          </div>
        </CardContent>
      </Card>
    </div>
  );
}

function RunwayFigure({ label, outcome }: { label: string; outcome: WhatIfOutcome }) {
  const { runwayDays, liquidMinor, monthlyBurnMinor } = outcome;
  const note =
    liquidMinor <= 0
      ? 'already at zero'
      : runwayDays !== null
        ? runwayDays === 1
          ? 'day'
          : 'days'
        : monthlyBurnMinor < 0
          ? 'extra income covers spending'
          : 'no net spending';
  return (
    <div className="min-w-0">
      <p className="text-[10px] font-semibold uppercase tracking-[0.12em] text-muted-foreground">{label}</p>
      <p className="numeric mt-2 truncate text-4xl font-semibold leading-none text-foreground sm:text-5xl">
        {runwayDays ?? '—'}
      </p>
      <p className="mt-1 text-xs text-muted-foreground">{note}</p>
    </div>
  );
}

function ResultRow({ label, value }: { label: string; value: string }) {
  return (
    <div className="flex items-baseline justify-between gap-4 py-2.5">
      <dt className="text-muted-foreground">{label}</dt>
      <dd className="numeric text-right font-medium text-foreground">{value}</dd>
    </div>
  );
}

function daysDifference(days: number | null): string {
  if (days === null) return '—';
  if (days === 0) return 'No change';
  return `${Math.abs(days)} ${Math.abs(days) === 1 ? 'day' : 'days'} ${days > 0 ? 'longer' : 'shorter'}`;
}

function monthlyDifference(minor: number, currency: string): string {
  if (minor === 0) return 'No change';
  return `${formatMoneyDisplay(Math.abs(minor), currency)} ${minor > 0 ? 'better' : 'worse'}`;
}

function zeroDate(outcome: WhatIfOutcome): string {
  return outcome.zeroCrossDate ?? 'Not within 2 years';
}
