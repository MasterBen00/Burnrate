import { Suspense } from 'react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { AccountsList } from '@/features/accounts/components/server/AccountsList';
import { AccountsHeaderStats } from '@/features/accounts/components/server/AccountsHeaderStats';
import { AddAccountForm } from '@/features/accounts/components/client/AddAccountForm';
import { APP_NAME } from '@/core/config/constants';
import { NavBar } from '@/app/_components/NavBar';
import { requireUser } from '@/core/auth/session';

export const dynamic = 'force-dynamic';

export default async function AccountsPage() {
  const user = await requireUser();
  return (
    <main className="container mx-auto max-w-5xl px-6 py-6 lg:py-8">
      <NavBar />

      <header className="mb-6 space-y-1 md:mb-8">
        <p className="text-[10px] font-semibold uppercase tracking-[0.18em] text-muted-foreground">{APP_NAME}</p>
        <h1 className="text-2xl font-semibold text-foreground md:text-3xl">Accounts</h1>
        <p className="hidden text-sm text-muted-foreground md:block">
          Balances are derived from your transactions. Archive keeps history; nothing is deleted.
        </p>
      </header>

      <Suspense fallback={null}>
        <AccountsHeaderStats userId={user.id} />
      </Suspense>

      <div className="mt-6 grid gap-6 lg:grid-cols-[360px_minmax(0,1fr)]">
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
            <AccountsList userId={user.id} />
          </Suspense>
        </section>
      </div>
    </main>
  );
}
