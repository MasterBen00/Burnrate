import * as React from 'react';
import { cn } from '@/core/lib/cn';
import { formatMoneyDisplay } from '@/core/lib/money';

type Intent = 'positive' | 'negative' | 'neutral' | 'muted';

type MoneyProps = {
  /** Amount in minor units (cents, paisa). */
  minor: number;
  /** ISO 4217 currency code (USD, BDT, EUR, GBP, INR, JPY). */
  currency: string;
  /** Color intent. Defaults to "neutral" (uses --fg). */
  intent?: Intent;
  /** Force a sign prefix even on zero / positive amounts. */
  signed?: boolean;
  className?: string;
};

const intentClass: Record<Intent, string> = {
  positive: 'text-positive',
  negative: 'text-negative',
  neutral: 'text-foreground',
  muted: 'text-fg-muted',
};

export function Money({ minor, currency, intent = 'neutral', signed = false, className }: MoneyProps) {
  const absDisplay = formatMoneyDisplay(Math.abs(minor), currency);
  const text =
    minor < 0 ? `-${absDisplay}` : signed && minor > 0 ? `+${absDisplay}` : absDisplay;

  return <span className={cn('numeric', intentClass[intent], className)}>{text}</span>;
}
