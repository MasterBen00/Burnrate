import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Money } from '@/components/ui/money';
import { db } from '@/core/db/client';
import { accounts as accountsTable, transactions as txTable } from '@/core/db/schema';
import { and, eq, isNull } from 'drizzle-orm';
import { AccountSchema, type Account } from '@/core/domain/account';
import { TransactionSchema, type Transaction } from '@/core/domain/transaction';
import { listGoals } from '@/features/goals/queries';
import { goalProgress } from '@/features/goals/analytics';

type Props = { userId: string };

const STATUS_BAR: Record<'on-track' | 'behind' | 'completed', string> = {
  'on-track': 'bg-accent',
  behind: 'bg-warning',
  completed: 'bg-accent',
};

export async function GoalsTile({ userId }: Props) {
  const [goalsList, acctRows, txRows] = await Promise.all([
    listGoals(userId),
    db.select().from(accountsTable).where(and(eq(accountsTable.userId, userId), isNull(accountsTable.archivedAt))),
    db.select().from(txTable).where(eq(txTable.userId, userId)),
  ]);
  const active = goalsList.filter((g) => g.completedAt === null).slice(0, 3);
  if (active.length === 0) return null;
  const accounts: Account[] = acctRows.map((r) => AccountSchema.parse(r));
  const transactions: Transaction[] = txRows.map((r) => TransactionSchema.parse(r));

  return (
    <Card>
      <CardHeader>
        <CardTitle>Savings goals</CardTitle>
      </CardHeader>
      <CardContent className="space-y-3">
        {active.map((goal) => {
          const p = goalProgress({
            targetAmount: goal.targetAmount,
            targetDate: goal.targetDate,
            accountId: goal.accountId,
            completedAt: goal.completedAt,
            accounts,
            transactions,
          });
          const widthPct = Math.min(100, p.percent);
          return (
            <div key={goal.id}>
              <div className="mb-1 flex items-baseline justify-between text-xs">
                <span className="font-medium text-foreground">{goal.label}</span>
                <span className="text-fg-muted">
                  <Money minor={p.progressMinor} currency={goal.currency} className="text-foreground" />
                  <span className="mx-1">/</span>
                  <Money minor={p.targetMinor} currency={goal.currency} />
                  <span className="ml-2 numeric">{Math.round(p.percent)}%</span>
                </span>
              </div>
              <div className="h-1.5 w-full overflow-hidden rounded-full bg-bg-elev-2">
                <div className={'h-full ' + STATUS_BAR[p.status]} style={{ width: `${widthPct}%` }} />
              </div>
            </div>
          );
        })}
      </CardContent>
    </Card>
  );
}
