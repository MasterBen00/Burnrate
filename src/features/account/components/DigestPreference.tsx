'use client';

import { useState, useTransition } from 'react';
import { Mail } from 'lucide-react';
import { setWeeklyDigest } from '../actions';

type Props = {
  initialEnabled: boolean;
};

export function DigestPreference({ initialEnabled }: Props) {
  const [enabled, setEnabled] = useState(initialEnabled);
  const [isPending, startTransition] = useTransition();

  function toggle() {
    const next = !enabled;
    setEnabled(next); // optimistic
    startTransition(async () => {
      try {
        await setWeeklyDigest(next);
      } catch {
        setEnabled(!next); // revert on failure
      }
    });
  }

  return (
    <div className="flex flex-wrap items-start justify-between gap-4">
      <div className="flex min-w-0 items-start gap-3">
        <span className="mt-0.5 flex h-8 w-8 shrink-0 items-center justify-center rounded-md bg-accent-soft text-accent">
          <Mail className="h-4 w-4" aria-hidden />
        </span>
        <div className="min-w-0 space-y-0.5">
          <p className="font-medium text-foreground">Weekly digest email</p>
          <p className="text-xs text-muted-foreground">
            A Monday-morning summary of last week&apos;s spend, runway, budget alerts, and upcoming bills.
            Only sent on weeks you logged activity.
          </p>
        </div>
      </div>

      <button
        type="button"
        role="switch"
        aria-checked={enabled}
        aria-label="Toggle weekly digest email"
        onClick={toggle}
        disabled={isPending}
        className={
          'relative inline-flex h-6 w-11 shrink-0 items-center rounded-full transition-colors disabled:opacity-60 ' +
          (enabled ? 'bg-accent' : 'bg-bg-elev-2 border border-border')
        }
      >
        <span
          className={
            'inline-block h-5 w-5 transform rounded-full bg-white shadow-sm transition-transform ' +
            (enabled ? 'translate-x-5' : 'translate-x-0.5')
          }
        />
      </button>
    </div>
  );
}
