import { createClient, type Client } from '@libsql/client';
import { eq } from 'drizzle-orm';
import { drizzle } from 'drizzle-orm/libsql';
import { migrate } from 'drizzle-orm/libsql/migrator';
import { afterAll, beforeAll, expect, it, vi } from 'vitest';
import * as schema from '@/core/db/schema';
import { transactionsFiltered } from './queries';
import { buildTransactionRow } from './service';
import { commitStatementImport, previewStatementImport, undoStatementImport } from './statement-store';

const fixtures = vi.hoisted(() => ({ db: {} as Record<string, unknown> }));
vi.mock('@/core/db/client', () => ({
  get db() { return fixtures.db; },
}));

let client: Client;
let database: ReturnType<typeof drizzle<typeof schema>>;

const now = new Date('2026-12-05T12:00:00Z');

beforeAll(async () => {
  client = createClient({ url: 'file::memory:?cache=shared' });
  database = drizzle(client, { schema });
  fixtures.db = database as unknown as typeof fixtures.db;
  await migrate(database, { migrationsFolder: 'drizzle' });
  await database.insert(schema.users).values(['owner', 'visitor'].map((id) => ({
    id, email: id + '@example.com', createdAt: now, updatedAt: now,
  })));
  await database.insert(schema.accounts).values([
    { id: 'bank', userId: 'owner', name: 'Bank', type: 'bank', createdAt: now.toISOString(), updatedAt: now.toISOString() },
    { id: 'visitor-bank', userId: 'visitor', name: 'Other bank', type: 'bank', createdAt: now.toISOString(), updatedAt: now.toISOString() },
  ]);
});

afterAll(() => client?.close());

const mapping = {
  accountId: 'bank', date: 0, amount: 1, note: 2, negativeIsExpense: true, dateFormat: 'ymd',
};

it('commits once, rejects stale previews and undoes only the batch owner’s imports', async () => {
  const csv = 'Date,Amount,Note\n2020-02-17,-42.50,Store\n2020-02-18,19.20,Deposit';
  const request = { csv, mapping };
  const first = await previewStatementImport('owner', request);
  const stale = await previewStatementImport('owner', request);
  await expect(previewStatementImport('visitor', request)).rejects.toThrow('active account');

  const unrelated = buildTransactionRow({
    kind: 'expense', amount: 500, currency: 'BDT', accountId: 'bank',
    occurredAt: '2020-02-17T00:00:00.000Z', timezone: 'UTC', note: 'Other purchase',
  }, 'owner');
  await database.insert(schema.transactions).values(unrelated);
  const args = { ...request, batchId: first.batchId, signature: first.signature };
  const result = await commitStatementImport('owner', args);
  expect(result.count).toBe(2);
  expect(await commitStatementImport('owner', args)).toEqual(result);
  await expect(commitStatementImport('owner', { ...request, ...stale })).rejects.toThrow('duplicate matches changed');
  await expect(undoStatementImport('visitor', first.batchId)).rejects.toThrow('not found');

  const deleted = await undoStatementImport('owner', first.batchId);
  expect(deleted.sort()).toEqual(result.transactions.map((row) => row.id).sort());
  expect(await undoStatementImport('owner', first.batchId)).toEqual([]);
  expect(await database.select({ id: schema.transactions.id }).from(schema.transactions)
    .where(eq(schema.transactions.userId, 'owner'))).toEqual([{ id: unrelated.id }]);
});

it('rolls back a batch if a later insert fails', async () => {
  const csv = 'Date,Amount,Note\n' +
    Array.from({ length: 41 }, (_, index) => `2020-01-01,-${index + 1},Item ${index}`).join('\n');
  const request = { csv, mapping };
  const preview = await previewStatementImport('owner', request);
  await client.execute(`CREATE TRIGGER fail_final_item BEFORE INSERT ON transactions
    WHEN NEW.note = 'Item 40' BEGIN SELECT RAISE(ABORT, 'test failure'); END`);
  try {
    await expect(commitStatementImport('owner', { ...request, ...preview })).rejects.toThrow();
    expect(await database.select().from(schema.statementImportBatches)
      .where(eq(schema.statementImportBatches.id, preview.batchId))).toEqual([]);
    expect(await database.select().from(schema.transactions)
      .where(eq(schema.transactions.importBatchId, preview.batchId))).toEqual([]);
  } finally {
    await client.execute('DROP TRIGGER fail_final_item');
  }
});

it('paginates matching older notes, including incoming transfers, within the current owner', async () => {
  await database.insert(schema.accounts).values({
    id: 'cash', userId: 'owner', name: 'Cash', type: 'cash', createdAt: now.toISOString(), updatedAt: now.toISOString(),
  });
  const row = (occurredAt: string, note: string, userId = 'owner') => buildTransactionRow({
    kind: 'transfer', amount: 500, currency: 'BDT', accountId: userId === 'owner' ? 'cash' : 'visitor-bank',
    toAccountId: 'bank', occurredAt, timezone: 'UTC', note,
  }, userId);
  const newer = row('2022-03-01T15:00:00.000Z', 'Bonus 15%');
  const older = row('2021-06-08T14:00:00.000Z', 'bonus 15%');
  await database.insert(schema.transactions).values([
    newer, older,
    row('2022-01-08T14:00:00.000Z', 'bonus 15x'),
    row('2022-03-01T16:00:00.000Z', 'bonus 15%', 'visitor'),
  ]);
  const filters = { includeIncoming: true, accountId: 'bank', q: 'bonus 15%', limit: 1 };
  const first = await transactionsFiltered('owner', { ...filters, page: 1 });
  const second = await transactionsFiltered('owner', { ...filters, page: 2 });
  expect(first.total).toBe(2);
  expect(first.rows.map((entry) => entry.id)).toEqual([newer.id]);
  expect(second.rows.map((entry) => entry.id)).toEqual([older.id]);
});
