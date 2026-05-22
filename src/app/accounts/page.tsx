import Link from 'next/link';
import { Suspense } from 'react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { AccountsList } from '@/features/accounts/components/server/AccountsList';
import { AddAccountForm } from '@/features/accounts/components/client/AddAccountForm';
import { APP_NAME } from '@/core/config/constants';

export const dynamic = 'force-dynamic';

export default function AccountsPage() {
  return (
    <main className="container mx-auto max-w-2xl px-6 py-10">
      <nav className="mb-6 flex items-center gap-4 text-sm">
        <Link href="/" className="text-muted-foreground hover:text-foreground">
          ← Home
        </Link>
        <span className="text-muted-foreground">/</span>
        <Link href="/dashboard" className="text-muted-foreground hover:text-foreground">
          Dashboard
        </Link>
        <span className="text-muted-foreground">/</span>
        <span className="font-medium">Accounts</span>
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
        <p className="text-xs uppercase tracking-widest text-muted-foreground">{APP_NAME}</p>
        <h1 className="font-display text-foreground">Accounts</h1>
        <p className="text-sm text-muted-foreground">
          Balances are derived from your transactions. Archive keeps history; nothing is deleted.
        </p>
      </header>

      <Card className="mb-8">
        <CardHeader>
          <CardTitle>Add account</CardTitle>
        </CardHeader>
        <CardContent>
          <AddAccountForm />
        </CardContent>
      </Card>

      <section className="space-y-3">
        <h2 className="text-lg font-medium">Your accounts</h2>
        <Suspense fallback={<p className="text-sm text-muted-foreground">Loading…</p>}>
          <AccountsList />
        </Suspense>
      </section>
    </main>
  );
}
