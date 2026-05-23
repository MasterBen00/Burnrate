'use client';

import { useRouter, useSearchParams } from 'next/navigation';
import { useState, useTransition } from 'react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import type { PeriodPreset } from '@/features/dashboard/dto';

const PRESETS: { id: PeriodPreset; label: string }[] = [
  { id: 'today', label: 'Today' },
  { id: 'this-week', label: 'Week' },
  { id: 'this-month', label: 'Month' },
  { id: 'last-30', label: 'Last 30' },
  { id: 'custom', label: 'Custom' },
];

type Props = {
  active: PeriodPreset;
  customFrom?: string;
  customTo?: string;
};

export function PeriodSelector({ active, customFrom, customTo }: Props) {
  const router = useRouter();
  const params = useSearchParams();
  const [isPending, startTransition] = useTransition();
  const [from, setFrom] = useState(customFrom ?? '');
  const [to, setTo] = useState(customTo ?? '');

  const setPreset = (id: PeriodPreset) => {
    const next = new URLSearchParams(params.toString());
    next.set('range', id);
    if (id !== 'custom') {
      next.delete('from');
      next.delete('to');
    }
    startTransition(() => router.push(`/dashboard?${next.toString()}`));
  };

  const applyCustom = () => {
    if (!from || !to) return;
    const next = new URLSearchParams(params.toString());
    next.set('range', 'custom');
    next.set('from', from);
    next.set('to', to);
    startTransition(() => router.push(`/dashboard?${next.toString()}`));
  };

  return (
    <div className="space-y-3">
      <div className="-mx-2 flex gap-2 overflow-x-auto px-2 [scrollbar-width:none] [&::-webkit-scrollbar]:hidden sm:mx-0 sm:flex-wrap sm:px-0">
        {PRESETS.map((p) => (
          <Button
            key={p.id}
            type="button"
            size="sm"
            variant={active === p.id ? 'default' : 'outline'}
            disabled={isPending}
            onClick={() => setPreset(p.id)}
            className="shrink-0"
          >
            {p.label}
          </Button>
        ))}
      </div>
      {active === 'custom' && (
        <div className="flex flex-wrap items-end gap-2">
          <div className="space-y-1">
            <label className="text-xs text-muted-foreground" htmlFor="custom-from">
              From
            </label>
            <Input id="custom-from" type="date" value={from} onChange={(e) => setFrom(e.target.value)} />
          </div>
          <div className="space-y-1">
            <label className="text-xs text-muted-foreground" htmlFor="custom-to">
              To
            </label>
            <Input id="custom-to" type="date" value={to} onChange={(e) => setTo(e.target.value)} />
          </div>
          <Button type="button" size="sm" disabled={isPending || !from || !to} onClick={applyCustom}>
            Apply
          </Button>
        </div>
      )}
    </div>
  );
}
