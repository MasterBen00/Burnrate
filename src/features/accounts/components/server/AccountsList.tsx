import { AccountCard } from '@/features/accounts/components/client/AccountCard';
import { listAccountsWithBalances } from '@/features/accounts/queries';

export async function AccountsList({ includeArchived = false }: { includeArchived?: boolean }) {
  const rows = await listAccountsWithBalances(includeArchived);

  if (rows.length === 0) {
    return (
      <div className="rounded-lg border border-dashed border-border bg-bg-elev-1 p-8 text-center">
        <p className="text-sm text-muted-foreground">No accounts yet. Add one above.</p>
      </div>
    );
  }

  return (
    <ul className="grid gap-3">
      {rows.map((account) => (
        <AccountCard key={account.id} account={account} />
      ))}
    </ul>
  );
}
