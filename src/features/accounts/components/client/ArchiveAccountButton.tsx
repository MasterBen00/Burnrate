'use client';

import { useTransition } from 'react';
import { Button } from '@/components/ui/button';
import { archiveAccount, restoreAccount } from '@/features/accounts/actions';

export function ArchiveAccountButton({ id, archived }: { id: string; archived: boolean }) {
  const [isPending, startTransition] = useTransition();

  return (
    <Button
      type="button"
      variant="ghost"
      size="sm"
      disabled={isPending}
      onClick={() => {
        if (!archived && !confirm('Archive this account? Existing transactions are preserved.')) return;
        startTransition(async () => {
          if (archived) await restoreAccount(id);
          else await archiveAccount(id);
        });
      }}
    >
      {isPending ? '…' : archived ? 'Restore' : 'Archive'}
    </Button>
  );
}
