'use client';

import { useState, useTransition } from 'react';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Select } from '@/components/ui/select';
import { createAccount } from '@/features/accounts/actions';
import { toMinorUnits } from '@/core/lib/money';
import { ACCOUNT_TYPES, DEFAULT_CURRENCY } from '@/core/config/constants';

const FormSchema = z.object({
  name: z.string().min(1, 'Required').max(80),
  type: z.enum(ACCOUNT_TYPES),
  currency: z.string().length(3),
  openingBalance: z
    .string()
    .refine((v) => v === '' || !Number.isNaN(Number(v)), 'Must be a number'),
});
type FormValues = z.infer<typeof FormSchema>;

const TYPE_LABEL: Record<(typeof ACCOUNT_TYPES)[number], string> = {
  cash: 'Cash',
  bank: 'Bank',
  card: 'Card',
  savings: 'Savings',
  emergency: 'Emergency fund',
  bkash: 'bKash',
  nagad: 'Nagad',
  digital_wallet: 'Digital wallet',
};

export function AddAccountForm() {
  const [isPending, startTransition] = useTransition();
  const [status, setStatus] = useState<{ kind: 'idle' } | { kind: 'ok' } | { kind: 'err'; msg: string }>({
    kind: 'idle',
  });

  const {
    register,
    handleSubmit,
    reset,
    formState: { errors },
  } = useForm<FormValues>({
    resolver: zodResolver(FormSchema),
    defaultValues: { name: '', type: 'cash', currency: DEFAULT_CURRENCY, openingBalance: '0' },
  });

  const onSubmit = (values: FormValues) => {
    const openingMajor = values.openingBalance === '' ? 0 : Number(values.openingBalance);
    startTransition(async () => {
      try {
        await createAccount({
          name: values.name.trim(),
          type: values.type,
          currency: values.currency,
          openingBalance: toMinorUnits(openingMajor, values.currency),
          includeInBurn: true,
          includeInRunway: true,
        });
        reset({ name: '', type: 'cash', currency: values.currency, openingBalance: '0' });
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
          <Label htmlFor="name">Name</Label>
          <Input id="name" placeholder="e.g. City Bank" autoComplete="off" {...register('name')} />
          {errors.name && <p className="text-xs text-danger">{errors.name.message}</p>}
        </div>
        <div className="space-y-1.5">
          <Label htmlFor="type">Type</Label>
          <Select id="type" {...register('type')}>
            {ACCOUNT_TYPES.map((t) => (
              <option key={t} value={t}>
                {TYPE_LABEL[t]}
              </option>
            ))}
          </Select>
        </div>
      </div>

      <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
        <div className="space-y-1.5">
          <Label htmlFor="currency">Currency</Label>
          <Input id="currency" maxLength={3} placeholder="BDT" {...register('currency')} />
        </div>
        <div className="space-y-1.5">
          <Label htmlFor="openingBalance">Opening balance</Label>
          <Input id="openingBalance" inputMode="decimal" placeholder="0" {...register('openingBalance')} />
        </div>
      </div>

      <div className="flex items-center gap-3">
        <Button type="submit" disabled={isPending} className="min-w-28">
          {isPending ? 'Saving…' : 'Add account'}
        </Button>
        {status.kind === 'ok' && <span className="text-xs text-positive">Added.</span>}
        {status.kind === 'err' && <span className="text-xs text-danger">{status.msg}</span>}
      </div>
    </form>
  );
}
