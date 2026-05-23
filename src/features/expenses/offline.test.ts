import { describe, it, expect, vi, beforeEach } from 'vitest';

vi.mock('@/core/dexie/db', () => ({
  db: {
    transactions: { put: vi.fn(), update: vi.fn(), delete: vi.fn() },
    outbox: { add: vi.fn() },
  },
}));

vi.mock('uuid', () => ({ v7: () => 'test-uuid-001' }));

import { db } from '@/core/dexie/db';
import type { OutboxRow } from '@/core/dexie/db';
import { enqueueCreate, enqueueUpdate, enqueueDelete } from './offline';
import type { CreateTransactionInput, UpdateTransactionFullInput } from './dto';

const baseInput: CreateTransactionInput = {
  kind: 'expense',
  amount: 1500,
  currency: 'BDT',
  accountId: 'acct-1',
  toAccountId: null,
  categoryId: 'cat-1',
  note: null,
  occurredAt: '2026-05-22T12:00:00.000Z',
  timezone: 'Asia/Dhaka',
};

beforeEach(() => {
  vi.clearAllMocks();
});

describe('enqueueCreate', () => {
  it('puts the transaction into Dexie with syncStatus pending', async () => {
    const tx = await enqueueCreate(baseInput, 'user-1');
    expect(db.transactions.put).toHaveBeenCalledWith(
      expect.objectContaining({ syncStatus: 'pending', id: 'test-uuid-001' })
    );
    expect(tx.syncStatus).toBe('pending');
    expect(tx.id).toBe('test-uuid-001');
  });

  it('adds a create outbox row', async () => {
    await enqueueCreate(baseInput, 'user-1');
    expect(db.outbox.add).toHaveBeenCalledWith(
      expect.objectContaining({ op: 'create', entity: 'transaction', status: 'pending', attempts: 0 })
    );
  });

  it('stores the full transaction as outbox payload', async () => {
    await enqueueCreate(baseInput, 'user-1');
    const call = vi.mocked(db.outbox.add).mock.calls[0]?.[0];
    expect((call as OutboxRow).payload).toMatchObject({ id: 'test-uuid-001', kind: 'expense' });
  });
});

describe('enqueueUpdate', () => {
  const updateInput: UpdateTransactionFullInput = {
    id: 'tx-1',
    kind: 'expense',
    amount: 2000,
    currency: 'BDT',
    accountId: 'acct-1',
    toAccountId: null,
    categoryId: 'cat-2',
    note: 'updated',
    occurredAt: '2026-05-22T12:00:00.000Z',
    timezone: 'Asia/Dhaka',
  };

  it('updates the local Dexie transaction', async () => {
    await enqueueUpdate(updateInput);
    expect(db.transactions.update).toHaveBeenCalledWith(
      'tx-1',
      expect.objectContaining({ amount: 2000, syncStatus: 'pending' })
    );
  });

  it('adds an update outbox row', async () => {
    await enqueueUpdate(updateInput);
    expect(db.outbox.add).toHaveBeenCalledWith(
      expect.objectContaining({ op: 'update', entity: 'transaction', status: 'pending' })
    );
  });
});

describe('enqueueDelete', () => {
  it('deletes the transaction from Dexie', async () => {
    await enqueueDelete('tx-99');
    expect(db.transactions.delete).toHaveBeenCalledWith('tx-99');
  });

  it('adds a delete outbox row', async () => {
    await enqueueDelete('tx-99');
    expect(db.outbox.add).toHaveBeenCalledWith(
      expect.objectContaining({ op: 'delete', entity: 'transaction', status: 'pending' })
    );
  });

  it('stores the id as outbox payload', async () => {
    await enqueueDelete('tx-99');
    const call = vi.mocked(db.outbox.add).mock.calls[0]?.[0];
    expect((call as OutboxRow).payload).toEqual({ id: 'tx-99' });
  });
});
