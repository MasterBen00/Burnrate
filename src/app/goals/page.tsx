import { Suspense } from 'react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { NavBar } from '@/app/_components/NavBar';
import { requireUser } from '@/core/auth/session';
import { listAccountsForSelector } from '@/features/accounts/queries';
import { AddGoalForm } from '@/features/goals/components/client/AddGoalForm';
import { GoalsList } from '@/features/goals/components/server/GoalsList';
import { DEFAULT_CURRENCY } from '@/core/config/constants';

export const dynamic = 'force-dynamic';

export default async function GoalsPage() {
  const user = await requireUser();
  const accounts = await listAccountsForSelector(user.id);
  const accountOpts = accounts.map((a) => ({ id: a.id, name: a.name, currency: a.currency }));

  return (
    <main className="container mx-auto max-w-5xl px-6 py-6 lg:py-8">
      <NavBar />
      <header className="mb-6 space-y-1">
        <p className="text-[10px] font-semibold uppercase tracking-[0.18em] text-muted-foreground">Burnrate</p>
        <h1 className="text-3xl font-semibold text-foreground">Goals</h1>
        <p className="text-sm text-muted-foreground">
          Set a target and see progress. Bind it to an account, or track against your total liquid balance.
        </p>
      </header>

      <div className="grid gap-6 lg:grid-cols-[360px_minmax(0,1fr)]">
        <Card>
          <CardHeader>
            <CardTitle>Add goal</CardTitle>
          </CardHeader>
          <CardContent>
            <AddGoalForm accounts={accountOpts} defaultCurrency={DEFAULT_CURRENCY} />
          </CardContent>
        </Card>

        <Suspense fallback={<p className="text-sm text-muted-foreground">Loading…</p>}>
          <GoalsList userId={user.id} />
        </Suspense>
      </div>
    </main>
  );
}
