import Link from 'next/link';
import { ensureDefaults } from '@/core/db/seed';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { PeriodSelector } from '@/features/dashboard/components/client/PeriodSelector';
import { MetricsCards } from '@/features/dashboard/components/server/MetricsCards';
import { CategoryBreakdownList } from '@/features/dashboard/components/server/CategoryBreakdownList';
import { TopTransactionsList } from '@/features/dashboard/components/server/TopTransactionsList';
import { CashflowChart } from '@/features/dashboard/components/client/CashflowChart';
import { CategoryDonut } from '@/features/dashboard/components/client/CategoryDonut';
import { loadDashboard } from '@/features/dashboard/queries';
import { listAccountsForSelector } from '@/features/accounts/queries';
import { listCategories } from '@/features/categories/queries';
import { resolvePeriod, type PeriodPreset } from '@/core/lib/periods';
import { DEFAULT_PERIOD, PeriodPresetSchema } from '@/features/dashboard/dto';
import { APP_NAME, DEFAULT_CURRENCY } from '@/core/config/constants';
import { endOfDayIso, startOfDayIso } from '@/core/lib/dates';

export const dynamic = 'force-dynamic';

function parsePreset(raw: string | string[] | undefined): PeriodPreset {
  if (Array.isArray(raw)) raw = raw[0];
  const parsed = PeriodPresetSchema.safeParse(raw);
  return parsed.success ? parsed.data : DEFAULT_PERIOD;
}

function parseCustom(from: string | undefined, to: string | undefined): { start: string; end: string } | undefined {
  if (!from || !to) return undefined;
  try {
    return {
      start: startOfDayIso(new Date(from + 'T00:00:00Z').toISOString()),
      end: endOfDayIso(new Date(to + 'T00:00:00Z').toISOString()),
    };
  } catch {
    return undefined;
  }
}

type SearchParams = Promise<{ range?: string; from?: string; to?: string }>;

export default async function DashboardPage({ searchParams }: { searchParams: SearchParams }) {
  await ensureDefaults();
  const sp = await searchParams;

  const preset = parsePreset(sp.range);
  const custom = parseCustom(sp.from, sp.to);
  const range = resolvePeriod(preset, custom);

  const [data, accountsLite, allCategories] = await Promise.all([
    loadDashboard(range),
    listAccountsForSelector(),
    listCategories(true),
  ]);

  const accountNames = new Map(accountsLite.map((a) => [a.id, a.name] as const));
  const categoryNames = new Map(allCategories.map((c) => [c.id, c.name] as const));
  const currency = accountsLite[0]?.currency ?? DEFAULT_CURRENCY;

  return (
    <main className="container mx-auto max-w-3xl px-6 py-10">
      <nav className="mb-6 flex items-center gap-4 text-sm">
        <Link href="/" className="text-muted-foreground hover:text-foreground">
          Home
        </Link>
        <span className="text-muted-foreground">/</span>
        <span className="font-medium">Dashboard</span>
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

      <header className="mb-6 space-y-1">
        <p className="text-xs uppercase tracking-widest text-muted-foreground">{APP_NAME}</p>
        <h1 className="font-display text-foreground">Dashboard</h1>
        <p className="text-sm text-muted-foreground">Burn, runway, where the money is going.</p>
      </header>

      <section className="mb-6">
        <PeriodSelector active={preset} customFrom={sp.from} customTo={sp.to} />
      </section>

      <section className="mb-6">
        <MetricsCards metrics={data.metrics} currency={currency} />
      </section>

      <section className="mb-6 grid grid-cols-1 gap-4 md:grid-cols-2">
        <Card>
          <CardHeader>
            <CardTitle>Cashflow ({data.cashflow.unit})</CardTitle>
          </CardHeader>
          <CardContent>
            <CashflowChart points={data.cashflow.points} currency={currency} />
          </CardContent>
        </Card>
        <Card>
          <CardHeader>
            <CardTitle>Categories</CardTitle>
          </CardHeader>
          <CardContent>
            <CategoryDonut items={data.categoryBreakdown} currency={currency} />
          </CardContent>
        </Card>
      </section>

      <section className="grid grid-cols-1 gap-4 md:grid-cols-2">
        <CategoryBreakdownList items={data.categoryBreakdown} currency={currency} />
        <TopTransactionsList
          items={data.topTransactions}
          categoryNames={categoryNames}
          accountNames={accountNames}
        />
      </section>
    </main>
  );
}
