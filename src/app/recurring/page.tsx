import { Suspense } from 'react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { AddRuleForm } from '@/features/recurring/components/client/AddRuleForm';
import { RecurringRulesList } from '@/features/recurring/components/server/RecurringRulesList';
import { listAccountsForSelector } from '@/features/accounts/queries';
import { listCategoriesForSelector } from '@/features/categories/queries';
import { APP_NAME } from '@/core/config/constants';
import { NavBar } from '@/app/_components/NavBar';

export const dynamic = 'force-dynamic';

export default async function RecurringPage() {
  const [accounts, categories] = await Promise.all([
    listAccountsForSelector(),
    listCategoriesForSelector(),
  ]);

  const accountOpts = accounts.map((a) => ({ id: a.id, name: a.name, currency: a.currency }));
  // listCategoriesForSelector returns FlatCategory[] which already has .depth (0 | 1).
  const categoryOpts = categories.map((c) => ({ id: c.id, name: c.name, depth: c.depth }));

  return (
    <main className="container mx-auto max-w-2xl px-6 py-10">
      <NavBar />

      <header className="mb-8 space-y-1">
        <p className="text-xs uppercase tracking-widest text-muted-foreground">{APP_NAME}</p>
        <h1 className="font-display text-foreground">Recurring</h1>
        <p className="text-sm text-muted-foreground">
          Declare rent, salary, subscriptions. Linked transactions feed section 7 of the AI export.
        </p>
      </header>

      <Card className="mb-8">
        <CardHeader>
          <CardTitle>Add new rule</CardTitle>
        </CardHeader>
        <CardContent>
          <AddRuleForm accounts={accountOpts} categories={categoryOpts} />
        </CardContent>
      </Card>

      <Suspense fallback={<p className="text-sm text-muted-foreground">Loading…</p>}>
        <RecurringRulesList />
      </Suspense>
    </main>
  );
}
