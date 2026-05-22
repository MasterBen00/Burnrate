'use client';

import { useState, useTransition } from 'react';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { createTransaction } from '@/features/expenses/actions';
import { toMinorUnits } from '@/core/lib/money';
import { DEFAULT_CURRENCY, DEFAULT_TIMEZONE } from '@/core/config/constants';

const FormSchema = z.object({
  kind: z.enum(['expense', 'income']),
  amount: z
    .string()
    .min(1, 'Required')
    .refine((v) => !Number.isNaN(Number(v)) && Number(v) > 0, 'Must be a positive number'),
  note: z.string().max(500).optional(),
  date: z.string().min(1),
});
type FormValues = z.infer<typeof FormSchema>;

type Props = {
  accountId: string;
  categoryId: string;
  currency?: string;
};

export function QuickAddForm({ accountId, categoryId, currency = DEFAULT_CURRENCY }: Props) {
  const [isPending, startTransition] = useTransition();
  const [status, setStatus] = useState<{ kind: 'idle' } | { kind: 'ok'; at: number } | { kind: 'err'; msg: string }>({
    kind: 'idle',
  });

  const todayLocal = new Date().toISOString().slice(0, 10);

  const {
    register,
    handleSubmit,
    reset,
    formState: { errors },
  } = useForm<FormValues>({
    resolver: zodResolver(FormSchema),
    defaultValues: { kind: 'expense', amount: '', note: '', date: todayLocal },
  });

  const onSubmit = (values: FormValues) => {
    const occurredAt = new Date(values.date + 'T12:00:00Z').toISOString();
    const amountMinor = toMinorUnits(Number(values.amount), currency);

    startTransition(async () => {
      try {
        await createTransaction({
          kind: values.kind,
          amount: amountMinor,
          currency,
          accountId,
          categoryId,
          note: values.note?.trim() ? values.note.trim() : null,
          occurredAt,
          timezone: DEFAULT_TIMEZONE,
        });
        reset({ kind: values.kind, amount: '', note: '', date: todayLocal });
        setStatus({ kind: 'ok', at: Date.now() });
      } catch (e) {
        setStatus({ kind: 'err', msg: e instanceof Error ? e.message : 'Failed to save' });
      }
    });
  };

  return (
    <form onSubmit={handleSubmit(onSubmit)} className="space-y-4">
      <div className="flex gap-2" role="radiogroup" aria-label="Transaction kind">
        {(['expense', 'income'] as const).map((k) => (
          <label
            key={k}
            className="flex-1 cursor-pointer rounded-md border border-border px-3 py-2 text-center text-sm capitalize has-[:checked]:border-accent has-[:checked]:bg-accent has-[:checked]:text-accent-foreground"
          >
            <input type="radio" value={k} className="sr-only" {...register('kind')} />
            {k}
          </label>
        ))}
      </div>

      <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
        <div className="space-y-1.5">
          <Label htmlFor="amount">Amount ({currency})</Label>
          <Input
            id="amount"
            inputMode="decimal"
            placeholder="0"
            autoComplete="off"
            autoFocus
            {...register('amount')}
          />
          {errors.amount && <p className="text-xs text-danger">{errors.amount.message}</p>}
        </div>
        <div className="space-y-1.5">
          <Label htmlFor="date">Date</Label>
          <Input id="date" type="date" {...register('date')} />
        </div>
      </div>

      <div className="space-y-1.5">
        <Label htmlFor="note">Note (optional)</Label>
        <Input id="note" placeholder="e.g. Iftar with family" {...register('note')} />
      </div>

      <div className="flex items-center gap-3">
        <Button type="submit" disabled={isPending} className="min-w-28">
          {isPending ? 'Saving…' : 'Add'}
        </Button>
        {status.kind === 'ok' && <span className="text-xs text-positive">Saved.</span>}
        {status.kind === 'err' && <span className="text-xs text-danger">{status.msg}</span>}
      </div>
    </form>
  );
}
