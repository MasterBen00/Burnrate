import * as React from 'react';
import { ArrowDownRight, ArrowUpRight } from 'lucide-react';
import { cn } from '@/core/lib/cn';
import { Card, CardContent } from '@/components/ui/card';
import { StatPill } from '@/components/ui/stat-pill';
import { Money } from '@/components/ui/money';

type KpiCardProps = {
  label: string;
  /** Either provide minor+currency for a money value, or pass a raw display string in `valueText`. */
  minor?: number;
  currency?: string;
  valueText?: string;
  /** Optional delta percentage, e.g. -12 or 2.7. Renders an arrow + pill. */
  deltaPercent?: number;
  /** Optional caption shown under the value. */
  caption?: string;
  className?: string;
};

export function KpiCard({
  label,
  minor,
  currency,
  valueText,
  deltaPercent,
  caption,
  className,
}: KpiCardProps) {
  const value =
    valueText !== undefined ? (
      <span className="numeric text-[28px] font-semibold leading-tight tracking-normal">{valueText}</span>
    ) : minor !== undefined && currency ? (
      <Money minor={minor} currency={currency} className="text-[28px] font-semibold leading-tight tracking-normal" />
    ) : null;

  const deltaTone: 'positive' | 'negative' | 'neutral' =
    deltaPercent === undefined || deltaPercent === 0
      ? 'neutral'
      : deltaPercent > 0
        ? 'positive'
        : 'negative';
  const DeltaIcon = deltaPercent !== undefined && deltaPercent < 0 ? ArrowDownRight : ArrowUpRight;

  return (
    <Card className={cn('overflow-hidden', className)}>
      <CardContent className="space-y-2 p-5">
        <p className="text-[10px] font-medium uppercase tracking-[0.1em] text-fg-muted">{label}</p>
        <div>{value}</div>
        <div className="flex items-center gap-2">
          {deltaPercent !== undefined && (
            <StatPill tone={deltaTone}>
              <DeltaIcon className="h-3 w-3" />
              {Math.abs(deltaPercent).toFixed(1)}%
            </StatPill>
          )}
          {caption && <span className="text-xs text-fg-muted">{caption}</span>}
        </div>
      </CardContent>
    </Card>
  );
}
