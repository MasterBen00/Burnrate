'use client';

import { useState, useTransition } from 'react';
import { useRouter } from 'next/navigation';
import { Check, Pencil, RotateCcw, Save, Trash2, X as XIcon } from 'lucide-react';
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
  completeGoal,
  deleteGoal,
  reopenGoal,
  updateGoal,
} from '@/features/goals/actions';
import type { Goal } from '@/core/domain/goal';
import type { GoalProgress } from '@/features/goals/analytics';

const STATUS_BAR: Record<'on-track' | 'behind' | 'completed', string> = {
  'on-track': 'bg-accent',
  behind: 'bg-warning',
  completed: 'bg-accent',
};

const STATUS_LABEL: Record<'on-track' | 'behind' | 'completed', string> = {
  'on-track': 'On track',
  behind: 'Behind',
  completed: 'Completed',
};

const STATUS_BADGE: Record<'on-track' | 'behind' | 'completed', string> = {
  'on-track': 'bg-accent-soft text-accent',
  behind: 'bg-warning/15 text-warning',
  completed: 'bg-accent-soft text-accent',
};

type Props = {
  goal: Goal;
  progress: GoalProgress;
  accounts: { id: string; name: string }[];
};

export function GoalCard({ goal, progress, accounts }: Props) {
  const router = useRouter();
  const [editing, setEditing] = useState(false);
  const [deleteOpen, setDeleteOpen] = useState(false);
  const [pending, startTransition] = useTransition();

  const [label, setLabel] = useState(goal.label);
  const [amount, setAmount] = useState(toMajorUnits(goal.targetAmount, goal.currency).toString());
  const [targetDate, setTargetDate] = useState(goal.targetDate.slice(0, 10));
  const [accountId, setAccountId] = useState(goal.accountId ?? '');

  function onSave() {
    startTransition(async () => {
      await updateGoal({
        id: goal.id,
        label: label.trim(),
        targetAmount: toMinorUnits(Number(amount), goal.currency),
        currency: goal.currency,
        targetDate,
        accountId: accountId ? accountId : null,
      });
      setEditing(false);
      router.refresh();
    });
  }

  function onComplete() {
    startTransition(async () => {
      await completeGoal(goal.id);
      router.refresh();
    });
  }

  function onReopen() {
    startTransition(async () => {
      await reopenGoal(goal.id);
      router.refresh();
    });
  }

  function onDelete() {
    startTransition(async () => {
      await deleteGoal(goal.id);
      setDeleteOpen(false);
      router.refresh();
    });
  }

  const isCompleted = goal.completedAt !== null;
  const accountName = goal.accountId ? accounts.find((a) => a.id === goal.accountId)?.name ?? 'unknown account' : 'all liquid accounts';
  const widthPct = Math.min(100, progress.percent);

  if (editing) {
    return (
      <div className="rounded-lg bg-card p-4 shadow-card">
        <div className="space-y-3">
          <div className="space-y-1.5">
            <Label htmlFor={`label-${goal.id}`}>Label</Label>
            <Input id={`label-${goal.id}`} value={label} onChange={(e) => setLabel(e.target.value)} />
          </div>
          <div className="grid grid-cols-2 gap-3">
            <div className="space-y-1.5">
              <Label htmlFor={`amount-${goal.id}`}>Target ({goal.currency})</Label>
              <Input
                id={`amount-${goal.id}`}
                inputMode="decimal"
                value={amount}
                onChange={(e) => setAmount(e.target.value)}
              />
            </div>
            <div className="space-y-1.5">
              <Label htmlFor={`date-${goal.id}`}>Target date</Label>
              <Input
                id={`date-${goal.id}`}
                type="date"
                value={targetDate}
                onChange={(e) => setTargetDate(e.target.value)}
              />
            </div>
          </div>
          <div className="space-y-1.5">
            <Label htmlFor={`account-${goal.id}`}>Track via account</Label>
            <Select
              id={`account-${goal.id}`}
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
        </div>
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
      <div className="rounded-lg bg-card p-4 shadow-card">
        <div className="flex flex-wrap items-start justify-between gap-3">
          <div className="min-w-0 space-y-1">
            <p className="font-medium text-foreground">
              {goal.label}
              <span className={`ml-2 rounded-sm px-2 py-0.5 text-[10px] font-medium uppercase tracking-[0.08em] ${STATUS_BADGE[progress.status]}`}>
                {STATUS_LABEL[progress.status]}
              </span>
            </p>
            <p className="text-xs text-fg-muted">
              By {goal.targetDate.slice(0, 10)} · {accountName}
              {!isCompleted && progress.daysLeft > 0 ? <> · {progress.daysLeft} days left</> : null}
            </p>
          </div>
          <div className="flex flex-wrap gap-1">
            {!isCompleted ? (
              <>
                <Button type="button" size="icon" variant="ghost" aria-label="Edit" onClick={() => setEditing(true)} disabled={pending}>
                  <Pencil className="h-4 w-4" />
                </Button>
                <Button type="button" size="icon" variant="ghost" aria-label="Mark complete" onClick={onComplete} disabled={pending}>
                  <Check className="h-4 w-4" />
                </Button>
              </>
            ) : (
              <Button type="button" size="icon" variant="ghost" aria-label="Reopen" onClick={onReopen} disabled={pending}>
                <RotateCcw className="h-4 w-4" />
              </Button>
            )}
            <Button
              type="button"
              size="icon"
              variant="ghost"
              aria-label="Delete goal"
              className="text-fg-muted hover:text-danger"
              onClick={() => setDeleteOpen(true)}
              disabled={pending}
            >
              <Trash2 className="h-4 w-4" />
            </Button>
          </div>
        </div>

        <div className="mt-3">
          <div className="mb-1 flex flex-wrap items-baseline justify-between gap-2 text-xs">
            <span className="text-fg-muted">
              <Money minor={progress.progressMinor} currency={goal.currency} className="text-foreground" />
              <span className="mx-1">/</span>
              <Money minor={progress.targetMinor} currency={goal.currency} />
              <span className="ml-2 numeric">{Math.round(progress.percent)}%</span>
            </span>
            {!isCompleted && progress.perMonthMinor > 0 ? (
              <span className="text-xs text-fg-muted">
                Need <Money minor={progress.perMonthMinor} currency={goal.currency} className="text-foreground" />/mo
              </span>
            ) : null}
          </div>
          <div className="h-2 w-full overflow-hidden rounded-full bg-bg-elev-2">
            <div className={'h-full ' + STATUS_BAR[progress.status]} style={{ width: `${widthPct}%` }} />
          </div>
        </div>
      </div>

      <Dialog open={deleteOpen} onOpenChange={setDeleteOpen}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Delete goal “{goal.label}”?</DialogTitle>
            <DialogDescription>This cannot be undone.</DialogDescription>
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
