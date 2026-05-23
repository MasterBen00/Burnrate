'use client';

import { useEffect, useId, useState, useTransition } from 'react';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { Archive, Pencil, RotateCcw, Save, X } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Select } from '@/components/ui/select';
import { ACCOUNT_TYPES } from '@/core/config/constants';
import { formatMoneyDisplay } from '@/core/lib/money';
import { archiveAccount, restoreAccount, updateAccount } from '@/features/accounts/actions';
import {
  AccountBasicsInputSchema,
  type AccountBasicsInput,
  type AccountWithBalance,
} from '@/features/accounts/dto';
import { ACCOUNT_TYPE_LABELS } from '@/features/accounts/labels';

type Status = { kind: 'idle' } | { kind: 'ok'; msg: string } | { kind: 'err'; msg: string };

export function AccountCard({ account }: { account: AccountWithBalance }) {
  const nameId = useId();
  const typeId = useId();
  const [isEditing, setIsEditing] = useState(false);
  const [isPending, startTransition] = useTransition();
  const [status, setStatus] = useState<Status>({ kind: 'idle' });
  const archived = account.archivedAt !== null;

  const {
    register,
    handleSubmit,
    reset,
    formState: { errors },
  } = useForm<AccountBasicsInput>({
    resolver: zodResolver(AccountBasicsInputSchema),
    defaultValues: { name: account.name, type: account.type },
  });

  useEffect(() => {
    reset({ name: account.name, type: account.type });
  }, [account.name, account.type, reset]);

  const onSubmit = (values: AccountBasicsInput) => {
    startTransition(async () => {
      try {
        await updateAccount({
          id: account.id,
          name: values.name.trim(),
          type: values.type,
        });
        setIsEditing(false);
        setStatus({ kind: 'ok', msg: 'Saved.' });
      } catch (e) {
        setStatus({ kind: 'err', msg: e instanceof Error ? e.message : 'Failed to save.' });
      }
    });
  };

  const onArchiveToggle = () => {
    if (!archived && !confirm('Archive this account? Existing transactions are preserved.')) return;

    startTransition(async () => {
      try {
        if (archived) await restoreAccount(account.id);
        else await archiveAccount(account.id);
        setIsEditing(false);
        setStatus({ kind: 'ok', msg: archived ? 'Restored.' : 'Archived.' });
      } catch (e) {
        setStatus({ kind: 'err', msg: e instanceof Error ? e.message : 'Failed to update.' });
      }
    });
  };

  const cancelEdit = () => {
    reset({ name: account.name, type: account.type });
    setIsEditing(false);
    setStatus({ kind: 'idle' });
  };

  return (
    <li className={`rounded-lg border border-border bg-card p-4 shadow-card ${archived ? 'opacity-60' : ''}`}>
      <div className="flex flex-col gap-4 sm:flex-row sm:items-start sm:justify-between">
        <div className="min-w-0">
          <div className="flex flex-wrap items-baseline gap-2">
            <p className="truncate font-medium">{account.name}</p>
            <span className="text-xs uppercase tracking-wide text-muted-foreground">
              {ACCOUNT_TYPE_LABELS[account.type]}
            </span>
            {archived && <span className="text-xs text-muted-foreground">Archived</span>}
          </div>
          <p className="text-[10px] font-semibold uppercase tracking-[0.14em] text-muted-foreground">{account.currency}</p>
        </div>

        <div className="flex flex-wrap items-center gap-2 sm:justify-end">
          <p className="numeric mr-1 font-semibold">{formatMoneyDisplay(account.balance, account.currency)}</p>
          <Button
            type="button"
            variant="ghost"
            size="sm"
            disabled={isPending}
            onClick={() => {
              setIsEditing((open) => !open);
              setStatus({ kind: 'idle' });
            }}
          >
            <Pencil className="h-4 w-4" aria-hidden="true" />
            Edit
          </Button>
          <Button type="button" variant="ghost" size="sm" disabled={isPending} onClick={onArchiveToggle}>
            {archived ? (
              <RotateCcw className="h-4 w-4" aria-hidden="true" />
            ) : (
              <Archive className="h-4 w-4" aria-hidden="true" />
            )}
            {archived ? 'Restore' : 'Archive'}
          </Button>
        </div>
      </div>

      {isEditing && (
        <form onSubmit={handleSubmit(onSubmit)} className="mt-4 rounded-md border border-border bg-bg-elev-1 p-3">
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-[1fr_12rem]">
            <div className="space-y-1.5">
              <Label htmlFor={nameId}>Name</Label>
              <Input id={nameId} autoComplete="off" {...register('name')} />
              {errors.name && <p className="text-xs text-danger">{errors.name.message}</p>}
            </div>
            <div className="space-y-1.5">
              <Label htmlFor={typeId}>Type</Label>
              <Select id={typeId} {...register('type')}>
                {ACCOUNT_TYPES.map((type) => (
                  <option key={type} value={type}>
                    {ACCOUNT_TYPE_LABELS[type]}
                  </option>
                ))}
              </Select>
            </div>
          </div>

          <div className="mt-3 flex flex-wrap items-center gap-2">
            <Button type="submit" size="sm" disabled={isPending}>
              <Save className="h-4 w-4" aria-hidden="true" />
              {isPending ? 'Saving...' : 'Save'}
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
