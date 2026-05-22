import 'client-only';
import { limits } from '@/core/config/limits';

/**
 * Sync engine — outbox flusher.
 *
 * Status: STUB. MVP does not flush; writes require online.
 * Phase 2 implements per docs/architecture/SYNC_ENGINE.md.
 *
 * Contract when implemented:
 *   - Serial drain of dexie.outbox where status='pending' and nextAttemptAt <= now.
 *   - Exponential backoff on failure, max attempts from limits.sync.maxAttempts.
 *   - 5xx / network → retry with backoff.
 *   - 4xx → park immediately.
 *   - After max attempts → park, surface to user.
 */
export async function flushOutbox(): Promise<void> {
  // TODO: implement in Phase 2. See docs/architecture/SYNC_ENGINE.md.
  void limits; // satisfy lint while stub
  return;
}

/**
 * Trigger points to wire in Phase 2 (see SYNC_ENGINE.md):
 *   - on app startup after Dexie is initialized
 *   - window.addEventListener('online', flushOutbox)
 *   - after every successful local mutation
 *   - periodic interval (60s) while tab is foregrounded
 */
export function registerSyncTriggers(): void {
  // TODO: implement in Phase 2.
}
