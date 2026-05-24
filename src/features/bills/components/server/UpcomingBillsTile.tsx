import { eq } from 'drizzle-orm';
import { CalendarClock } from 'lucide-react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Money } from '@/components/ui/money';
import { db } from '@/core/db/client';
import { recurringRules } from '@/core/db/schema';
import { RecurringRuleSchema, type RecurringRule } from '@/core/domain/recurringRule';
import { upcomingBills } from '@/core/analytics/metrics/upcomingBills';
import { nowIso } from '@/core/lib/dates';

type Props = { userId: string };

function relativeLabel(daysUntil: number): string {
  if (daysUntil === 0) return 'Today';
  if (daysUntil === 1) return 'Tomorrow';
  if (daysUntil < 7) return `In ${daysUntil} days`;
  if (daysUntil < 14) return 'Next week';
  return `In ${daysUntil} days`;
}

function shortDate(iso: string): string {
  const d = new Date(iso);
  return d.toLocaleDateString('en-US', { month: 'short', day: 'numeric', timeZone: 'UTC' });
}

export async function UpcomingBillsTile({ userId }: Props) {
  const rows = await db.select().from(recurringRules).where(eq(recurringRules.userId, userId));
  const rules: RecurringRule[] = rows.map((r) => RecurringRuleSchema.parse(r));

  const bills = upcomingBills({ rules, nowIso: nowIso(), horizonDays: 30 }).slice(0, 8);
  if (bills.length === 0) return null;

  const total = bills.reduce((sum, b) => sum + b.amount, 0);
  const firstCurrency = bills[0]?.currency ?? 'BDT';
  const sameCurrency = bills.every((b) => b.currency === firstCurrency);

  return (
    <Card>
      <CardHeader className="flex flex-row items-center justify-between gap-2 space-y-0">
        <CardTitle className="flex items-center gap-2">
          <CalendarClock className="h-4 w-4 text-fg-muted" />
          Coming up · next 30 days
        </CardTitle>
        {sameCurrency ? (
          <span className="text-xs text-fg-muted numeric">
            Total <Money minor={total} currency={firstCurrency} className="text-foreground" />
          </span>
        ) : (
          <span className="text-xs text-fg-muted numeric">{bills.length} bills</span>
        )}
      </CardHeader>
      <CardContent>
        <ul className="space-y-2">
          {bills.map((b) => (
            <li
              key={`${b.ruleId}-${b.occurredAtDay}`}
              className="flex flex-wrap items-baseline justify-between gap-2 rounded-md border border-border bg-bg-elev-1 p-3 text-sm"
            >
              <div className="flex min-w-0 flex-1 items-baseline gap-2">
                <span className="font-medium text-foreground">{b.label}</span>
                <span className="text-xs text-fg-muted">· {b.cadence}</span>
              </div>
              <div className="flex items-baseline gap-3">
                <span className="text-xs text-fg-muted">
                  {relativeLabel(b.daysUntil)} · {shortDate(b.occurredAtIso)}
                </span>
                <Money
                  minor={b.amount}
                  currency={b.currency}
                  className="font-semibold text-foreground"
                />
              </div>
            </li>
          ))}
        </ul>
      </CardContent>
    </Card>
  );
}
