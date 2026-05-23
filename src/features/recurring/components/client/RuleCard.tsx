'use client';

import { useState, useTransition } from 'react';
import { useForm } from 'react-hook-form';
import { Pause, Pencil, Play, Save, X } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Select } from '@/components/ui/select';
import { formatMoneyDisplay, toMinorUnits } from '@/core/lib/money';
import {
  pauseRecurringRule,
  resumeRecurringRule,
  updateRecurringRule,
} from '@/features/recurring/actions';
import { invalidateSync } from '@/core/dexie/sync';
import { CADENCE_LABELS, DAY_OF_WEEK_LABELS, dayOfWeekLabel } from '@/features/recurring/labels';
import type { RecurringRule } from '@/core/domain/recurringRule';

export type AccountOption = { id: string; name: string; currency: string };
export type CategoryOption = { id: string; name: string };

type Props = {
  rule: RecurringRule;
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

function isoToDateInput(iso: string): string {
  return iso.slice(0, 10);
}

export function RuleCard({ rule, accounts, categories }: Props) {
  const [isEditing, setIsEditing] = useState(false);
  const [isPending, startTransition] = useTransition();
  const [status, setStatus] = useState<{ kind: 'idle' } | { kind: 'ok'; msg: string } | { kind: 'err'; msg: string }>({
    kind: 'idle',
  });
  const paused = rule.pausedAt !== null;
  const account = accounts.find((a) => a.id === rule.accountId);
  const category = rule.categoryId ? categories.find((c) => c.id === rule.categoryId) : null;
  const currency = account?.currency ?? rule.currency;
  const amountMajor = (rule.amount / 100).toString();

  const { register, handleSubmit, watch, reset } = useForm<FormShape>({
    defaultValues: {
      label: rule.label,
      amount: amountMajor,
      accountId: rule.accountId,
      categoryId: rule.categoryId ?? '',
      kind: rule.kind,
      cadence: rule.cadence,
      dayOfMonth: rule.dayOfMonth?.toString() ?? '',
      dayOfWeek: rule.dayOfWeek?.toString() ?? '',
      startDate: isoToDateInput(rule.startDate),
      endDate: rule.endDate ? isoToDateInput(rule.endDate) : '',
    },
  });

  const cadence = watch('cadence');

  const onSubmit = (values: FormShape) => {
    startTransition(async () => {
      try {
        await updateRecurringRule({
          id: rule.id,
          label: values.label.trim(),
          amount: toMinorUnits(Number(values.amount), currency),
          currency,
          accountId: values.accountId,
          categoryId: values.categoryId || null,
          kind: values.kind,
          cadence: values.cadence,
          dayOfMonth:
            values.cadence === 'monthly' || values.cadence === 'yearly'
              ? Number(values.dayOfMonth)
              : null,
          dayOfWeek: values.cadence === 'weekly' ? Number(values.dayOfWeek) : null,
          startDate: new Date(values.startDate + 'T12:00:00Z').toISOString(),
          endDate: values.endDate ? new Date(values.endDate + 'T12:00:00Z').toISOString() : null,
        });
        invalidateSync();
        setIsEditing(false);
        setStatus({ kind: 'ok', msg: 'Saved.' });
      } catch (e) {
        setStatus({ kind: 'err', msg: e instanceof Error ? e.message : 'Failed to save.' });
      }
    });
  };

  const togglePause = () => {
    startTransition(async () => {
      try {
        if (paused) await resumeRecurringRule(rule.id);
        else await pauseRecurringRule(rule.id);
        invalidateSync();
        setStatus({ kind: 'ok', msg: paused ? 'Resumed.' : 'Paused.' });
      } catch (e) {
        setStatus({ kind: 'err', msg: e instanceof Error ? e.message : 'Failed to update.' });
      }
    });
  };

  const cancelEdit = () => {
    reset();
    setIsEditing(false);
    setStatus({ kind: 'idle' });
  };

  const cadenceDetail =
    rule.cadence === 'monthly' || rule.cadence === 'yearly'
      ? `day ${rule.dayOfMonth ?? '—'}`
      : rule.cadence === 'weekly'
        ? dayOfWeekLabel(rule.dayOfWeek)
        : 'daily';

  return (
    <li className={`rounded-lg border border-border bg-card p-4 shadow-card ${paused ? 'opacity-60' : ''}`}>
      <div className="flex flex-col gap-4 sm:flex-row sm:items-start sm:justify-between">
        <div className="min-w-0">
          <div className="flex flex-wrap items-baseline gap-2">
            <p className="truncate font-medium">{rule.label}</p>
            <span className="text-xs uppercase tracking-wide text-muted-foreground">
              {CADENCE_LABELS[rule.cadence]} · {cadenceDetail}
            </span>
            {paused && <span className="text-xs text-muted-foreground">Paused</span>}
          </div>
          <p className="text-xs text-muted-foreground">
            {account?.name ?? '—'}
            {category ? ` → ${category.name}` : ''}
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2 sm:justify-end">
          <p className="numeric mr-1 font-semibold">{formatMoneyDisplay(rule.amount, currency)}</p>
          <Button
            type="button"
            variant="ghost"
            size="sm"
            disabled={isPending}
            onClick={() => {
              setIsEditing((v) => !v);
              setStatus({ kind: 'idle' });
            }}
          >
            <Pencil className="h-4 w-4" aria-hidden="true" />
            Edit
          </Button>
          <Button type="button" variant="ghost" size="sm" disabled={isPending} onClick={togglePause}>
            {paused ? <Play className="h-4 w-4" aria-hidden="true" /> : <Pause className="h-4 w-4" aria-hidden="true" />}
            {paused ? 'Resume' : 'Pause'}
          </Button>
        </div>
      </div>

      {isEditing && (
        <form onSubmit={handleSubmit(onSubmit)} className="mt-4 space-y-3 rounded-md border border-border bg-bg-elev-1 p-3">
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            <div className="space-y-1.5">
              <Label htmlFor={`label-${rule.id}`}>Label</Label>
              <Input id={`label-${rule.id}`} {...register('label')} />
            </div>
            <div className="space-y-1.5">
              <Label htmlFor={`amount-${rule.id}`}>Amount ({currency})</Label>
              <Input id={`amount-${rule.id}`} inputMode="decimal" {...register('amount')} />
            </div>
          </div>

          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            <div className="space-y-1.5">
              <Label htmlFor={`accountId-${rule.id}`}>Account</Label>
              <Select id={`accountId-${rule.id}`} {...register('accountId')}>
                {accounts.map((a) => (
                  <option key={a.id} value={a.id}>{a.name}</option>
                ))}
              </Select>
            </div>
            <div className="space-y-1.5">
              <Label htmlFor={`categoryId-${rule.id}`}>Category</Label>
              <Select id={`categoryId-${rule.id}`} {...register('categoryId')}>
                <option value="">— none —</option>
                {categories.map((c) => (
                  <option key={c.id} value={c.id}>{c.name}</option>
                ))}
              </Select>
            </div>
          </div>

          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            <div className="space-y-1.5">
              <Label htmlFor={`kind-${rule.id}`}>Kind</Label>
              <Select id={`kind-${rule.id}`} {...register('kind')}>
                <option value="expense">Expense</option>
                <option value="income">Income</option>
              </Select>
            </div>
            <div className="space-y-1.5">
              <Label htmlFor={`cadence-${rule.id}`}>Cadence</Label>
              <Select id={`cadence-${rule.id}`} {...register('cadence')}>
                {(['daily', 'weekly', 'monthly', 'yearly'] as const).map((c) => (
                  <option key={c} value={c}>{CADENCE_LABELS[c]}</option>
                ))}
              </Select>
            </div>
          </div>

          {(cadence === 'monthly' || cadence === 'yearly') && (
            <div className="space-y-1.5">
              <Label htmlFor={`dayOfMonth-${rule.id}`}>Day of month</Label>
              <Input id={`dayOfMonth-${rule.id}`} type="number" min={1} max={31} {...register('dayOfMonth')} />
            </div>
          )}

          {cadence === 'weekly' && (
            <div className="space-y-1.5">
              <Label htmlFor={`dayOfWeek-${rule.id}`}>Day of week</Label>
              <Select id={`dayOfWeek-${rule.id}`} {...register('dayOfWeek')}>
                <option value="">Select…</option>
                {DAY_OF_WEEK_LABELS.map((d, i) => (
                  <option key={i} value={i}>{d}</option>
                ))}
              </Select>
            </div>
          )}

          <div className="grid grid-cols-1 items-end gap-3 sm:grid-cols-2">
            <div className="space-y-1.5">
              <Label htmlFor={`startDate-${rule.id}`}>Starts</Label>
              <Input id={`startDate-${rule.id}`} type="date" {...register('startDate')} />
            </div>
            <div className="space-y-1.5">
              <Label htmlFor={`endDate-${rule.id}`} className="flex items-center gap-1.5">
                <span>Ends</span>
                <span className="text-[9px] normal-case tracking-normal text-fg-subtle">optional</span>
              </Label>
              <Input id={`endDate-${rule.id}`} type="date" {...register('endDate')} />
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <Button type="submit" size="sm" disabled={isPending}>
              <Save className="h-4 w-4" aria-hidden="true" />
              {isPending ? 'Saving…' : 'Save'}
            </Button>
            <Button type="button" size="sm" variant="ghost" disabled={isPending} onClick={cancelEdit}>
              <X className="h-4 w-4" aria-hidden="true" />
              Cancel
            </Button>
          </div>
        </form>
      )}

      {status.kind !== 'idle' && (
        <p
          className={`mt-3 text-xs ${status.kind === 'ok' ? 'text-positive' : 'text-danger'}`}
          aria-live="polite"
        >
          {status.msg}
        </p>
      )}
    </li>
  );
}
