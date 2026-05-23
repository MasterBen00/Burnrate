'use client';

import { useEffect, useState, useTransition } from 'react';
import { AlertTriangle, Trash2 } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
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
import { cn } from '@/core/lib/cn';
import {
  countTransactionsInRange,
  wipeTransactionsInRange,
  type WipeRange,
} from '@/features/account/wipe-actions';

const PRESETS = [
  { id: 'last-7-days', label: 'Last 7 days' },
  { id: 'last-30-days', label: 'Last 30 days' },
  { id: 'this-year', label: 'This year' },
  { id: 'all', label: 'All transactions' },
  { id: 'custom', label: 'Custom' },
] as const;

type PresetId = (typeof PRESETS)[number]['id'];

function rangeFromInputs(preset: PresetId | null, from: string, to: string): WipeRange | null {
  if (preset === null) return null;
  if (preset === 'custom') {
    if (!from || !to || from > to) return null;
    return { preset: 'custom', from, to };
  }
  return { preset };
}

export function DangerZone() {
  const [preset, setPreset] = useState<PresetId | null>(null);
  const [from, setFrom] = useState('');
  const [to, setTo] = useState('');
  const [count, setCount] = useState<number | null>(null);
  const [countErr, setCountErr] = useState<string | null>(null);
  const [dialogOpen, setDialogOpen] = useState(false);
  const [confirmText, setConfirmText] = useState('');
  const [pending, startTransition] = useTransition();

  const range = rangeFromInputs(preset, from, to);

  useEffect(() => {
    setCount(null);
    setCountErr(null);
    if (!range) return;
    let cancelled = false;
    countTransactionsInRange(range)
      .then((n) => {
        if (!cancelled) setCount(n);
      })
      .catch((err: unknown) => {
        if (!cancelled) setCountErr(err instanceof Error ? err.message : 'Failed to count');
      });
    return () => {
      cancelled = true;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [preset, from, to]);

  function onConfirm() {
    if (!range) return;
    startTransition(async () => {
      await wipeTransactionsInRange(range);
      setDialogOpen(false);
      setConfirmText('');
      setPreset(null);
      setFrom('');
      setTo('');
      setCount(null);
    });
  }

  const rangeLabelForDialog = (() => {
    if (!range) return '';
    if (range.preset === 'custom') return `From ${range.from} to ${range.to}`;
    return PRESETS.find((p) => p.id === range.preset)?.label ?? '';
  })();

  return (
    <>
      <Card id="danger-zone" className="border border-danger/30">
        <CardHeader>
          <CardTitle className="flex items-center gap-2 text-danger">
            <AlertTriangle className="h-4 w-4" />
            Danger zone
          </CardTitle>
          <p className="text-xs text-fg-muted">These actions cannot be undone.</p>
        </CardHeader>
        <CardContent className="space-y-4">
          <div>
            <p className="mb-2 text-sm font-medium text-foreground">Wipe transactions</p>
            <p className="mb-3 text-xs text-fg-muted">
              Permanently delete your transactions in a chosen range. Accounts,
              categories, and recurring rules stay.
            </p>

            <div className="flex flex-wrap gap-2">
              {PRESETS.map((p) => (
                <button
                  key={p.id}
                  type="button"
                  onClick={() => setPreset(p.id)}
                  className={cn(
                    'rounded-full px-3 py-1.5 text-xs font-medium transition-colors',
                    preset === p.id
                      ? 'bg-foreground text-background'
                      : 'bg-bg-elev-2 text-fg-muted hover:bg-bg-elev-3 hover:text-foreground',
                  )}
                >
                  {p.label}
                </button>
              ))}
            </div>

            {preset === 'custom' ? (
              <div className="mt-3 grid grid-cols-2 gap-3">
                <div className="space-y-1.5">
                  <Label htmlFor="wipe-from">From</Label>
                  <Input
                    id="wipe-from"
                    type="date"
                    value={from}
                    onChange={(e) => setFrom(e.target.value)}
                  />
                </div>
                <div className="space-y-1.5">
                  <Label htmlFor="wipe-to">To</Label>
                  <Input
                    id="wipe-to"
                    type="date"
                    value={to}
                    onChange={(e) => setTo(e.target.value)}
                  />
                </div>
                {from && to && from > to ? (
                  <p className="col-span-2 text-xs text-danger">
                    From must be on or before To.
                  </p>
                ) : null}
              </div>
            ) : null}

            {range ? (
              <p className="mt-3 text-sm">
                {countErr ? (
                  <span className="text-danger">{countErr}</span>
                ) : count === null ? (
                  <span className="text-fg-muted">Counting…</span>
                ) : count === 0 ? (
                  <span className="text-fg-muted">No transactions in this range.</span>
                ) : (
                  <span className="text-foreground">
                    <span className="numeric font-semibold">{count}</span> transaction
                    {count === 1 ? '' : 's'} will be deleted.
                  </span>
                )}
              </p>
            ) : null}

            <div className="mt-4">
              <Button
                type="button"
                variant="danger"
                disabled={!range || count === null || count === 0}
                onClick={() => setDialogOpen(true)}
              >
                <Trash2 className="h-4 w-4" />
                Wipe transactions
              </Button>
            </div>
          </div>
        </CardContent>
      </Card>

      <Dialog
        open={dialogOpen}
        onOpenChange={(o) => {
          setDialogOpen(o);
          if (!o) setConfirmText('');
        }}
      >
        <DialogContent>
          <DialogHeader>
            <DialogTitle>
              Delete {count ?? 0} transaction{count === 1 ? '' : 's'}?
            </DialogTitle>
            <DialogDescription>
              {rangeLabelForDialog}. This cannot be undone.
            </DialogDescription>
          </DialogHeader>

          <div className="space-y-1.5">
            <Label htmlFor="confirm-text">
              Type <span className="font-mono">DELETE</span> to confirm
            </Label>
            <Input
              id="confirm-text"
              value={confirmText}
              onChange={(e) => setConfirmText(e.target.value)}
              autoComplete="off"
              autoFocus
            />
          </div>

          <DialogFooter>
            <Button
              type="button"
              variant="outline"
              onClick={() => setDialogOpen(false)}
              disabled={pending}
            >
              Cancel
            </Button>
            <Button
              type="button"
              variant="danger"
              disabled={confirmText !== 'DELETE' || pending}
              onClick={onConfirm}
            >
              {pending ? 'Deleting…' : 'Delete'}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </>
  );
}
