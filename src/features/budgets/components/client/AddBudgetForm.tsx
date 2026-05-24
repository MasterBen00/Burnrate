'use client';

import { useMemo, useState, useTransition } from 'react';
import { useRouter } from 'next/navigation';
import { Plus } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Select } from '@/components/ui/select';
import { toMinorUnits } from '@/core/lib/money';
import { setBudget } from '@/features/budgets/actions';

type CategoryOption = { id: string; name: string; depth: number };

type Props = {
  categories: CategoryOption[];
  alreadyBudgeted: Set<string>;
  defaultCurrency: string;
};

const CURRENCIES = ['BDT', 'USD', 'EUR', 'GBP', 'INR', 'JPY'];

export function AddBudgetForm({ categories, alreadyBudgeted, defaultCurrency }: Props) {
  const router = useRouter();
  const [pending, startTransition] = useTransition();
  const [err, setErr] = useState<string | null>(null);

  const available = useMemo(
    () => categories.filter((c) => !alreadyBudgeted.has(c.id)),
    [categories, alreadyBudgeted],
  );

  const [categoryId, setCategoryId] = useState<string>(available[0]?.id ?? '');
  const [amount, setAmount] = useState<string>('');
  const [currency, setCurrency] = useState<string>(defaultCurrency);

  if (available.length === 0) {
    return (
      <p className="text-sm text-muted-foreground">
        Every category already has a budget. Edit any of them on the right, or remove one
        to free up a slot.
      </p>
    );
  }

  function onSubmit(e: React.FormEvent) {
    e.preventDefault();
    setErr(null);
    const num = Number(amount);
    if (!categoryId) {
      setErr('Pick a category.');
      return;
    }
    if (Number.isNaN(num) || num <= 0) {
      setErr('Amount must be positive.');
      return;
    }
    startTransition(async () => {
      try {
        await setBudget({ categoryId, amount: toMinorUnits(num, currency), currency });
        setAmount('');
        const remaining = available.filter((c) => c.id !== categoryId);
        setCategoryId(remaining[0]?.id ?? '');
        router.refresh();
      } catch (e) {
        setErr(e instanceof Error ? e.message : 'Failed to save');
      }
    });
  }

  return (
    <form onSubmit={onSubmit} className="space-y-3">
      <div className="space-y-1">
        <Label htmlFor="budget-category">Category</Label>
        <Select
          id="budget-category"
          value={categoryId}
          onChange={(e) => setCategoryId(e.target.value)}
        >
          {available.map((c) => (
            <option key={c.id} value={c.id}>
              {'  '.repeat(c.depth) + c.name}
            </option>
          ))}
        </Select>
      </div>

      <div className="grid grid-cols-[1fr_auto] gap-2">
        <div className="space-y-1">
          <Label htmlFor="budget-amount">Monthly cap</Label>
          <Input
            id="budget-amount"
            inputMode="decimal"
            placeholder="0"
            value={amount}
            onChange={(e) => setAmount(e.target.value)}
          />
        </div>
        <div className="space-y-1">
          <Label htmlFor="budget-currency">Currency</Label>
          <Select
            id="budget-currency"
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
      </div>

      <Button type="submit" disabled={pending} className="w-full">
        <Plus className="h-4 w-4" />
        {pending ? 'Saving…' : 'Add budget'}
      </Button>

      {err ? <p className="text-xs text-danger">{err}</p> : null}
    </form>
  );
}
