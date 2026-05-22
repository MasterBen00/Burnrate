'use client';

import { useTransition } from 'react';
import { Button } from '@/components/ui/button';
import { deleteTransaction } from '@/features/expenses/actions';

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
          await deleteTransaction(id);
        });
      }}
    >
      {isPending ? '…' : '×'}
    </Button>
  );
}
