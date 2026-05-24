'use client';

import { useState, useTransition } from 'react';
import { useRouter } from 'next/navigation';
import { Pencil, Save, Trash2, X as XIcon } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Select } from '@/components/ui/select';
import { Money } from '@/components/ui/money';
import { toMajorUnits, toMinorUnits } from '@/core/lib/money';
import { setBudget, removeBudget } from '@/features/budgets/actions';
import type { BudgetStatus } from '@/features/budgets/analytics';

type Props = {
  categoryId: string;
  categoryName: string;
  amount: number;
  currency: string;
  spentMinor: number;
  percent: number;
  daysLeftInMonth: number;
  status: BudgetStatus;
};

const CURRENCIES = ['BDT', 'USD', 'EUR', 'GBP', 'INR', 'JPY'];

const BAR_BY_STATUS: Record<BudgetStatus, string> = {
  'on-track': 'bg-accent',
  warning: 'bg-warning',
  exceeded: 'bg-danger',
};

const PILL_BY_STATUS: Record<BudgetStatus, string> = {
  'on-track': 'bg-accent-soft text-accent',
  warning: 'bg-warning/15 text-warning',
  exceeded: 'bg-negative/15 text-negative',
};

const LABEL_BY_STATUS: Record<BudgetStatus, string> = {
  'on-track': 'On track',
  warning: 'Watch',
  exceeded: 'Over',
};

export function BudgetRow(props: Props) {
  const router = useRouter();
  const [pending, startTransition] = useTransition();
  const [editing, setEditing] = useState(false);
  const [amount, setAmount] = useState(toMajorUnits(props.amount, props.currency).toString());
  const [currency, setCurrency] = useState(props.currency);
  const [err, setErr] = useState<string | null>(null);

  function onSave() {
    setErr(null);
    const num = Number(amount);
    if (Number.isNaN(num) || num <= 0) {
      setErr('Amount must be positive.');
      return;
    }
    startTransition(async () => {
      try {
        await setBudget({
          categoryId: props.categoryId,
          amount: toMinorUnits(num, currency),
          currency,
        });
        setEditing(false);
        router.refresh();
      } catch (e) {
        setErr(e instanceof Error ? e.message : 'Failed to save');
      }
    });
  }

  function onRemove() {
    startTransition(async () => {
      await removeBudget({ categoryId: props.categoryId });
      router.refresh();
    });
  }

  const widthPct = Math.min(100, props.percent);

  return (
    <li className="rounded-lg border border-border bg-bg-elev-1 p-4">
      <div className="mb-2 flex flex-wrap items-baseline justify-between gap-2">
        <div className="flex items-center gap-2">
          <span className="font-medium text-foreground">{props.categoryName}</span>
          <span
            className={
              'rounded-sm px-2 py-0.5 text-[10px] font-medium uppercase tracking-[0.08em] ' +
              PILL_BY_STATUS[props.status]
            }
          >
            {LABEL_BY_STATUS[props.status]}
          </span>
        </div>
        <div className="text-xs text-fg-muted numeric">
          {props.daysLeftInMonth}d left in month
        </div>
      </div>

      {editing ? (
        <div className="mt-2 flex flex-wrap items-end gap-2">
          <div className="space-y-1">
            <Label htmlFor={`row-amount-${props.categoryId}`} className="text-xs">
              Monthly cap
            </Label>
            <Input
              id={`row-amount-${props.categoryId}`}
              inputMode="decimal"
              className="w-32"
              value={amount}
              onChange={(e) => setAmount(e.target.value)}
            />
          </div>
          <div className="space-y-1">
            <Label htmlFor={`row-currency-${props.categoryId}`} className="text-xs">
              Currency
            </Label>
            <Select
              id={`row-currency-${props.categoryId}`}
              value={currency}
              onChange={(e) => setCurrency(e.target.value)}
              className="w-24"
            >
              {CURRENCIES.map((c) => (
                <option key={c} value={c}>
                  {c}
                </option>
              ))}
            </Select>
          </div>
          <Button type="button" size="sm" onClick={onSave} disabled={pending}>
            <Save className="h-3.5 w-3.5" />
            Save
          </Button>
          <Button
            type="button"
            size="sm"
            variant="outline"
            onClick={() => setEditing(false)}
            disabled={pending}
          >
            <XIcon className="h-3.5 w-3.5" />
            Cancel
          </Button>
          {err ? <p className="w-full text-xs text-danger">{err}</p> : null}
        </div>
      ) : (
        <>
          <div className="mb-2 flex flex-wrap items-baseline justify-between gap-2 text-sm">
            <div className="text-fg-muted">
              <Money minor={props.spentMinor} currency={props.currency} className="text-foreground" />
              {' / '}
              <Money minor={props.amount} currency={props.currency} />
              <span className="ml-2 numeric text-xs">{Math.round(props.percent)}%</span>
            </div>
            <div className="flex items-center gap-1">
              <Button
                type="button"
                size="sm"
                variant="ghost"
                onClick={() => setEditing(true)}
                disabled={pending}
              >
                <Pencil className="h-3.5 w-3.5" />
                Edit
              </Button>
              <Button
                type="button"
                size="sm"
                variant="ghost"
                className="text-fg-muted hover:text-danger"
                onClick={onRemove}
                disabled={pending}
              >
                <Trash2 className="h-3.5 w-3.5" />
              </Button>
            </div>
          </div>
          <div className="h-2 w-full overflow-hidden rounded-full bg-bg-elev-2">
            <div
              className={'h-full ' + BAR_BY_STATUS[props.status]}
              style={{ width: `${widthPct}%` }}
            />
          </div>
        </>
      )}
    </li>
  );
}
