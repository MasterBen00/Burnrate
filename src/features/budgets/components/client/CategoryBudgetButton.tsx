'use client';

import { useState, useTransition } from 'react';
import { useRouter } from 'next/navigation';
import { Coins, Trash2, Save, X as XIcon } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Select } from '@/components/ui/select';
import { Money } from '@/components/ui/money';
import { toMinorUnits, toMajorUnits } from '@/core/lib/money';
import { setBudget, removeBudget } from '@/features/budgets/actions';

type Props = {
  categoryId: string;
  currentAmount: number | null;
  currentCurrency: string | null;
  defaultCurrency: string;
};

export function CategoryBudgetButton({ categoryId, currentAmount, currentCurrency, defaultCurrency }: Props) {
  const router = useRouter();
  const [editing, setEditing] = useState(false);
  const [amount, setAmount] = useState(
    currentAmount !== null && currentCurrency ? toMajorUnits(currentAmount, currentCurrency).toString() : '',
  );
  const [currency, setCurrency] = useState(currentCurrency ?? defaultCurrency);
  const [pending, startTransition] = useTransition();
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
        await setBudget({ categoryId, amount: toMinorUnits(num, currency), currency });
        setEditing(false);
        router.refresh();
      } catch (e) {
        setErr(e instanceof Error ? e.message : 'Failed to save');
      }
    });
  }

  function onRemove() {
    startTransition(async () => {
      await removeBudget({ categoryId });
      router.refresh();
    });
  }

  if (editing) {
    return (
      <div className="mt-2 flex flex-wrap items-end gap-2">
        <div className="space-y-1">
          <Label htmlFor={`budget-amount-${categoryId}`}>Monthly cap</Label>
          <Input
            id={`budget-amount-${categoryId}`}
            inputMode="decimal"
            className="w-32"
            value={amount}
            onChange={(e) => setAmount(e.target.value)}
            placeholder="0"
          />
        </div>
        <div className="space-y-1">
          <Label htmlFor={`budget-currency-${categoryId}`}>Currency</Label>
          <Select
            id={`budget-currency-${categoryId}`}
            value={currency}
            onChange={(e) => setCurrency(e.target.value)}
            className="w-24"
          >
            {['BDT', 'USD', 'EUR', 'GBP', 'INR', 'JPY'].map((c) => (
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
        <Button type="button" size="sm" variant="outline" onClick={() => setEditing(false)} disabled={pending}>
          <XIcon className="h-3.5 w-3.5" />
          Cancel
        </Button>
        {err ? <p className="w-full text-xs text-danger">{err}</p> : null}
      </div>
    );
  }

  if (currentAmount !== null && currentCurrency) {
    return (
      <div className="mt-2 flex flex-wrap items-center gap-2 text-xs text-fg-muted">
        <span className="flex items-center gap-1">
          <Coins className="h-3.5 w-3.5" />
          Budget:
          <Money minor={currentAmount} currency={currentCurrency} className="ml-1 text-foreground" />
          <span className="ml-0.5">/mo</span>
        </span>
        <Button type="button" size="sm" variant="ghost" onClick={() => setEditing(true)} disabled={pending}>
          Edit
        </Button>
        <Button type="button" size="sm" variant="ghost" className="text-fg-muted hover:text-danger" onClick={onRemove} disabled={pending}>
          <Trash2 className="h-3.5 w-3.5" />
        </Button>
      </div>
    );
  }

  return (
    <div className="mt-2">
      <Button type="button" size="sm" variant="ghost" onClick={() => setEditing(true)} disabled={pending}>
        <Coins className="h-3.5 w-3.5" />
        Set monthly budget
      </Button>
    </div>
  );
}
