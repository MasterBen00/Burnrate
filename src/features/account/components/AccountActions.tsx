'use client';

import { useTransition } from 'react';
import { Download, LogOut, Trash2 } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { deleteMyAccount, downloadMyData, signOutEverywhere } from '../actions';

export function AccountActions() {
  const [isPending, startTransition] = useTransition();

  function handleDownload() {
    startTransition(async () => {
      const data = await downloadMyData();
      const blob = new Blob([JSON.stringify(data, null, 2)], { type: 'application/json' });
      const url = URL.createObjectURL(blob);
      const anchor = document.createElement('a');
      anchor.href = url;
      anchor.download = `burnrate-data-${new Date().toISOString().slice(0, 10)}.json`;
      anchor.click();
      URL.revokeObjectURL(url);
    });
  }

  function handleDelete() {
    const confirmed = window.confirm('Delete your Burnrate account and all finance data? This cannot be undone.');
    if (!confirmed) return;
    startTransition(async () => {
      await deleteMyAccount();
    });
  }

  return (
    <div className="flex flex-wrap gap-3">
      <Button type="button" variant="outline" disabled={isPending} onClick={handleDownload}>
        <Download className="h-4 w-4" aria-hidden />
        Download my data
      </Button>
      <form action={signOutEverywhere}>
        <Button type="submit" variant="outline" disabled={isPending}>
          <LogOut className="h-4 w-4" aria-hidden />
          Sign out everywhere
        </Button>
      </form>
      <Button type="button" variant="danger" disabled={isPending} onClick={handleDelete}>
        <Trash2 className="h-4 w-4" aria-hidden />
        Delete account
      </Button>
    </div>
  );
}
