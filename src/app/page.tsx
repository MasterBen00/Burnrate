import Link from 'next/link';
import { Suspense } from 'react';
import { ensureDefaults } from '@/core/db/seed';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { QuickAddForm } from '@/features/expenses/components/client/QuickAddForm';
import { RecentTransactions } from '@/features/expenses/components/server/RecentTransactions';
import { listAccountsForSelector } from '@/features/accounts/queries';
import { listCategoriesForSelector } from '@/features/categories/queries';
import { APP_NAME } from '@/core/config/constants';

export const dynamic = 'force-dynamic';

export default async function HomePage() {
  const { firstAccountId, firstCategoryId } = await ensureDefaults();
  const [accounts, categories] = await Promise.all([
    listAccountsForSelector(),
    listCategoriesForSelector(),
  ]);

  return (
    <main className="container mx-auto max-w-2xl px-6 py-10">
      <nav className="mb-6 flex items-center gap-4 text-sm">
        <span className="font-medium">Home</span>
        <span className="text-muted-foreground">/</span>
        <Link href="/dashboard" className="text-muted-foreground hover:text-foreground">
          Dashboard
        </Link>
        <span className="text-muted-foreground">/</span>
        <Link href="/accounts" className="text-muted-foreground hover:text-foreground">
          Accounts
        </Link>
        <span className="text-muted-foreground">/</span>
        <Link href="/categories" className="text-muted-foreground hover:text-foreground">
          Categories
        </Link>
        <span className="text-muted-foreground">/</span>
        <Link href="/exports" className="text-muted-foreground hover:text-foreground">
          Exports
        </Link>
      </nav>

      <header className="mb-8 space-y-1">
        <p className="text-xs uppercase tracking-widest text-muted-foreground">{APP_NAME} · v0.1.0</p>
        <h1 className="font-display text-foreground">Quick add</h1>
        <p className="text-sm text-muted-foreground">Log an expense or income. Dashboard lands next.</p>
      </header>

      <Card className="mb-8">
        <CardHeader>
          <CardTitle>New transaction</CardTitle>
        </CardHeader>
        <CardContent>
          <QuickAddForm
            accounts={accounts}
            categories={categories.map((c) => ({ id: c.id, name: c.name, depth: c.depth }))}
            defaultAccountId={firstAccountId}
            defaultCategoryId={firstCategoryId}
          />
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
