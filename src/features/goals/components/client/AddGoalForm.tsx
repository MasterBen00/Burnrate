'use client';

import { useState, useTransition } from 'react';
import { useRouter } from 'next/navigation';
import { Plus } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Select } from '@/components/ui/select';
import { toMinorUnits } from '@/core/lib/money';
import { createGoal } from '@/features/goals/actions';

type Props = {
  accounts: { id: string; name: string; currency: string }[];
  defaultCurrency: string;
};

export function AddGoalForm({ accounts, defaultCurrency }: Props) {
  const router = useRouter();
  const [label, setLabel] = useState('');
  const [amount, setAmount] = useState('');
  const [currency, setCurrency] = useState(defaultCurrency);
  const [targetDate, setTargetDate] = useState(() => {
    const d = new Date();
    d.setMonth(d.getMonth() + 6);
    return d.toISOString().slice(0, 10);
  });
  const [accountId, setAccountId] = useState('');
  const [pending, startTransition] = useTransition();
  const [err, setErr] = useState<string | null>(null);

  function onSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setErr(null);
    const trimmed = label.trim();
    const num = Number(amount);
    if (!trimmed) return setErr('Label required.');
    if (Number.isNaN(num) || num <= 0) return setErr('Amount must be positive.');
    if (!targetDate) return setErr('Target date required.');
    startTransition(async () => {
      try {
        await createGoal({
          label: trimmed,
          targetAmount: toMinorUnits(num, currency),
          currency,
          targetDate,
          accountId: accountId ? accountId : null,
        });
        setLabel('');
        setAmount('');
        router.refresh();
      } catch (e) {
        setErr(e instanceof Error ? e.message : 'Failed to create');
      }
    });
  }

  return (
    <form className="space-y-4" onSubmit={onSubmit}>
      <div className="space-y-1.5">
        <Label htmlFor="goal-label">Label</Label>
        <Input
          id="goal-label"
          placeholder="e.g. Emergency fund"
          value={label}
          onChange={(e) => setLabel(e.target.value)}
        />
      </div>
      <div className="grid grid-cols-1 items-end gap-3 sm:grid-cols-2">
        <div className="space-y-1.5">
          <Label htmlFor="goal-amount">Target amount</Label>
          <Input
            id="goal-amount"
            inputMode="decimal"
            placeholder="0"
            value={amount}
            onChange={(e) => setAmount(e.target.value)}
          />
        </div>
        <div className="space-y-1.5">
          <Label htmlFor="goal-currency">Currency</Label>
          <Select
            id="goal-currency"
            value={currency}
            onChange={(e) => setCurrency(e.target.value)}
          >
            {['BDT', 'USD', 'EUR', 'GBP', 'INR', 'JPY'].map((c) => (
              <option key={c} value={c}>
                {c}
              </option>
            ))}
          </Select>
        </div>
      </div>
      <div className="space-y-1.5">
        <Label htmlFor="goal-date">Target date</Label>
        <Input
          id="goal-date"
          type="date"
          value={targetDate}
          onChange={(e) => setTargetDate(e.target.value)}
        />
      </div>
      <div className="space-y-1.5">
        <Label htmlFor="goal-account" className="flex items-center gap-1.5">
          <span>Track via account</span>
          <span className="text-[9px] normal-case tracking-normal text-fg-subtle">optional</span>
        </Label>
        <Select
          id="goal-account"
          value={accountId}
          onChange={(e) => setAccountId(e.target.value)}
        >
          <option value="">All liquid accounts</option>
          {accounts.map((a) => (
            <option key={a.id} value={a.id}>
              {a.name}
            </option>
          ))}
        </Select>
      </div>
      <div className="flex items-center gap-3">
        <Button type="submit" disabled={pending}>
          <Plus className="h-4 w-4" />
          {pending ? 'Adding…' : 'Add goal'}
        </Button>
        {err ? <span className="text-xs text-danger">{err}</span> : null}
      </div>
    </form>
  );
}
