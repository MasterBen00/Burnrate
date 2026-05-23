'use client';

import { useMemo, useState, useTransition } from 'react';
import { useForm } from 'react-hook-form';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Select } from '@/components/ui/select';
import { createRecurringRule } from '@/features/recurring/actions';
import { invalidateSync } from '@/core/dexie/sync';
import { toMinorUnits } from '@/core/lib/money';
import { CADENCE_LABELS, DAY_OF_WEEK_LABELS } from '@/features/recurring/labels';
import { RecurringRuleBasicsInputSchema, type RecurringRuleBasicsInput } from '@/features/recurring/dto';

export type AccountOption = { id: string; name: string; currency: string };
export type CategoryOption = { id: string; name: string; depth: 0 | 1 };

type Props = {
  accounts: AccountOption[];
  categories: CategoryOption[];
};

type FormShape = {
  label: string;
  amount: string;
  accountId: string;
  categoryId: string;
  kind: 'expense' | 'income';
  cadence: 'daily' | 'weekly' | 'monthly' | 'yearly';
  dayOfMonth: string;
  dayOfWeek: string;
  startDate: string;
  endDate: string;
};

export function AddRuleForm({ accounts, categories }: Props) {
  const [isPending, startTransition] = useTransition();
  const [status, setStatus] = useState<{ kind: 'idle' } | { kind: 'ok' } | { kind: 'err'; msg: string }>({
    kind: 'idle',
  });

  const today = new Date().toISOString().slice(0, 10);

  const { register, handleSubmit, reset, watch, formState: { errors } } = useForm<FormShape>({
    defaultValues: {
      label: '',
      amount: '',
      accountId: accounts[0]?.id ?? '',
      categoryId: '',
      kind: 'expense',
      cadence: 'monthly',
      dayOfMonth: '',
      dayOfWeek: '',
      startDate: today,
      endDate: '',
    },
  });

  const cadence = watch('cadence');
  const accountId = watch('accountId');
  const currency = useMemo(
    () => accounts.find((a) => a.id === accountId)?.currency ?? 'BDT',
    [accountId, accounts],
  );

  const onSubmit = (values: FormShape) => {
    const amountMajor = Number(values.amount);
    if (!Number.isFinite(amountMajor) || amountMajor <= 0) {
      setStatus({ kind: 'err', msg: 'Amount must be a positive number.' });
      return;
    }
    const input: RecurringRuleBasicsInput = RecurringRuleBasicsInputSchema.parse({
      label: values.label.trim(),
      amount: toMinorUnits(amountMajor, currency),
      currency,
      accountId: values.accountId,
      categoryId: values.categoryId || null,
      kind: values.kind,
      cadence: values.cadence,
      dayOfMonth: values.cadence === 'monthly' || values.cadence === 'yearly' ? Number(values.dayOfMonth) : null,
      dayOfWeek: values.cadence === 'weekly' ? Number(values.dayOfWeek) : null,
      startDate: new Date(values.startDate + 'T12:00:00Z').toISOString(),
      endDate: values.endDate ? new Date(values.endDate + 'T12:00:00Z').toISOString() : null,
    });

    startTransition(async () => {
      try {
        await createRecurringRule(input);
        invalidateSync();
        reset({
          label: '',
          amount: '',
          accountId: values.accountId,
          categoryId: values.categoryId,
          kind: values.kind,
          cadence: values.cadence,
          dayOfMonth: values.dayOfMonth,
          dayOfWeek: values.dayOfWeek,
          startDate: today,
          endDate: '',
        });
        setStatus({ kind: 'ok' });
      } catch (e) {
        setStatus({ kind: 'err', msg: e instanceof Error ? e.message : 'Failed to save' });
      }
    });
  };

  return (
    <form onSubmit={handleSubmit(onSubmit)} className="space-y-4">
      <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
        <div className="space-y-1.5">
          <Label htmlFor="label">Label</Label>
          <Input id="label" placeholder="e.g. Rent" autoComplete="off" {...register('label', { required: true })} />
          {errors.label && <p className="text-xs text-danger">Required</p>}
        </div>
        <div className="space-y-1.5">
          <Label htmlFor="amount">Amount ({currency})</Label>
          <Input id="amount" inputMode="decimal" placeholder="0" {...register('amount', { required: true })} />
          {errors.amount && <p className="text-xs text-danger">Required</p>}
        </div>
      </div>

      <div className="grid grid-cols-1 items-end gap-3 sm:grid-cols-2">
        <div className="space-y-1.5">
          <Label htmlFor="accountId">Account</Label>
          <Select id="accountId" {...register('accountId', { required: true })}>
            {accounts.map((a) => (
              <option key={a.id} value={a.id}>{a.name}</option>
            ))}
          </Select>
        </div>
        <div className="space-y-1.5">
          <Label htmlFor="categoryId" className="flex items-center gap-1.5">
            <span>Category</span>
            <span className="text-[9px] normal-case tracking-normal text-fg-subtle">optional</span>
          </Label>
          <Select id="categoryId" {...register('categoryId')}>
            <option value="">— none —</option>
            {categories.map((c) => (
              <option key={c.id} value={c.id}>
                {c.depth === 1 ? '    ' : ''}{c.name}
              </option>
            ))}
          </Select>
        </div>
      </div>

      <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
        <div className="space-y-1.5">
          <Label htmlFor="kind">Kind</Label>
          <Select id="kind" {...register('kind')}>
            <option value="expense">Expense</option>
            <option value="income">Income</option>
          </Select>
        </div>
        <div className="space-y-1.5">
          <Label htmlFor="cadence">Cadence</Label>
          <Select id="cadence" {...register('cadence')}>
            {(['daily', 'weekly', 'monthly', 'yearly'] as const).map((c) => (
              <option key={c} value={c}>{CADENCE_LABELS[c]}</option>
            ))}
          </Select>
        </div>
      </div>

      {(cadence === 'monthly' || cadence === 'yearly') && (
        <div className="space-y-1.5">
          <Label htmlFor="dayOfMonth">Day of month</Label>
          <Input id="dayOfMonth" inputMode="numeric" min={1} max={31} type="number" {...register('dayOfMonth', { required: true })} />
        </div>
      )}

      {cadence === 'weekly' && (
        <div className="space-y-1.5">
          <Label htmlFor="dayOfWeek">Day of week</Label>
          <Select id="dayOfWeek" {...register('dayOfWeek', { required: true })}>
            <option value="">Select…</option>
            {DAY_OF_WEEK_LABELS.map((d, i) => (
              <option key={i} value={i}>{d}</option>
            ))}
          </Select>
        </div>
      )}

      <div className="grid grid-cols-1 items-end gap-3 sm:grid-cols-2">
        <div className="space-y-1.5">
          <Label htmlFor="startDate">Starts</Label>
          <Input id="startDate" type="date" {...register('startDate', { required: true })} />
        </div>
        <div className="space-y-1.5">
          <Label htmlFor="endDate" className="flex items-center gap-1.5">
            <span>Ends</span>
            <span className="text-[9px] normal-case tracking-normal text-fg-subtle">optional</span>
          </Label>
          <Input id="endDate" type="date" {...register('endDate')} />
        </div>
      </div>

      <div className="flex items-center gap-3">
        <Button type="submit" disabled={isPending} className="min-w-28">
          {isPending ? 'Saving…' : 'Add rule'}
        </Button>
        {status.kind === 'ok' && <span className="text-xs text-positive">Added.</span>}
        {status.kind === 'err' && <span className="text-xs text-danger">{status.msg}</span>}
      </div>
    </form>
  );
}
