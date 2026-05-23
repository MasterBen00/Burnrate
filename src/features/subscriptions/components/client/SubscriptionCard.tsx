'use client';

import { useState, useTransition } from 'react';
import { useRouter } from 'next/navigation';
import { Pencil, RotateCcw, Trash2, XCircle, Save, X as XIcon } from 'lucide-react';
import { Button } from '@/components/ui/button';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Select } from '@/components/ui/select';
import { Money } from '@/components/ui/money';
import { toMinorUnits, toMajorUnits } from '@/core/lib/money';
import {
  cancelSubscription,
  deleteSubscription,
  restoreSubscription,
  updateSubscription,
} from '@/features/subscriptions/actions';
import type { Subscription } from '@/core/domain/subscription';

type Props = {
  subscription: Subscription;
  accounts: { id: string; name: string }[];
  categories: { id: string; name: string; depth: 0 | 1 }[];
};

function formatRelativeDate(iso: string): string {
  const d = new Date(iso + 'T00:00:00Z');
  if (Number.isNaN(d.getTime())) return iso;
  const today = new Date();
  today.setHours(0, 0, 0, 0);
  const diffDays = Math.round((d.getTime() - today.getTime()) / (24 * 60 * 60 * 1000));
  if (diffDays === 0) return 'today';
  if (diffDays === 1) return 'tomorrow';
  if (diffDays === -1) return 'yesterday';
  if (diffDays > 0) return `in ${diffDays} days`;
  return `${Math.abs(diffDays)} days ago`;
}

