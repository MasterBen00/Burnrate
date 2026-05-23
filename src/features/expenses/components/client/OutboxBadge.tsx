'use client';

import { useLiveQuery } from 'dexie-react-hooks';
import { db } from '@/core/dexie/db';

export function OutboxBadge() {
  const parkedCount = useLiveQuery(
    () => db.outbox.where('status').equals('parked').count(),
    [],
    0
  );

  if (!parkedCount) return null;

  return (
    <div
      role="alert"
      className="fixed bottom-4 left-1/2 -translate-x-1/2 z-50 flex items-center gap-2 rounded-md border border-danger bg-background px-4 py-2 text-sm shadow-lg"
    >
      <span className="text-danger font-medium">
        {parkedCount} transaction{parkedCount !== 1 ? 's' : ''} failed to sync.
      </span>
      <span className="text-muted-foreground">Re-open the app online to retry.</span>
    </div>
  );
}
