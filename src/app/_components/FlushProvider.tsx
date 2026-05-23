'use client';

import { useEffect, useCallback } from 'react';
import { flush } from '@/core/dexie/flusher';
import { invalidateSync } from '@/core/dexie/sync';
import type { OutboxRow } from '@/core/dexie/db';
import type { Transaction } from '@/core/domain/transaction';
import type { UpdateTransactionFullInput } from '@/features/expenses/dto';

type Props = {
  applyOutboxCreate: (transaction: Transaction) => Promise<void>;
  updateTransaction: (input: UpdateTransactionFullInput) => Promise<Transaction>;
  deleteTransaction: (id: string) => Promise<void>;
};

export function FlushProvider({ applyOutboxCreate, updateTransaction, deleteTransaction }: Props) {
  const applyMutation = useCallback(
    async (row: OutboxRow): Promise<void> => {
      if (row.entity === 'transaction') {
        if (row.op === 'create') {
          await applyOutboxCreate(row.payload as Transaction);
        } else if (row.op === 'update') {
          await updateTransaction(row.payload as UpdateTransactionFullInput);
        } else if (row.op === 'delete') {
          await deleteTransaction((row.payload as { id: string }).id);
        }
      }
    },
    [applyOutboxCreate, deleteTransaction, updateTransaction],
  );

  const runFlush = useCallback(async () => {
    await flush(applyMutation);
    invalidateSync();
  }, [applyMutation]);

  useEffect(() => {
    runFlush().catch(console.error);

    window.addEventListener('online', runFlush);
    const interval = setInterval(runFlush, 60_000);

    return () => {
      window.removeEventListener('online', runFlush);
      clearInterval(interval);
    };
  }, [runFlush]);

  return null;
}
