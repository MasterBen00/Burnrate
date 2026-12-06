import Link from 'next/link';
import { NavBar } from '@/app/_components/NavBar';
import { requireUser } from '@/core/auth/session';
import { listAccountsForSelector } from '@/features/accounts/queries';
import { listStatementImports } from '@/features/expenses/statement-store';
import { StatementImport } from './StatementImport';

export const dynamic = 'force-dynamic';

export default async function TransactionImportPage() {
  const user = await requireUser();
  const [accounts, batches] = await Promise.all([
    listAccountsForSelector(user.id),
    listStatementImports(user.id),
  ]);

  return (
    <main className="container mx-auto max-w-5xl px-6 py-6 lg:py-8">
      <NavBar />
      <Link href="/transactions" className="text-sm text-muted-foreground hover:text-foreground">← Transactions</Link>
      <h1 className="my-4 text-3xl font-semibold text-foreground">Import a bank statement</h1>
      <StatementImport accounts={accounts} batches={batches} />
    </main>
  );
}
