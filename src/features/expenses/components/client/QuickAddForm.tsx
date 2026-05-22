'use client';

import { useEffect, useMemo, useState, useTransition } from 'react';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Select } from '@/components/ui/select';
import { createTransaction } from '@/features/expenses/actions';
import { toMinorUnits } from '@/core/lib/money';
import { DEFAULT_CURRENCY, DEFAULT_TIMEZONE } from '@/core/config/constants';

const FormSchema = z.object({
  kind: z.enum(['expense', 'income']),
  amount: z
    .string()
    .min(1, 'Required')
    .refine((v) => !Number.isNaN(Number(v)) && Number(v) > 0, 'Must be a positive number'),
  accountId: z.string().min(1, 'Required'),
  categoryId: z.string().min(1, 'Required'),
  note: z.string().max(500).optional(),
  date: z.string().min(1),
});
type FormValues = z.infer<typeof FormSchema>;

const LAST_USED_ACCOUNT_KEY = 'burnrate.lastUsedAccountId';
const LAST_USED_CATEGORY_KEY = 'burnrate.lastUsedCategoryId';

export type QuickAddAccount = { id: string; name: string; type: string; currency: string };
export type QuickAddCategory = { id: string; name: string; depth: 0 | 1 };

type Props = {
  accounts: QuickAddAccount[];
  categories: QuickAddCategory[];
  defaultAccountId: string;
  defaultCategoryId: string;
};

export function QuickAddForm({ accounts, categories, defaultAccountId, defaultCategoryId }: Props) {
  const [isPending, startTransition] = useTransition();
  const [status, setStatus] = useState<{ kind: 'idle' } | { kind: 'ok' } | { kind: 'err'; msg: string }>({
    kind: 'idle',
  });

  const todayLocal = useMemo(() => new Date().toISOString().slice(0, 10), []);
  const accountById = useMemo(() => new Map(accounts.map((a) => [a.id, a])), [accounts]);
  const categoryIds = useMemo(() => new Set(categories.map((c) => c.id)), [categories]);

  const {
    register,
    handleSubmit,
    reset,
    watch,
    setValue,
    formState: { errors },
  } = useForm<FormValues>({
    resolver: zodResolver(FormSchema),
    defaultValues: {
      kind: 'expense',
      amount: '',
      accountId: defaultAccountId,
      categoryId: defaultCategoryId,
      note: '',
      date: todayLocal,
    },
  });

  // Restore last-used account & category on mount.
  useEffect(() => {
    if (typeof window === 'undefined') return;
    const lastAcct = localStorage.getItem(LAST_USED_ACCOUNT_KEY);
    if (lastAcct && accountById.has(lastAcct)) setValue('accountId', lastAcct);
    const lastCat = localStorage.getItem(LAST_USED_CATEGORY_KEY);
    if (lastCat && categoryIds.has(lastCat)) setValue('categoryId', lastCat);
  }, [accountById, categoryIds, setValue]);

  const accountId = watch('accountId');
  const currency = accountById.get(accountId)?.currency ?? DEFAULT_CURRENCY;

  const onSubmit = (values: FormValues) => {
    const occurredAt = new Date(values.date + 'T12:00:00Z').toISOString();
    const amountMinor = toMinorUnits(Number(values.amount), currency);

    startTransition(async () => {
      try {
        await createTransaction({
          kind: values.kind,
          amount: amountMinor,
          currency,
          accountId: values.accountId,
          categoryId: values.categoryId,
          note: values.note?.trim() ? values.note.trim() : null,
          occurredAt,
          timezone: DEFAULT_TIMEZONE,
        });
        if (typeof window !== 'undefined') {
          localStorage.setItem(LAST_USED_ACCOUNT_KEY, values.accountId);
          localStorage.setItem(LAST_USED_CATEGORY_KEY, values.categoryId);
        }
        reset({
          kind: values.kind,
          amount: '',
          accountId: values.accountId,
          categoryId: values.categoryId,
          note: '',
          date: todayLocal,
        });
        setStatus({ kind: 'ok' });
      } catch (e) {
        setStatus({ kind: 'err', msg: e instanceof Error ? e.message : 'Failed to save' });
      }
    });
  };

  if (accounts.length === 0) {
    return (
      <div className="rounded-md border border-dashed border-border p-4 text-sm text-muted-foreground">
        No accounts yet. Add one in <span className="font-medium">Accounts</span> first.
      </div>
    );
  }
  if (categories.length === 0) {
    return (
      <div className="rounded-md border border-dashed border-border p-4 text-sm text-muted-foreground">
        No categories yet. Add one in <span className="font-medium">Categories</span> first.
      </div>
    );
  }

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
          <Label htmlFor="account">Account</Label>
          <Select id="account" {...register('accountId')}>
            {accounts.map((a) => (
              <option key={a.id} value={a.id}>
                {a.name}
              </option>
            ))}
          </Select>
        </div>
      </div>

      <div className="space-y-1.5">
        <Label htmlFor="category">Category</Label>
        <Select id="category" {...register('categoryId')}>
          {categories.map((c) => (
            <option key={c.id} value={c.id}>
              {c.depth === 1 ? '    ' : ''}
              {c.name}
            </option>
          ))}
        </Select>
      </div>

      <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
        <div className="space-y-1.5">
          <Label htmlFor="date">Date</Label>
          <Input id="date" type="date" {...register('date')} />
        </div>
        <div className="space-y-1.5">
          <Label htmlFor="note">Note (optional)</Label>
          <Input id="note" placeholder="e.g. Iftar with family" {...register('note')} />
        </div>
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
