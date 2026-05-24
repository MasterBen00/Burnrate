'use client';

import { useState, useTransition } from 'react';
import { useRouter } from 'next/navigation';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Select } from '@/components/ui/select';
import { toMinorUnits } from '@/core/lib/money';
import { createSubscription } from '@/features/subscriptions/actions';
import { DEFAULT_CURRENCY } from '@/core/config/constants';

const FormSchema = z.object({
  service: z.string().min(1).max(80),
  amount: z
    .string()
    .min(1, 'Required')
    .refine((v) => !Number.isNaN(Number(v)) && Number(v) > 0, 'Must be positive'),
  currency: z.string().length(3),
  cadence: z.enum(['monthly', 'yearly']),
  accountId: z.string().min(1, 'Required'),
  categoryId: z.string().optional(),
  nextRenewalAt: z.string().min(1, 'Required'),
});
type FormValues = z.infer<typeof FormSchema>;

export type AddSubscriptionAccount = { id: string; name: string; currency: string };
export type AddSubscriptionCategory = { id: string; name: string; depth: 0 | 1 };

type Props = {
  accounts: AddSubscriptionAccount[];
  categories: AddSubscriptionCategory[];
  defaultCurrency?: string;
};

export function AddSubscriptionForm({ accounts, categories, defaultCurrency }: Props) {
  const router = useRouter();
  const [isPending, startTransition] = useTransition();
  const [status, setStatus] = useState<{ kind: 'idle' } | { kind: 'ok' } | { kind: 'err'; msg: string }>({ kind: 'idle' });

  const {
    register,
    handleSubmit,
    reset,
    watch,
    formState: { errors },
  } = useForm<FormValues>({
    resolver: zodResolver(FormSchema),
    defaultValues: {
      service: '',
      amount: '',
      currency: defaultCurrency ?? DEFAULT_CURRENCY,
      cadence: 'monthly',
      accountId: accounts[0]?.id ?? '',
      categoryId: '',
      nextRenewalAt: new Date().toISOString().slice(0, 10),
    },
  });

  const currency = watch('currency');

  const onSubmit = (values: FormValues) => {
    startTransition(async () => {
      try {
        await createSubscription({
          service: values.service.trim(),
          amount: toMinorUnits(Number(values.amount), values.currency),
          currency: values.currency,
          cadence: values.cadence,
          accountId: values.accountId,
          categoryId: values.categoryId ? values.categoryId : null,
          nextRenewalAt: values.nextRenewalAt,
        });
        reset({
          service: '',
          amount: '',
          currency: values.currency,
          cadence: values.cadence,
          accountId: values.accountId,
          categoryId: '',
          nextRenewalAt: new Date().toISOString().slice(0, 10),
        });
        setStatus({ kind: 'ok' });
        router.refresh();
      } catch (err) {
        setStatus({ kind: 'err', msg: err instanceof Error ? err.message : 'Failed to add' });
      }
    });
  };

  if (accounts.length === 0) {
    return (
      <p className="rounded-md border border-dashed border-border p-4 text-sm text-muted-foreground">
        Add an account first.
      </p>
    );
  }

  return (
    <form onSubmit={handleSubmit(onSubmit)} className="space-y-4">
      <div className="space-y-1.5">
        <Label htmlFor="service">Service</Label>
        <Input id="service" placeholder="e.g. Netflix" {...register('service')} />
        {errors.service && <p className="text-xs text-danger">{errors.service.message}</p>}
      </div>

      <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
        <div className="space-y-1.5">
          <Label htmlFor="amount">Amount ({currency})</Label>
          <Input id="amount" inputMode="decimal" placeholder="0" {...register('amount')} />
          {errors.amount && <p className="text-xs text-danger">{errors.amount.message}</p>}
        </div>
        <div className="space-y-1.5">
          <Label htmlFor="currency">Currency</Label>
          <Select id="currency" {...register('currency')}>
            {['BDT', 'USD', 'EUR', 'GBP', 'INR', 'JPY'].map((c) => (
              <option key={c} value={c}>
                {c}
              </option>
            ))}
          </Select>
        </div>
      </div>

      <div className="space-y-1.5">
        <Label>Cadence</Label>
        <div className="flex gap-2" role="radiogroup" aria-label="Cadence">
          {(['monthly', 'yearly'] as const).map((c) => (
            <label
              key={c}
              className="flex-1 cursor-pointer rounded-md border border-border px-3 py-2 text-center text-sm capitalize has-[:checked]:border-accent has-[:checked]:bg-accent has-[:checked]:text-accent-foreground"
            >
              <input type="radio" value={c} className="sr-only" {...register('cadence')} />
              {c}
            </label>
          ))}
        </div>
      </div>

      <div className="grid grid-cols-1 items-end gap-3 sm:grid-cols-2">
        <div className="space-y-1.5">
          <Label htmlFor="accountId">Account</Label>
          <Select id="accountId" {...register('accountId')}>
            {accounts.map((a) => (
              <option key={a.id} value={a.id}>
                {a.name}
              </option>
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
                {c.depth === 1 ? '    ' : ''}
                {c.name}
              </option>
            ))}
          </Select>
        </div>
      </div>

      <div className="space-y-1.5">
        <Label htmlFor="nextRenewalAt">Next renewal</Label>
        <Input id="nextRenewalAt" type="date" {...register('nextRenewalAt')} />
        {errors.nextRenewalAt && <p className="text-xs text-danger">{errors.nextRenewalAt.message}</p>}
      </div>

      <div className="flex items-center gap-3">
        <Button type="submit" disabled={isPending}>
          {isPending ? 'Adding…' : 'Add subscription'}
        </Button>
        {status.kind === 'ok' && <span className="text-xs text-positive">Added.</span>}
        {status.kind === 'err' && <span className="text-xs text-danger">{status.msg}</span>}
      </div>
    </form>
  );
}
