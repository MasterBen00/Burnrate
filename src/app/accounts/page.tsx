import { Suspense } from 'react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { AccountsList } from '@/features/accounts/components/server/AccountsList';
import { AddAccountForm } from '@/features/accounts/components/client/AddAccountForm';
import { APP_NAME } from '@/core/config/constants';
import { NavBar } from '@/app/_components/NavBar';

export const dynamic = 'force-dynamic';

export default function AccountsPage() {
  return (
    <main className="container mx-auto max-w-5xl px-6 py-6 lg:py-8">
      <NavBar />

      <header className="mb-8 space-y-1">
        <p className="text-[10px] font-semibold uppercase tracking-[0.18em] text-muted-foreground">{APP_NAME}</p>
        <h1 className="text-3xl font-semibold text-foreground">Accounts</h1>
        <p className="text-sm text-muted-foreground">
          Balances are derived from your transactions. Archive keeps history; nothing is deleted.
        </p>
      </header>

      <div className="grid gap-6 lg:grid-cols-[360px_minmax(0,1fr)]">
        <Card>
          <CardHeader>
            <CardTitle>Add account</CardTitle>
          </CardHeader>
          <CardContent>
            <AddAccountForm />
          </CardContent>
        </Card>

        <section className="space-y-3">
          <h2 className="text-base font-semibold">Your accounts</h2>
          <Suspense fallback={<p className="text-sm text-muted-foreground">Loading...</p>}>
            <AccountsList />
          </Suspense>
        </section>
      </div>
    </main>
  );
}
