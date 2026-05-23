import { Suspense } from 'react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { AccountsList } from '@/features/accounts/components/server/AccountsList';
import { AddAccountForm } from '@/features/accounts/components/client/AddAccountForm';
import { APP_NAME } from '@/core/config/constants';
import { NavBar } from '@/app/_components/NavBar';

export const dynamic = 'force-dynamic';

export default function AccountsPage() {
  return (
    <main className="container mx-auto max-w-2xl px-6 py-10">
      <NavBar />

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