export function SubscriptionCard({ subscription, accounts, categories }: Props) {
  const router = useRouter();
  const [editing, setEditing] = useState(false);
  const [deleteOpen, setDeleteOpen] = useState(false);
  const [pending, startTransition] = useTransition();
  const [err, setErr] = useState<string | null>(null);

  const accountName = accounts.find((a) => a.id === subscription.accountId)?.name ?? '—';
  const categoryName = subscription.categoryId
    ? categories.find((c) => c.id === subscription.categoryId)?.name ?? null
    : null;

  const [service, setService] = useState(subscription.service);
  const [amount, setAmount] = useState(toMajorUnits(subscription.amount, subscription.currency).toString());
  const [cadence, setCadence] = useState(subscription.cadence);
  const [accountId, setAccountId] = useState(subscription.accountId);
  const [categoryId, setCategoryId] = useState(subscription.categoryId ?? '');
  const [nextRenewalAt, setNextRenewalAt] = useState(subscription.nextRenewalAt.slice(0, 10));

  function onSave() {
    setErr(null);
    startTransition(async () => {
      try {
        await updateSubscription({
          id: subscription.id,
          service: service.trim(),
          amount: toMinorUnits(Number(amount), subscription.currency),
          currency: subscription.currency,
          cadence,
          accountId,
          categoryId: categoryId ? categoryId : null,
          nextRenewalAt,
        });
        setEditing(false);
        router.refresh();
      } catch (e) {
        setErr(e instanceof Error ? e.message : 'Failed to save');
      }
    });
  }

  function onCancelSub() {
    startTransition(async () => {
      await cancelSubscription(subscription.id);
      router.refresh();
    });
  }

  function onRestore() {
    startTransition(async () => {
      await restoreSubscription(subscription.id);
      router.refresh();
    });
  }

  function onDelete() {
    startTransition(async () => {
      await deleteSubscription(subscription.id);
      setDeleteOpen(false);
      router.refresh();
    });
  }

  const isCanceled = subscription.canceledAt !== null;

  if (editing) {
    return (
      <div className="rounded-lg bg-card p-4 shadow-card">
        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
          <div className="space-y-1.5 sm:col-span-2">
            <Label htmlFor={`service-${subscription.id}`}>Service</Label>
            <Input id={`service-${subscription.id}`} value={service} onChange={(e) => setService(e.target.value)} />
          </div>
          <div className="space-y-1.5">
            <Label htmlFor={`amount-${subscription.id}`}>Amount ({subscription.currency})</Label>
            <Input
              id={`amount-${subscription.id}`}
              inputMode="decimal"
              value={amount}
              onChange={(e) => setAmount(e.target.value)}
            />
          </div>
          <div className="space-y-1.5">
            <Label htmlFor={`cadence-${subscription.id}`}>Cadence</Label>
            <Select
              id={`cadence-${subscription.id}`}
              value={cadence}
              onChange={(e) => setCadence(e.target.value as 'monthly' | 'yearly')}
            >
              <option value="monthly">Monthly</option>
              <option value="yearly">Yearly</option>
            </Select>
          </div>
          <div className="space-y-1.5">
            <Label htmlFor={`account-${subscription.id}`}>Account</Label>
            <Select
              id={`account-${subscription.id}`}
              value={accountId}
              onChange={(e) => setAccountId(e.target.value)}
            >
              {accounts.map((a) => (
                <option key={a.id} value={a.id}>
                  {a.name}
                </option>
              ))}
            </Select>
          </div>
          <div className="space-y-1.5">
            <Label htmlFor={`category-${subscription.id}`}>Category</Label>
            <Select
              id={`category-${subscription.id}`}
              value={categoryId}
              onChange={(e) => setCategoryId(e.target.value)}
            >
              <option value="">— none —</option>
              {categories.map((c) => (
                <option key={c.id} value={c.id}>
                  {c.depth === 1 ? '    ' : ''}
                  {c.name}
                </option>
              ))}
            </Select>
          </div>
          <div className="space-y-1.5 sm:col-span-2">
            <Label htmlFor={`renewal-${subscription.id}`}>Next renewal</Label>
            <Input
              id={`renewal-${subscription.id}`}
              type="date"
              value={nextRenewalAt}
              onChange={(e) => setNextRenewalAt(e.target.value)}
            />
          </div>
        </div>
        {err ? <p className="mt-2 text-xs text-danger">{err}</p> : null}
        <div className="mt-4 flex gap-2">
          <Button type="button" size="sm" onClick={onSave} disabled={pending}>
            <Save className="h-3.5 w-3.5" />
            Save
          </Button>
          <Button type="button" size="sm" variant="outline" onClick={() => setEditing(false)} disabled={pending}>
            <XIcon className="h-3.5 w-3.5" />
            Cancel
          </Button>
        </div>
      </div>
    );
  }

  return (
    <>
      <div className="flex flex-wrap items-start justify-between gap-3 rounded-lg bg-card p-4 shadow-card">
        <div className="min-w-0 space-y-1">
          <p className="font-medium text-foreground">
            {subscription.service}
            {isCanceled ? (
              <span className="ml-2 rounded-sm bg-bg-elev-2 px-2 py-0.5 text-[10px] font-medium uppercase tracking-[0.08em] text-fg-muted">
                Canceled
              </span>
            ) : null}
          </p>
          <p className="text-sm text-fg-muted">
            <Money minor={subscription.amount} currency={subscription.currency} />
            <span className="mx-1">·</span>
            {subscription.cadence}
            <span className="mx-1">·</span>
            renews {formatRelativeDate(subscription.nextRenewalAt.slice(0, 10))}
          </p>
          <p className="text-xs text-fg-muted">
            {accountName}
            {categoryName ? (
              <>
                <span className="mx-1">·</span>
                {categoryName}
              </>
            ) : null}
          </p>
        </div>
        <div className="flex flex-wrap gap-1">
          {!isCanceled ? (
            <>
              <Button type="button" size="icon" variant="ghost" aria-label="Edit" onClick={() => setEditing(true)} disabled={pending}>
                <Pencil className="h-4 w-4" />
              </Button>
              <Button type="button" size="icon" variant="ghost" aria-label="Cancel subscription" onClick={onCancelSub} disabled={pending}>
                <XCircle className="h-4 w-4" />
              </Button>
            </>
          ) : (
            <Button type="button" size="icon" variant="ghost" aria-label="Restore" onClick={onRestore} disabled={pending}>
              <RotateCcw className="h-4 w-4" />
            </Button>
          )}
          <Button
            type="button"
            size="icon"
            variant="ghost"
            aria-label="Delete subscription"
            className="text-fg-muted hover:text-danger"
            onClick={() => setDeleteOpen(true)}
            disabled={pending}
          >
            <Trash2 className="h-4 w-4" />
          </Button>
        </div>
      </div>

      <Dialog open={deleteOpen} onOpenChange={setDeleteOpen}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Delete this subscription?</DialogTitle>
            <DialogDescription>
              Removes {subscription.service} permanently. Past transactions tagged to it are unaffected.
            </DialogDescription>
          </DialogHeader>
          <DialogFooter>
            <Button type="button" variant="outline" onClick={() => setDeleteOpen(false)} disabled={pending}>
              Cancel
            </Button>
            <Button type="button" variant="danger" onClick={onDelete} disabled={pending}>
              {pending ? 'Deleting…' : 'Delete'}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </>
  );
}
