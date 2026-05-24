import Link from 'next/link';
import { Coins } from 'lucide-react';
import { listBudgetsWithSpend } from '@/features/budgets/queries';
import { budgetProgress } from '@/features/budgets/analytics';
import { BudgetRow } from '@/features/budgets/components/client/BudgetRow';

type Props = { userId: string };

export async function BudgetList({ userId }: Props) {
  const rows = await listBudgetsWithSpend(userId);

  if (rows.length === 0) {
    return (
      <div className="rounded-lg border border-dashed border-border bg-bg-elev-1 p-8 text-center">
        <div className="mx-auto mb-3 grid h-10 w-10 place-items-center rounded-full bg-bg-elev-2 text-fg-muted">
          <Coins className="h-5 w-5" />
        </div>
        <h2 className="text-base font-semibold text-foreground">No budgets yet</h2>
        <p className="mx-auto mt-1 max-w-md text-sm text-muted-foreground">
          Pick a category on the left and set a monthly cap. Progress bars and over-budget
          warnings will show up here as soon as you spend in that category this month.
        </p>
        <p className="mx-auto mt-3 max-w-md text-xs text-fg-muted">
          You can also set a budget directly from each card on{' '}
          <Link href="/categories" className="underline-offset-4 hover:underline">
            /categories
          </Link>
          .
        </p>
      </div>
    );
  }

  const sorted = [...rows].sort((a, b) => {
    const ap = budgetProgress(a.amount, a.spentMinor).percent;
    const bp = budgetProgress(b.amount, b.spentMinor).percent;
    return bp - ap;
  });

  return (
    <ul className="space-y-3">
      {sorted.map((r) => {
        const p = budgetProgress(r.amount, r.spentMinor);
        return (
          <BudgetRow
            key={r.id}
            categoryId={r.categoryId}
            categoryName={r.categoryName}
            amount={r.amount}
            currency={r.currency}
            spentMinor={r.spentMinor}
            percent={p.percent}
            daysLeftInMonth={p.daysLeftInMonth}
            status={p.status}
          />
        );
      })}
    </ul>
  );
}
