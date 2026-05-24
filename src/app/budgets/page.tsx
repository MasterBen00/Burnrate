import { Suspense } from 'react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { NavBar } from '@/app/_components/NavBar';
import { requireUser } from '@/core/auth/session';
import { listCategoriesForSelector } from '@/features/categories/queries';
import { listBudgets } from '@/features/budgets/queries';
import { AddBudgetForm } from '@/features/budgets/components/client/AddBudgetForm';
import { BudgetList } from '@/features/budgets/components/server/BudgetList';
import { DEFAULT_CURRENCY } from '@/core/config/constants';

export const dynamic = 'force-dynamic';

export default async function BudgetsPage() {
  const user = await requireUser();
  const [categories, existingBudgets] = await Promise.all([
    listCategoriesForSelector(user.id),
    listBudgets(user.id),
  ]);

  const alreadyBudgeted = new Set(existingBudgets.map((b) => b.categoryId));
  const categoryOpts = categories
    .filter((c) => c.archivedAt === null)
    .map((c) => ({ id: c.id, name: c.name, depth: c.depth }));

  return (
    <main className="container mx-auto max-w-5xl px-6 py-6 lg:py-8">
      <NavBar />
      <header className="mb-6 space-y-1">
        <p className="text-[10px] font-semibold uppercase tracking-[0.18em] text-muted-foreground">
          Burnrate
        </p>
        <h1 className="text-3xl font-semibold text-foreground">Budgets</h1>
        <p className="text-sm text-muted-foreground">
          Set a monthly cap per category. Progress is computed from this month&rsquo;s
          transactions; the bar turns amber at 75% (with a week left) and red over 100%.
        </p>
      </header>

      <div className="grid items-start gap-6 lg:grid-cols-[360px_minmax(0,1fr)]">
        <Card>
          <CardHeader>
            <CardTitle>Add budget</CardTitle>
          </CardHeader>
          <CardContent>
            <AddBudgetForm
              categories={categoryOpts}
              alreadyBudgeted={alreadyBudgeted}
              defaultCurrency={DEFAULT_CURRENCY}
            />
          </CardContent>
        </Card>

        <Suspense fallback={<p className="text-sm text-muted-foreground">Loading…</p>}>
          <BudgetList userId={user.id} />
        </Suspense>
      </div>
    </main>
  );
}
