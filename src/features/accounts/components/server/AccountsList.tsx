import { listAccountsWithBalances } from '@/features/accounts/queries';
import { formatMoneyDisplay } from '@/core/lib/money';
import { ArchiveAccountButton } from '@/features/accounts/components/client/ArchiveAccountButton';

const TYPE_LABEL: Record<string, string> = {
  cash: 'Cash',
  bank: 'Bank',
  card: 'Card',
  savings: 'Savings',
  emergency: 'Emergency',
  bkash: 'bKash',
  nagad: 'Nagad',
  digital_wallet: 'Wallet',
};

export async function AccountsList({ includeArchived = false }: { includeArchived?: boolean }) {
  const rows = await listAccountsWithBalances(includeArchived);

  if (rows.length === 0) {
    return (
      <div className="rounded-lg border border-dashed border-border p-8 text-center">
        <p className="text-sm text-muted-foreground">No accounts yet. Add one above.</p>
      </div>
    );
  }

  return (
    <ul className="grid gap-3">
      {rows.map((a) => {
        const archived = a.archivedAt !== null;
        return (
          <li
            key={a.id}
            className={`flex items-center justify-between rounded-lg border border-border bg-card p-4 ${archived ? 'opacity-60' : ''}`}
          >
            <div className="min-w-0">
              <div className="flex items-baseline gap-2">
                <p className="truncate font-medium">{a.name}</p>
                <span className="text-xs uppercase tracking-wide text-muted-foreground">
                  {TYPE_LABEL[a.type] ?? a.type}
                </span>
                {archived && <span className="text-xs text-muted-foreground">· archived</span>}
              </div>
              <p className="text-xs text-muted-foreground">{a.currency}</p>
            </div>
            <div className="flex items-center gap-3">
              <p className="font-mono tabular-nums">{formatMoneyDisplay(a.balance, a.currency)}</p>
              <ArchiveAccountButton id={a.id} archived={archived} />
            </div>
          </li>
        );
      })}
    </ul>
  );
}
