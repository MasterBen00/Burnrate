import { Suspense } from 'react';
import { ensureDefaults } from '@/core/db/seed';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { QuickAddForm } from '@/features/expenses/components/client/QuickAddForm';
import { RecentTransactions } from '@/features/expenses/components/server/RecentTransactions';
import { listAccountsForSelector } from '@/features/accounts/queries';
import { listCategoriesForSelector } from '@/features/categories/queries';
import { listRecurringRulesForSelector } from '@/features/recurring/queries';
import { NavBar } from '@/app/_components/NavBar';
import { OnboardingProvider } from '@/app/_components/OnboardingProvider';
import { PublicHome } from '@/app/_components/PublicHome';
import { currentUser } from '@/core/auth/session';
import { listTags } from '@/features/tags/queries';

export const dynamic = 'force-dynamic';

function greeting() {
  const hour = new Date().getHours();
  if (hour < 5) return 'Still up';
  if (hour < 12) return 'Good morning';
  if (hour < 18) return 'Good afternoon';
  return 'Good evening';
}

export default async function HomePage() {
  const user = await currentUser();
  if (!user) {
    return <PublicHome />;
  }
  const { firstAccountId, firstCategoryId } = await ensureDefaults(user.id);
  const todayIso = new Date().toISOString().slice(0, 10);
  const [accounts, categories, recurringRules, availableTags] = await Promise.all([
    listAccountsForSelector(user.id),
    listCategoriesForSelector(user.id),
    listRecurringRulesForSelector(user.id),
    listTags(user.id),
  ]);

  return (
    <main className="container mx-auto max-w-6xl px-6 py-6 lg:py-8">
      <NavBar />
      <OnboardingProvider />

      <header className="mb-6 space-y-1 md:mb-8">
        <p className="text-[10px] font-semibold uppercase tracking-[0.18em] text-muted-foreground">
          {greeting()}{user.email ? `, ${user.email.split('@')[0]}` : ''}
        </p>
        <h1 className="text-2xl font-semibold text-foreground md:text-3xl">Quick add</h1>
        <p className="hidden text-sm text-muted-foreground md:block">
          Log an expense, income, or transfer without leaving the ledger.
        </p>
      </header>

      <div className="grid items-start gap-6 lg:grid-cols-[minmax(420px,1fr)_minmax(0,1fr)]">
        <Card>
          <CardHeader>
            <CardTitle>New transaction</CardTitle>
          </CardHeader>
          <CardContent>
            <QuickAddForm
              accounts={accounts}
              categories={categories.map((c) => ({ id: c.id, name: c.name, depth: c.depth }))}
              defaultAccountId={firstAccountId}
              defaultCategoryId={firstCategoryId}
              initialDate={todayIso}
              recurringRules={recurringRules}
              userId={user.id}
              availableTags={availableTags}
            />
          </CardContent>
        </Card>

        <section className="space-y-3">
          <div className="flex items-baseline justify-between">
            <h2 className="text-base font-semibold">Recent</h2>
            <p className="text-xs text-muted-foreground">Last 20</p>
          </div>
          <Suspense fallback={<p className="text-sm text-muted-foreground">Loading...</p>}>
            <RecentTransactions userId={user.id} />
          </Suspense>
        </section>
      </div>
    </main>
  );
}
