import { listAccountsWithBalances } from '@/features/accounts/queries';
import { formatMoneyDisplay } from '@/core/lib/money';
import { DEFAULT_CURRENCY } from '@/core/config/constants';

export async function AccountsHeaderStats({ userId }: { userId: string }) {
  const rows = await listAccountsWithBalances(userId, false);
  if (rows.length === 0) return null;

  const totalsByCurrency = new Map<string, number>();
  for (const r of rows) {
    totalsByCurrency.set(r.currency, (totalsByCurrency.get(r.currency) ?? 0) + r.balance);
  }
  const primaryCurrency = rows[0]?.currency ?? DEFAULT_CURRENCY;
  const primaryTotal = totalsByCurrency.get(primaryCurrency) ?? 0;
  const extraCurrencies = [...totalsByCurrency.entries()].filter(([c]) => c !== primaryCurrency);

  const archivedCount = rows.filter((r) => r.archivedAt !== null).length;
  const activeCount = rows.length - archivedCount;

  return (
    <div className="flex flex-wrap items-center gap-3 rounded-2xl border border-border bg-bg-elev-1 px-4 py-3 text-sm">
      <Stat label="Active accounts" value={String(activeCount)} />
      <Divider />
      <Stat
        label={`Net total (${primaryCurrency})`}
        value={formatMoneyDisplay(primaryTotal, primaryCurrency)}
        emphasis
      />
      {extraCurrencies.map(([cur, total]) => (
        <span key={cur} className="contents">
          <Divider />
          <Stat label={cur} value={formatMoneyDisplay(total, cur)} />
        </span>
      ))}
    </div>
  );
}

function Stat({ label, value, emphasis = false }: { label: string; value: string; emphasis?: boolean }) {
  return (
    <div className="space-y-0.5">
      <p className="text-[10px] font-semibold uppercase tracking-[0.14em] text-muted-foreground">{label}</p>
      <p className={`numeric tabular-nums ${emphasis ? 'text-lg font-semibold text-foreground' : 'text-sm text-foreground'}`}>
        {value}
      </p>
    </div>
  );
}

function Divider() {
  return <span aria-hidden className="h-8 w-px shrink-0 bg-border" />;
}
