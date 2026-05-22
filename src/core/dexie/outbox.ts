import 'client-only';
import { v7 as uuidv7 } from 'uuid';
import { db, type OutboxRow } from './db';

type EnqueueInput = Pick<OutboxRow, 'op' | 'entity' | 'payload'>;

export async function enqueueOutbox(input: EnqueueInput): Promise<string> {
  const now = new Date().toISOString();
  const row: OutboxRow = {
    id: uuidv7(),
    op: input.op,
    entity: input.entity,
    payload: input.payload,
    attempts: 0,
    nextAttemptAt: now,
    createdAt: now,
    lastError: null,
    status: 'pending',
  };
  await db.outbox.add(row);
  return row.id;
}

export async function peekNext(): Promise<OutboxRow | undefined> {
  const nowMs = Date.now();
  return db.outbox
    .where('status')
    .equals('pending')
    .and((r) => Date.parse(r.nextAttemptAt) <= nowMs)
    .first();
}

export async function markInFlight(id: string): Promise<void> {
  await db.outbox.update(id, { status: 'in-flight' });
}

export async function markComplete(id: string): Promise<void> {
  await db.outbox.delete(id);
}

export async function markFailed(id: string, error: string, nextAttemptAt: string, attempts: number): Promise<void> {
  await db.outbox.update(id, {
    status: 'pending',
    lastError: error,
    nextAttemptAt,
    attempts,
  });
}

export async function park(id: string, error: string, attempts: number): Promise<void> {
  await db.outbox.update(id, { status: 'parked', lastError: error, attempts });
}
