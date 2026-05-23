import 'client-only';
import Dexie, { type Table } from 'dexie';
import type { Transaction, Account, Category } from '@/core/domain/transaction';
import type { RecurringRule } from '@/core/domain/recurringRule';

export type OutboxRow = {
  id: string;
  op: 'create' | 'update' | 'delete';
  entity: 'transaction' | 'account' | 'category';
  payload: unknown;
  attempts: number;
  nextAttemptAt: string;
  createdAt: string;
  lastError: string | null;
  status: 'pending' | 'in-flight' | 'parked';
};

export type MetaRow = { key: string; value: unknown };

class BurnrateDb extends Dexie {
  transactions!: Table<Transaction, string>;
  accounts!: Table<Account, string>;
  categories!: Table<Category, string>;
  tags!: Table<{ id: string; name: string; color: string | null; createdAt: string }, string>;
  transaction_tags!: Table<{ transactionId: string; tagId: string }, [string, string]>;
  outbox!: Table<OutboxRow, string>;
  meta!: Table<MetaRow, string>;
  recurringRules!: Table<RecurringRule, string>;

  constructor() {
    super('burnrate');
    this.version(1).stores({
      accounts: 'id, type, archivedAt',
      categories: 'id, parentId, nature, archivedAt',
      transactions:
        'id, occurredAt, accountId, categoryId, kind, syncStatus, [accountId+occurredAt], [categoryId+occurredAt]',
      tags: 'id, name',
      transaction_tags: '[transactionId+tagId], tagId',
      outbox: 'id, status, nextAttemptAt, createdAt',
      meta: 'key',
    });
    this.version(2).stores({
      recurringRules: 'id, accountId, categoryId, pausedAt, kind, cadence',
    });
  }
}

export const db = new BurnrateDb();
