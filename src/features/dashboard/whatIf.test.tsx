// @vitest-environment node
import { createClient, type Client } from '@libsql/client';
import { drizzle } from 'drizzle-orm/libsql';
import { migrate } from 'drizzle-orm/libsql/migrator';
import { renderToStaticMarkup } from 'react-dom/server';
import { afterAll, beforeAll, describe, expect, it, vi } from 'vitest';
import * as schema from '@/core/db/schema';
import { simulateWhatIf } from '@/core/analytics/metrics/whatIf';
import { resolvePeriod, type PeriodPreset } from '@/core/lib/periods';
import { MetricsCards } from './components/server/MetricsCards';
import { loadDashboard, loadProjection, loadWhatIfBasis } from './queries';

const fixtures = vi.hoisted(() => ({ db: {} as Record<string, unknown> }));
vi.mock('@/core/db/client', () => ({
  get db() { return fixtures.db; },
}));

const TODAY = '2026-05-20T09:00:00.000Z';
const at = { createdAt: TODAY, updatedAt: TODAY };
let client: Client;

beforeAll(async () => {
  client = createClient({ url: 'file::memory:?cache=shared' });
  const database = drizzle(client, { schema });
  fixtures.db = database as unknown as typeof fixtures.db;
  await migrate(database, { migrationsFolder: 'drizzle' });
  const now = new Date(TODAY);
  await database.insert(schema.users).values(
    ['owner', 'visitor'].map((id) => ({ id, email: `${id}@example.com`, createdAt: now, updatedAt: now })),
  );
  await database.insert(schema.accounts).values([
    { id: 'bank', userId: 'owner', name: 'Bank', type: 'bank', openingBalance: 1_234_567, ...at },
    { id: 'fund', userId: 'owner', name: 'Fund', type: 'savings', openingBalance: 900_000, includeInBurn: false, ...at },
    { id: 'other', userId: 'visitor', name: 'Other', type: 'bank', openingBalance: 5, ...at },
  ]);
  await database.insert(schema.categories).values([
    { id: 'food', userId: 'owner', name: 'Food', nature: 'mandatory', ...at },
    { id: 'rent', userId: 'owner', name: 'Rent', nature: 'mandatory', ...at },
  ]);
  await database.insert(schema.recurringRules).values([
    { id: 'r1', userId: 'owner', currency: 'BDT', label: 'Rent', amount: 250_001, accountId: 'bank', categoryId: 'rent', kind: 'expense', cadence: 'monthly', dayOfMonth: 3, startDate: TODAY, ...at },
    { id: 'r2', userId: 'owner', currency: 'BDT', label: 'Gig', amount: 9_999, accountId: 'bank', kind: 'income', cadence: 'weekly', dayOfWeek: 2, startDate: TODAY, ...at },
  ]);
  const row = (id: string, day: string, amount: number, extra: object = {}) => ({
    id, userId: 'owner', currency: 'BDT', kind: 'expense' as const, amount, accountId: 'bank', categoryId: 'food',
    occurredAt: `${day}T08:00:00.000Z`, ...at, ...extra,
  });
  await database.insert(schema.transactions).values([
    row('1', '2026-05-20', 12_345),
    row('2', '2026-05-18', 77_777),
    row('3', '2026-05-03', 250_001, { kind: 'recurring_instance', categoryId: 'rent', sourceRuleId: 'r1' }),
    row('4', '2026-04-25', 33_333, { categoryId: null }),
    row('5', '2026-05-10', 120_000, { kind: 'income', categoryId: null }),
    row('6', '2026-05-11', 50_000, { kind: 'transfer', toAccountId: 'fund', categoryId: null }),
    row('7', '2026-05-12', 4_321, { accountId: 'fund' }),
    row('8', '2026-05-12', 999_999, { userId: 'visitor', accountId: 'other', categoryId: null }),
  ]);
});

afterAll(() => client?.close());

describe('what-if with no changes', () => {
  it.each<PeriodPreset>(['today', 'this-week', 'this-month', 'last-30'])('equals the dashboard for %s', async (preset) => {
    const range = resolvePeriod(preset, undefined, TODAY);
    const { metrics } = await loadDashboard('owner', range);
    const projection = await loadProjection('owner', TODAY, 730);
    const { current, scenario } = simulateWhatIf(await loadWhatIfBasis('owner', range, TODAY), { cuts: [] });

    expect(scenario).toEqual(current);
    expect(current.monthlyBurnMinor).toBe(metrics.monthlyBurn);
    expect(current.liquidMinor / current.monthlyBurnMinor).toBe(metrics.runwayMonths);
    expect(current.zeroCrossDate).toBe(projection.zeroCrossDate);
    const html = renderToStaticMarkup(<MetricsCards metrics={metrics} currency="BDT" cashflow={[]} />);
    expect(html).toContain(`>${current.runwayDays}</p><p class="mt-5 text-2xl font-medium text-muted-foreground">days runway`);
  });

  it('only reads the given user’s rows', async () => {
    const basis = await loadWhatIfBasis('visitor', resolvePeriod('this-month', undefined, TODAY), TODAY);
    expect(basis).toMatchObject({ rangeSpendMinor: 999_999, rules: [], liquidMinor: 5 - 999_999 });
    expect(basis.categories.map((c) => c.name)).toEqual(['Uncategorized']);
  });
});
