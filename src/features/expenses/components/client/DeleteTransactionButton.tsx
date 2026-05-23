'use client';

import { useTransition } from 'react';
import { Button } from '@/components/ui/button';
import { enqueueDelete } from '@/features/expenses/offline';
import { invalidateSync } from '@/core/dexie/sync';

export function DeleteTransactionButton({ id }: { id: string }) {
  const [isPending, startTransition] = useTransition();

  return (
    <Button
      type="button"
      variant="ghost"
      size="sm"
      aria-label="Delete transaction"
      disabled={isPending}
      onClick={() => {
        if (!confirm('Delete this transaction?')) return;
        startTransition(async () => {
          await enqueueDelete(id);
          invalidateSync();
        });
      }}
    >
      {isPending ? '…' : '×'}
    </Button>
  );
}
