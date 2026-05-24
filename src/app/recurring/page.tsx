import { Suspense } from 'react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { AddRuleForm } from '@/features/recurring/components/client/AddRuleForm';
import { RecurringRulesList } from '@/features/recurring/components/server/RecurringRulesList';
import { RecurringSuggestionsList } from '@/features/recurring/components/server/RecurringSuggestionsList';
import { listAccountsForSelector } from '@/features/accounts/queries';
import { listCategoriesForSelector } from '@/features/categories/queries';
import { APP_NAME } from '@/core/config/constants';
import { NavBar } from '@/app/_components/NavBar';
import { requireUser } from '@/core/auth/session';

export const dynamic = 'force-dynamic';

export default async function RecurringPage() {
  const user = await requireUser();
  const [accounts, categories] = await Promise.all([
    listAccountsForSelector(user.id),
    listCategoriesForSelector(user.id),
  ]);

  const accountOpts = accounts.map((a) => ({ id: a.id, name: a.name, currency: a.currency }));
  const categoryOpts = categories.map((c) => ({ id: c.id, name: c.name, depth: c.depth }));

  return (
    <main className="container mx-auto max-w-5xl px-6 py-6 lg:py-8">
      <NavBar />

      <header className="mb-8 space-y-1">
        <p className="text-[10px] font-semibold uppercase tracking-[0.18em] text-muted-foreground">{APP_NAME}</p>
        <h1 className="text-3xl font-semibold text-foreground">Recurring</h1>
        <p className="text-sm text-muted-foreground">
          Declare rent, salary, subscriptions. Linked transactions feed section 7 of the AI export.
        </p>
      </header>

      <div className="grid gap-6 lg:grid-cols-[360px_minmax(0,1fr)]">
        <Card>
          <CardHeader>
            <CardTitle>Add new rule</CardTitle>
          </CardHeader>
          <CardContent>
            <AddRuleForm accounts={accountOpts} categories={categoryOpts} />
          </CardContent>
        </Card>

        <div className="space-y-6">
          <Suspense fallback={null}>
            <RecurringSuggestionsList userId={user.id} />
          </Suspense>
          <Suspense fallback={<p className="text-sm text-muted-foreground">Loading...</p>}>
            <RecurringRulesList userId={user.id} />
          </Suspense>
        </div>
      </div>
    </main>
  );
}
