import { Suspense } from 'react';
import { ensureDefaults } from '@/core/db/seed';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { QuickAddForm } from '@/features/expenses/components/client/QuickAddForm';
import { RecentTransactions } from '@/features/expenses/components/server/RecentTransactions';
import { APP_NAME } from '@/core/config/constants';

export const dynamic = 'force-dynamic';

export default async function HomePage() {
  const { accountId, categoryId } = await ensureDefaults();

  return (
    <main className="container mx-auto max-w-2xl px-6 py-10">
      <header className="mb-8 space-y-1">
        <p className="text-xs uppercase tracking-widest text-muted-foreground">{APP_NAME} · v0.1.0</p>
        <h1 className="font-display text-foreground">Quick add</h1>
        <p className="text-sm text-muted-foreground">Log an expense or income. The rest of the app comes online next.</p>
      </header>

      <Card className="mb-8">
        <CardHeader>
          <CardTitle>New transaction</CardTitle>
        </CardHeader>
        <CardContent>
          <QuickAddForm accountId={accountId} categoryId={categoryId} />
        </CardContent>
      </Card>

      <section className="space-y-3">
        <div className="flex items-baseline justify-between">
          <h2 className="text-lg font-medium">Recent</h2>
          <p className="text-xs text-muted-foreground">Last 20</p>
        </div>
        <Suspense fallback={<p className="text-sm text-muted-foreground">Loading…</p>}>
          <RecentTransactions />
        </Suspense>
      </section>
    </main>
  );
}
