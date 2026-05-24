'use client';

import { useEffect, useMemo, useRef, useState, useTransition } from 'react';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { useRouter } from 'next/navigation';
import { z } from 'zod';
import { Check } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Select } from '@/components/ui/select';
import { enqueueCreate, enqueueUpdate } from '@/features/expenses/offline';
import { invalidateSync } from '@/core/dexie/sync';
import { formatMoneyDisplay, toMinorUnits } from '@/core/lib/money';
import { DEFAULT_CURRENCY, DEFAULT_TIMEZONE } from '@/core/config/constants';
import { useSettingsStore } from '@/core/config/settings-store';
import { TagPicker } from '@/features/tags/components/client/TagPicker';
import { setTransactionTags } from '@/features/tags/actions';
import type { Tag } from '@/core/domain/tag';

const FormSchema = z
  .object({
    kind: z.enum(['expense', 'income', 'transfer']),
    amount: z
      .string()
      .min(1, 'Required')
      .refine((v) => !Number.isNaN(Number(v)) && Number(v) > 0, 'Must be a positive number'),
    accountId: z.string().min(1, 'Required'),
    toAccountId: z.string().optional(),
    categoryId: z.string().optional(),
    note: z.string().max(500).optional(),
    date: z.string().min(1),
    sourceRuleId: z.string().optional(),
  })
  .superRefine((val, ctx) => {
    if (val.kind === 'transfer') {
      if (!val.toAccountId) {
        ctx.addIssue({ code: z.ZodIssueCode.custom, path: ['toAccountId'], message: 'Destination account is required.' });
      } else if (val.toAccountId === val.accountId) {
        ctx.addIssue({ code: z.ZodIssueCode.custom, path: ['toAccountId'], message: 'Source and destination must differ.' });
      }
      return;
    }
    if (!val.categoryId) {
      ctx.addIssue({ code: z.ZodIssueCode.custom, path: ['categoryId'], message: 'Category is required.' });
    }
  });
type FormValues = z.infer<typeof FormSchema>;

const LAST_USED_ACCOUNT_KEY = 'burnrate.lastUsedAccountId';
const LAST_USED_CATEGORY_KEY = 'burnrate.lastUsedCategoryId';

export type QuickAddAccount = { id: string; name: string; type: string; currency: string };
export type QuickAddCategory = { id: string; name: string; depth: 0 | 1 };
export type QuickAddRecurringRule = {
  id: string;
  label: string;
  amount: number;
  currency: string;
  accountId: string;
  categoryId: string | null;
  kind: 'expense' | 'income';
};

export type EditInitialValues = {
  kind: 'expense' | 'income' | 'transfer';
  amountDisplay: string;
  accountId: string;
  toAccountId: string;
  categoryId: string;
  note: string;
  date: string;
  sourceRuleId: string;
};

type Props = {
  accounts: QuickAddAccount[];
  categories: QuickAddCategory[];
  defaultAccountId: string;
  defaultCategoryId: string;
  initialDate: string;
  mode?: 'create' | 'edit';
  transactionId?: string;
  editInitialValues?: EditInitialValues;
  recurringRules?: QuickAddRecurringRule[];
  userId: string;
  availableTags?: Tag[];
  initialTagIds?: string[];
};

