import Link from 'next/link';
import type { Route } from 'next';
import { ensureDefaults } from '@/core/db/seed';
import { NavBar } from '@/app/_components/NavBar';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { PeriodSelector } from '@/features/dashboard/components/client/PeriodSelector';
import { MetricsCards } from '@/features/dashboard/components/server/MetricsCards';
import { CategoryBreakdownList } from '@/features/dashboard/components/server/CategoryBreakdownList';
import { TopTransactionsList } from '@/features/dashboard/components/server/TopTransactionsList';
import {
  CashflowChartIsland,
  CategoryDonutIsland,
  ProjectionChartIsland,
} from '@/features/dashboard/components/client/DashboardCharts';
import { loadDashboard, loadProjection } from '@/features/dashboard/queries';
import { nowIso } from '@/core/lib/dates';
import { listAccountsForSelector } from '@/features/accounts/queries';
import { listCategories } from '@/features/categories/queries';
import { resolvePeriod, type PeriodPreset } from '@/core/lib/periods';
import { DEFAULT_PERIOD, PeriodPresetSchema } from '@/features/dashboard/dto';
import { APP_NAME, DEFAULT_CURRENCY } from '@/core/config/constants';
import { endOfDayIso, startOfDayIso } from '@/core/lib/dates';
import { requireUser } from '@/core/auth/session';
import { BudgetEnvelopes } from '@/features/budgets/components/server/BudgetEnvelopes';
import { GoalsTile } from '@/features/goals/components/server/GoalsTile';
import { AnomaliesTile } from '@/features/anomalies/components/server/AnomaliesTile';
import { UpcomingBillsTile } from '@/features/bills/components/server/UpcomingBillsTile';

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
  const user = await requireUser();
  await ensureDefaults(user.id);
  const sp = await searchParams;

  const preset = parsePreset(sp.range);
  const custom = parseCustom(sp.from, sp.to);
  // When the user clicks "Custom" the URL becomes ?range=custom before they pick
  // dates. Keep the UI on Custom (so date inputs render) but compute data with the
  // default range until both dates exist.
  const effectivePreset = preset === 'custom' && !custom ? DEFAULT_PERIOD : preset;
  const range = resolvePeriod(effectivePreset, custom);

  const todayIso = nowIso();
  const [data, accountsLite, allCategories, projection] = await Promise.all([
    loadDashboard(user.id, range),
    listAccountsForSelector(user.id),
    listCategories(user.id, true),
    loadProjection(user.id, todayIso, 90),
  ]);

  const accountNames = new Map(accountsLite.map((a) => [a.id, a.name] as const));
  const categoryNames = new Map(allCategories.map((c) => [c.id, c.name] as const));
  const categoryColors = new Map(allCategories.map((c) => [c.id, c.color] as const));
  const currency = accountsLite[0]?.currency ?? DEFAULT_CURRENCY;

  const whatIfParams = new URLSearchParams({ range: effectivePreset });
  if (effectivePreset === 'custom' && sp.from && sp.to) {
    whatIfParams.set('from', sp.from);
    whatIfParams.set('to', sp.to);
  }

  return (
    <main className="container mx-auto max-w-6xl px-6 py-6 lg:py-8">
      <NavBar />

      <header className="mb-8 flex flex-col gap-4 border-b border-border pb-6 md:flex-row md:items-end md:justify-between">
        <div className="space-y-1">
          <p className="text-[10px] font-semibold uppercase tracking-[0.18em] text-muted-foreground">{APP_NAME}</p>
          <h1 className="text-3xl font-semibold text-foreground">Dashboard</h1>
          <p className="text-sm text-muted-foreground">Burn, runway, where the money is going.</p>
        </div>
        <PeriodSelector active={preset} customFrom={sp.from} customTo={sp.to} />
      </header>

      <section className="mb-8">
        <MetricsCards metrics={data.metrics} currency={currency} cashflow={data.cashflow.points} />
        <div className="mt-3 flex justify-end">
          <Button asChild variant="outline" size="sm" className="h-11 w-full sm:h-9 sm:w-auto">
            <Link href={`/dashboard/what-if?${whatIfParams.toString()}` as Route}>
              What if I spent less?
            </Link>
          </Button>
        </div>
      </section>

      <section className="mb-6">
        <BudgetEnvelopes userId={user.id} />
      </section>

      <section className="mb-6">
        <AnomaliesTile userId={user.id} range={range} />
      </section>

      <section className="mb-6">
        <UpcomingBillsTile userId={user.id} />
      </section>

      <section className="mb-6">
        <GoalsTile userId={user.id} />
      </section>

      <section className="mb-6">
        <Card>
          <CardHeader className="flex flex-col gap-1 sm:flex-row sm:items-end sm:justify-between">
            <div>
              <CardTitle>Balance projection · next 90 days</CardTitle>
              <p className="mt-1 text-xs text-muted-foreground">
                Observed daily flow + scheduled recurring rules.
                {projection.zeroCrossDate
                  ? ` Hits zero on ${projection.zeroCrossDate}.`
                  : ' Holds above zero across the window.'}
              </p>
            </div>
            <p className="text-[10px] font-semibold uppercase tracking-[0.16em] text-muted-foreground">
              Forecast
            </p>
          </CardHeader>
          <CardContent>
            <ProjectionChartIsland
              points={projection.points}
              zeroCrossDate={projection.zeroCrossDate}
              currency={currency}
            />
          </CardContent>
        </Card>
      </section>

      <section className="mb-6 grid grid-cols-1 gap-4 lg:grid-cols-[minmax(0,1.15fr)_minmax(360px,0.85fr)]">
        <Card>
          <CardHeader>
            <CardTitle>Cashflow ({data.cashflow.unit})</CardTitle>
          </CardHeader>
          <CardContent>
            <CashflowChartIsland points={data.cashflow.points} currency={currency} />
          </CardContent>
        </Card>
        <Card>
          <CardHeader>
            <CardTitle>Categories</CardTitle>
          </CardHeader>
          <CardContent>
            <CategoryDonutIsland items={data.categoryBreakdown} currency={currency} />
          </CardContent>
        </Card>
      </section>

      <section className="grid grid-cols-1 gap-4 lg:grid-cols-2">
        <CategoryBreakdownList items={data.categoryBreakdown} currency={currency} />
        <TopTransactionsList
          items={data.topTransactions}
          categoryNames={categoryNames}
          categoryColors={categoryColors}
          accountNames={accountNames}
        />
      </section>
    </main>
  );
}
