import * as React from 'react';
import { cn } from '@/core/lib/cn';

type Tone = 'accent' | 'positive' | 'negative' | 'neutral' | 'warning';

const toneClass: Record<Tone, string> = {
  accent: 'bg-accent-soft text-accent',
  positive: 'bg-accent-soft text-positive',
  negative: 'bg-negative/10 text-negative',
  neutral: 'bg-bg-elev-2 text-fg-muted',
  warning: 'bg-warning/15 text-warning',
};

export function StatPill({
  children,
  tone = 'accent',
  className,
}: {
  children: React.ReactNode;
  tone?: Tone;
  className?: string;
}) {
  return (
    <span
      className={cn(
        'inline-flex items-center gap-1 rounded-sm px-2 py-0.5 text-xs font-medium',
        toneClass[tone],
        className,
      )}
    >
      {children}
    </span>
  );
}
