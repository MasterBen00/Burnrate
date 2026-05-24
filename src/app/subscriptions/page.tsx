import { Suspense } from 'react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Money } from '@/components/ui/money';
import { NavBar } from '@/app/_components/NavBar';
import { requireUser } from '@/core/auth/session';
import { listSubscriptions } from '@/features/subscriptions/queries';
import { listAccountsForSelector } from '@/features/accounts/queries';
import { listCategoriesForSelector } from '@/features/categories/queries';
import { monthlyCostFromSubscriptions } from '@/features/subscriptions/analytics';
import { AddSubscriptionForm } from '@/features/subscriptions/components/client/AddSubscriptionForm';
import { SubscriptionList } from '@/features/subscriptions/components/server/SubscriptionList';

export const dynamic = 'force-dynamic';

export default async function SubscriptionsPage() {
  const user = await requireUser();
  const [subs, accounts, categories] = await Promise.all([
    listSubscriptions(user.id),
    listAccountsForSelector(user.id),
    listCategoriesForSelector(user.id),
  ]);

  const monthlyCost = monthlyCostFromSubscriptions(subs);
  const currencies = Object.keys(monthlyCost);
  const activeCount = subs.filter((s) => s.canceledAt === null).length;

  const accountOpts = accounts.map((a) => ({ id: a.id, name: a.name, currency: a.currency }));
  const categoryOpts = categories.map((c) => ({ id: c.id, name: c.name, depth: c.depth }));

  return (
    <main className="container mx-auto max-w-5xl px-6 py-6 lg:py-8">
      <NavBar />

      <header className="mb-6 space-y-1">
        <p className="text-[10px] font-semibold uppercase tracking-[0.18em] text-muted-foreground">Burnrate</p>
        <h1 className="text-3xl font-semibold text-foreground">Subscriptions</h1>
        <p className="text-sm text-muted-foreground">
          Track what you pay every month. Cancel something here only removes it from the registry —
          past transactions stay.
        </p>
      </header>

      {activeCount > 0 ? (
        <section className="mb-6 rounded-lg bg-card p-5 shadow-card">
          <p className="text-[10px] font-semibold uppercase tracking-[0.14em] text-fg-muted">
            Monthly bleed · {activeCount} active
          </p>
          <p className="mt-1 flex flex-wrap items-baseline gap-x-3 gap-y-1">
            {currencies.length === 0 ? (
              <span className="text-2xl font-semibold text-foreground">—</span>
            ) : (
              currencies.map((cur) => (
                <span key={cur} className="text-2xl font-semibold text-foreground">
                  <Money minor={monthlyCost[cur] ?? 0} currency={cur} />
                  <span className="ml-1 text-sm font-normal text-fg-muted">/mo</span>
                </span>
              ))
            )}
          </p>
        </section>
      ) : null}

      <div className="grid gap-6 lg:grid-cols-[360px_minmax(0,1fr)]">
        <Card>
          <CardHeader>
            <CardTitle>Add subscription</CardTitle>
          </CardHeader>
          <CardContent>
            <AddSubscriptionForm accounts={accountOpts} categories={categoryOpts} />
          </CardContent>
        </Card>

        <Suspense fallback={<p className="text-sm text-muted-foreground">Loading...</p>}>
          <SubscriptionList userId={user.id} />
        </Suspense>
      </div>
    </main>
  );
}
