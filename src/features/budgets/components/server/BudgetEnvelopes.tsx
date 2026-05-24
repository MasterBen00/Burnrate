import Link from 'next/link';
import { Coins, ArrowRight } from 'lucide-react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Money } from '@/components/ui/money';
import { listBudgetsWithSpend } from '@/features/budgets/queries';
import { budgetProgress } from '@/features/budgets/analytics';

type Props = { userId: string };

const STATUS_CLASS: Record<'on-track' | 'warning' | 'exceeded', string> = {
  'on-track': 'bg-accent',
  warning: 'bg-warning',
  exceeded: 'bg-danger',
};

const STATUS_LABEL: Record<'on-track' | 'warning' | 'exceeded', string> = {
  'on-track': 'On track',
  warning: 'Watch',
  exceeded: 'Over',
};

export async function BudgetEnvelopes({ userId }: Props) {
  const rows = await listBudgetsWithSpend(userId);

  if (rows.length === 0) {
    return (
      <Card>
        <CardContent className="flex flex-wrap items-center justify-between gap-3 py-4">
          <div className="flex items-center gap-3">
            <div className="grid h-9 w-9 place-items-center rounded-full bg-bg-elev-2 text-fg-muted">
              <Coins className="h-4 w-4" />
            </div>
            <div>
              <div className="text-sm font-medium text-foreground">Set a monthly budget</div>
              <div className="text-xs text-muted-foreground">
                Cap discretionary categories and watch progress here.
              </div>
            </div>
          </div>
          <Link
            href="/budgets"
            className="inline-flex items-center gap-1 rounded-full border border-border bg-bg-elev-1 px-3 py-1.5 text-xs font-medium text-foreground hover:bg-bg-elev-2"
          >
            Set up budgets
            <ArrowRight className="h-3 w-3" />
          </Link>
        </CardContent>
      </Card>
    );
  }

  return (
    <Card>
      <CardHeader className="flex flex-row items-center justify-between gap-2 space-y-0">
        <CardTitle>Budget envelopes</CardTitle>
        <Link
          href="/budgets"
          className="text-xs text-fg-muted underline-offset-4 hover:text-foreground hover:underline"
        >
          Manage
        </Link>
      </CardHeader>
      <CardContent className="space-y-4">
        {rows.map((r) => {
          const p = budgetProgress(r.amount, r.spentMinor);
          const widthPct = Math.min(100, p.percent);
          return (
            <div key={r.id}>
              <div className="mb-1 flex flex-wrap items-baseline justify-between gap-2 text-sm">
                <span className="font-medium text-foreground">{r.categoryName}</span>
                <span className="text-fg-muted">
                  <Money minor={r.spentMinor} currency={r.currency} /> /
                  <Money minor={r.amount} currency={r.currency} className="ml-1" />
                  <span className="ml-2 numeric text-xs">{Math.round(p.percent)}%</span>
                  <span className="ml-2 text-xs">· {p.daysLeftInMonth}d left</span>
                  <span
                    className={
                      'ml-2 rounded-sm px-2 py-0.5 text-[10px] font-medium uppercase tracking-[0.08em] ' +
                      (p.status === 'on-track'
                        ? 'bg-accent-soft text-accent'
                        : p.status === 'warning'
                          ? 'bg-warning/15 text-warning'
                          : 'bg-negative/15 text-negative')
                    }
                  >
                    {STATUS_LABEL[p.status]}
                  </span>
                </span>
              </div>
              <div className="h-2 w-full overflow-hidden rounded-full bg-bg-elev-2">
                <div className={'h-full ' + STATUS_CLASS[p.status]} style={{ width: `${widthPct}%` }} />
              </div>
            </div>
          );
        })}
      </CardContent>
    </Card>
  );
}