export function QuickAddForm({
  accounts,
  categories,
  defaultAccountId,
  defaultCategoryId,
  initialDate,
  mode = 'create',
  transactionId,
  editInitialValues,
  recurringRules = [],
  userId,
  availableTags = [],
  initialTagIds = [],
}: Props) {
  const router = useRouter();
  const [isPending, startTransition] = useTransition();
  const [status, setStatus] = useState<
    | { kind: 'idle' }
    | { kind: 'ok'; label: string; amountDisplay: string }
    | { kind: 'err'; msg: string }
  >({ kind: 'idle' });
  const dismissTimer = useRef<ReturnType<typeof setTimeout> | null>(null);
  useEffect(() => {
    return () => {
      if (dismissTimer.current) clearTimeout(dismissTimer.current);
    };
  }, []);
  const settingsDefaultAccountId = useSettingsStore((settings) => settings.defaultAccountId);

  const accountById = useMemo(() => new Map(accounts.map((a) => [a.id, a])), [accounts]);
  const categoryIds = useMemo(() => new Set(categories.map((c) => c.id)), [categories]);

  const createDefaults: FormValues = {
    kind: 'expense',
    amount: '',
    accountId: defaultAccountId,
    toAccountId: '',
    categoryId: defaultCategoryId,
    note: '',
    date: initialDate,
    sourceRuleId: '',
  };

  const editDefaults: FormValues = editInitialValues
    ? {
        kind: editInitialValues.kind,
        amount: editInitialValues.amountDisplay,
        accountId: editInitialValues.accountId,
        toAccountId: editInitialValues.toAccountId,
        categoryId: editInitialValues.categoryId,
        note: editInitialValues.note,
        date: editInitialValues.date,
        sourceRuleId: editInitialValues.sourceRuleId,
      }
    : createDefaults;

  const {
    register,
    handleSubmit,
    reset,
    watch,
    setValue,
    formState: { errors },
  } = useForm<FormValues>({
    resolver: zodResolver(FormSchema),
    defaultValues: mode === 'edit' ? editDefaults : createDefaults,
  });

  useEffect(() => {
    if (mode === 'edit' || typeof window === 'undefined') return;
    const lastAcct = localStorage.getItem(LAST_USED_ACCOUNT_KEY);
    if (settingsDefaultAccountId && accountById.has(settingsDefaultAccountId)) {
      setValue('accountId', settingsDefaultAccountId);
    } else if (lastAcct && accountById.has(lastAcct)) {
      setValue('accountId', lastAcct);
    }
    const lastCat = localStorage.getItem(LAST_USED_CATEGORY_KEY);
    if (lastCat && categoryIds.has(lastCat)) setValue('categoryId', lastCat);
  }, [mode, accountById, categoryIds, settingsDefaultAccountId, setValue]);

  const [selectedTagIds, setSelectedTagIds] = useState<string[]>(initialTagIds);

  const kind = watch('kind');
  const accountId = watch('accountId');
  const sourceRuleId = watch('sourceRuleId');
  const currency = accountById.get(accountId)?.currency ?? DEFAULT_CURRENCY;
  const destinationOptions = useMemo(() => accounts.filter((a) => a.id !== accountId), [accounts, accountId]);

  const onSubmit = (values: FormValues) => {
    const occurredAt = new Date(values.date + 'T12:00:00Z').toISOString();
    const amountMinor = toMinorUnits(Number(values.amount), currency);
    const selectedRule = values.sourceRuleId ? recurringRules.find((r) => r.id === values.sourceRuleId) ?? null : null;
    const ruleMatchesForm =
      selectedRule !== null &&
      ((selectedRule.kind === 'expense' && values.kind === 'expense') ||
        (selectedRule.kind === 'income' && values.kind === 'income'));
    const storedKind = ruleMatchesForm ? (selectedRule.kind === 'expense' ? 'recurring_instance' : 'income') : values.kind;
    const stampedSourceRuleId = ruleMatchesForm ? selectedRule.id : null;

    startTransition(async () => {
      try {
        if (mode === 'edit' && transactionId) {
          await enqueueUpdate({
            id: transactionId,
            kind: storedKind,
            amount: amountMinor,
            currency,
            accountId: values.accountId,
            toAccountId: values.kind === 'transfer' ? values.toAccountId ?? null : null,
            categoryId: values.kind === 'transfer' ? null : values.categoryId ?? null,
            note: values.note?.trim() ? values.note.trim() : null,
            occurredAt,
            timezone: DEFAULT_TIMEZONE,
            sourceRuleId: stampedSourceRuleId,
          });
          try {
            await setTransactionTags({ transactionId, tagIds: selectedTagIds });
          } catch {
            // tag attach failure shouldn't block the update path
          }
          invalidateSync();
          router.push('/transactions');
        } else {
          const createdRow = await enqueueCreate({
            kind: storedKind,
            amount: amountMinor,
            currency,
            accountId: values.accountId,
            toAccountId: values.kind === 'transfer' ? values.toAccountId ?? null : null,
            categoryId: values.kind === 'transfer' ? null : values.categoryId ?? null,
            note: values.note?.trim() ? values.note.trim() : null,
            occurredAt,
            timezone: DEFAULT_TIMEZONE,
            sourceRuleId: stampedSourceRuleId,
          }, userId);
          if (selectedTagIds.length > 0 && createdRow.id) {
            try {
              await setTransactionTags({ transactionId: createdRow.id, tagIds: selectedTagIds });
            } catch {
              // Tag attach failure shouldn't block the create — the transaction is saved
            }
          }
          setSelectedTagIds([]);
          invalidateSync();
          router.refresh();
          if (typeof window !== 'undefined') {
            localStorage.setItem(LAST_USED_ACCOUNT_KEY, values.accountId);
            if (values.kind !== 'transfer' && values.categoryId) {
              localStorage.setItem(LAST_USED_CATEGORY_KEY, values.categoryId);
            }
          }
          const amountDisplay = formatMoneyDisplay(amountMinor, currency);
          reset({
            kind: values.kind,
            amount: '',
            accountId: values.accountId,
            toAccountId: '',
            categoryId: values.kind === 'transfer' ? '' : values.categoryId,
            note: '',
            date: initialDate,
            sourceRuleId: '',
          });
          setStatus({ kind: 'ok', label: values.kind, amountDisplay });
          if (dismissTimer.current) clearTimeout(dismissTimer.current);
          dismissTimer.current = setTimeout(() => {
            setStatus((cur) => (cur.kind === 'ok' ? { kind: 'idle' } : cur));
          }, 2500);
        }
      } catch (e) {
        setStatus({ kind: 'err', msg: e instanceof Error ? e.message : 'Failed to save' });
      }
    });
  };

  if (categories.length === 0 && mode === 'create') {
    return (
      <div className="rounded-md border border-dashed border-border p-4 text-sm text-muted-foreground">
        No categories yet. Add one in <span className="font-medium">Categories</span> first.
      </div>
    );
  }

  return (
    <form onSubmit={handleSubmit(onSubmit)} className="space-y-4">
      {recurringRules.length > 0 && (
        <div className="space-y-1.5">
          <Label htmlFor="sourceRuleId" className="flex items-center gap-1.5">
            <span>Recurring rule</span>
            <span className="text-[9px] normal-case tracking-normal text-fg-subtle">optional</span>
          </Label>
          <div className="flex gap-2">
            <Select
              id="sourceRuleId"
              {...register('sourceRuleId')}
              onChange={(e) => {
                const id = e.target.value;
                setValue('sourceRuleId', id);
                if (!id) return;
                const rule = recurringRules.find((r) => r.id === id);
                if (!rule) return;
                setValue('amount', (rule.amount / 100).toString());
                setValue('accountId', rule.accountId);
                if (rule.categoryId) setValue('categoryId', rule.categoryId);
                setValue('kind', rule.kind === 'income' ? 'income' : 'expense');
              }}
            >
              <option value="">— none —</option>
              {recurringRules.map((rule) => (
                <option key={rule.id} value={rule.id}>
                  {rule.label}
                </option>
              ))}
            </Select>
            {sourceRuleId ? (
              <Button type="button" variant="outline" onClick={() => setValue('sourceRuleId', '')}>
                Clear
              </Button>
            ) : null}
          </div>
        </div>
      )}

      <div className="flex gap-2" role="radiogroup" aria-label="Transaction kind">
        {(['expense', 'income', 'transfer'] as const).map((k) => (
          <label
            key={k}
            className="flex-1 cursor-pointer rounded-full border border-border px-3 py-2 text-center text-sm capitalize transition-colors has-[:checked]:border-foreground has-[:checked]:bg-foreground has-[:checked]:text-background"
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
            autoFocus={mode === 'create'}
            {...register('amount')}
          />
          {errors.amount && <p className="text-xs text-danger">{errors.amount.message}</p>}
        </div>
        <div className="space-y-1.5">
          <Label htmlFor="account">From account</Label>
          <Select id="account" {...register('accountId')}>
            {accounts.map((a) => (
              <option key={a.id} value={a.id}>
                {a.name}
              </option>
            ))}
          </Select>
        </div>
      </div>

      {kind === 'transfer' ? (
        <div className="space-y-1.5">
          <Label htmlFor="toAccountId">To account</Label>
          {destinationOptions.length === 0 ? (
            <p className="rounded-md border border-dashed border-border p-3 text-xs text-muted-foreground">
              Add another account to create a transfer.
            </p>
          ) : null}
          <Select id="toAccountId" disabled={destinationOptions.length === 0} {...register('toAccountId')}>
            <option value="">Select destination account</option>
            {destinationOptions.map((a) => (
              <option key={a.id} value={a.id}>
                {a.name}
              </option>
            ))}
          </Select>
          {errors.toAccountId && <p className="text-xs text-danger">{errors.toAccountId.message}</p>}
        </div>
      ) : (
        <div className="space-y-1.5">
          <Label htmlFor="category">Category</Label>
          <Select id="category" {...register('categoryId')}>
            {categories.map((c) => (
              <option key={c.id} value={c.id}>
                {c.depth === 1 ? '    ' : ''}
                {c.name}
              </option>
            ))}
          </Select>
          {errors.categoryId && <p className="text-xs text-danger">{errors.categoryId.message}</p>}
        </div>
      )}

      <div className="grid grid-cols-1 items-end gap-3 sm:grid-cols-2">
        <div className="space-y-1.5">
          <Label htmlFor="date">Date</Label>
          <Input id="date" type="date" {...register('date')} />
        </div>
        <div className="space-y-1.5">
          <Label htmlFor="note" className="flex items-center gap-1.5">
            <span>Note</span>
            <span className="text-[9px] normal-case tracking-normal text-fg-subtle">optional</span>
          </Label>
          <Input id="note" placeholder="e.g. Iftar with family" {...register('note')} />
        </div>
      </div>

      <div className="space-y-1.5">
        <Label className="flex items-center gap-1.5">
          <span>Tags</span>
          <span className="text-[9px] normal-case tracking-normal text-fg-subtle">optional</span>
        </Label>
        <TagPicker
          availableTags={availableTags}
          selectedIds={selectedTagIds}
          onChange={setSelectedTagIds}
        />
      </div>

      <div className="flex items-center gap-3">
        <Button
          type="submit"
          disabled={isPending || (kind === 'transfer' && destinationOptions.length === 0)}
          className="min-w-28"
        >
          {isPending ? 'Saving...' : mode === 'edit' ? 'Update' : 'Add'}
        </Button>
        {mode === 'create' && status.kind === 'ok' && (
          <span
            role="status"
            aria-live="polite"
            className="inline-flex animate-in fade-in slide-in-from-left-1 items-center gap-1.5 rounded-full border border-positive/30 bg-positive/10 px-2.5 py-1 text-xs font-medium text-positive transition-opacity"
          >
            <Check size={12} aria-hidden />
            Added {status.label} · {status.amountDisplay}
          </span>
        )}
        {status.kind === 'err' && <span className="text-xs text-danger">{status.msg}</span>}
        {mode === 'edit' && (
          <button
            type="button"
            className="text-sm text-muted-foreground hover:text-foreground"
            onClick={() => router.push('/transactions')}
          >
            Cancel
          </button>
        )}
      </div>
    </form>
  );
}
