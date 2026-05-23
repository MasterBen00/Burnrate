import 'client-only';
import { db } from './db';
import type { OutboxRow } from './db';

export const MAX_ATTEMPTS = 5;
const BASE_BACKOFF_MS = 1_000;
const MAX_BACKOFF_MS = 30_000;

// Pure function — testable without Dexie
export function calculateNextAttemptAt(attempts: number): string {
  const delay = Math.min(BASE_BACKOFF_MS * 2 ** attempts, MAX_BACKOFF_MS);
  return new Date(Date.now() + delay).toISOString();
}

export async function flush(
  applyMutation: (row: OutboxRow) => Promise<void>
): Promise<void> {
  if (!navigator.onLine) return;

  while (true) {
    const now = new Date().toISOString();
    const next = await db.outbox
      .where('status')
      .equals('pending')
      .filter((r) => r.nextAttemptAt <= now)
      .first();

    if (!next) break;

    await db.outbox.update(next.id, { status: 'in-flight' });

    try {
      await applyMutation(next);
      await db.outbox.delete(next.id);
    } catch (err) {
      const attempts = next.attempts + 1;
      if (attempts >= MAX_ATTEMPTS) {
        await db.outbox.update(next.id, {
          status: 'parked',
          lastError: String(err),
          attempts,
        });
        continue;
      }
      await db.outbox.update(next.id, {
        status: 'pending',
        attempts,
        nextAttemptAt: calculateNextAttemptAt(attempts),
        lastError: String(err),
      });
    }
  }
}
