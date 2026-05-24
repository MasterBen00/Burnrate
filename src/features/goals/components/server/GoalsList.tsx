import { db } from '@/core/db/client';
import { accounts as accountsTable, transactions as txTable } from '@/core/db/schema';
import { and, eq, isNull } from 'drizzle-orm';
import { AccountSchema, type Account } from '@/core/domain/account';
import { TransactionSchema, type Transaction } from '@/core/domain/transaction';
import { listGoals } from '@/features/goals/queries';
import { goalProgress } from '@/features/goals/analytics';
import { GoalCard } from '@/features/goals/components/client/GoalCard';

type Props = { userId: string };

export async function GoalsList({ userId }: Props) {
  const [goalsList, acctRows, txRows] = await Promise.all([
    listGoals(userId),
    db.select().from(accountsTable).where(and(eq(accountsTable.userId, userId), isNull(accountsTable.archivedAt))),
    db.select().from(txTable).where(eq(txTable.userId, userId)),
  ]);
  const accounts: Account[] = acctRows.map((r) => AccountSchema.parse(r));
  const transactions: Transaction[] = txRows.map((r) => TransactionSchema.parse(r));

  const active = goalsList.filter((g) => g.completedAt === null);
  const completed = goalsList.filter((g) => g.completedAt !== null);

  const acctOpts = accounts.map((a) => ({ id: a.id, name: a.name }));

  return (
    <div className="space-y-6">
      <section className="space-y-3">
        <h2 className="text-sm font-medium text-foreground">Active ({active.length})</h2>
        {active.length === 0 ? (
          <p className="text-sm text-fg-muted">No active goals yet.</p>
        ) : (
          active.map((goal) => {
            const progress = goalProgress({
              targetAmount: goal.targetAmount,
              targetDate: goal.targetDate,
              accountId: goal.accountId,
              completedAt: goal.completedAt,
              accounts,
              transactions,
            });
            return <GoalCard key={goal.id} goal={goal} progress={progress} accounts={acctOpts} />;
          })
        )}
      </section>

      {completed.length > 0 ? (
        <details className="group">
          <summary className="cursor-pointer rounded-md px-2 py-1.5 text-sm font-medium text-fg-muted hover:bg-bg-elev-2 hover:text-foreground">
            Completed ({completed.length})
          </summary>
          <div className="mt-3 space-y-3">
            {completed.map((goal) => {
              const progress = goalProgress({
                targetAmount: goal.targetAmount,
                targetDate: goal.targetDate,
                accountId: goal.accountId,
                completedAt: goal.completedAt,
                accounts,
                transactions,
              });
              return <GoalCard key={goal.id} goal={goal} progress={progress} accounts={acctOpts} />;
            })}
          </div>
        </details>
      ) : null}
    </div>
  );
}
