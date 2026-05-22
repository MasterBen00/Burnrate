'use client';

import { useTransition } from 'react';
import { Button } from '@/components/ui/button';
import { archiveCategory, restoreCategory } from '@/features/categories/actions';

export function ArchiveCategoryButton({ id, archived }: { id: string; archived: boolean }) {
  const [isPending, startTransition] = useTransition();

  return (
    <Button
      type="button"
      variant="ghost"
      size="sm"
      disabled={isPending}
      onClick={() => {
        if (!archived && !confirm('Archive this category? Existing transactions are preserved.')) return;
        startTransition(async () => {
          if (archived) await restoreCategory(id);
          else await archiveCategory(id);
        });
      }}
    >
      {isPending ? '…' : archived ? 'Restore' : 'Archive'}
    </Button>
  );
}
