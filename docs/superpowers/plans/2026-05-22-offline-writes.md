# Offline Writes (Outbox + Flusher) Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Allow the user to create, edit, and delete transactions while offline — mutations are queued in a Dexie outbox and drained to the server when connectivity is restored.

**Architecture:** All mutation calls (create/update/delete transaction) are rerouted through optimistic enqueue functions that write to Dexie immediately and add an outbox row. A `FlushProvider` client component drains the outbox via server actions on mount, on `window.online`, and every 60 seconds. Failed items retry with exponential backoff up to MAX_ATTEMPTS, then park (visible in an `OutboxBadge`). The flusher and outbox modules live in `core/dexie/` and accept server action functions as parameters so they never import from `features/` (boundary rule). Scope: **transaction mutations only** — accounts and categories remain online-only in Phase 2.

**Tech Stack:** Dexie 4, `dexie-react-hooks` (`useLiveQuery`), Next.js server actions (`'use server'`), Vitest, `vi.mock`, `uuid` (v7), TypeScript strict.

---

## File map

| File | Status | Responsibility |
|---|---|---|
| `src/core/dexie/flusher.ts` | **Create** | Retry loop, backoff math, parks after MAX_ATTEMPTS. Accepts `applyMutation` fn. |
| `src/core/dexie/flusher.test.ts` | **Create** | Unit tests for backoff + flush state machine |
| `src/features/expenses/offline.ts` | **Create** | `enqueueCreate`, `enqueueUpdate`, `enqueueDelete` — optimistic Dexie writes + outbox |
| `src/features/expenses/offline.test.ts` | **Create** | Unit tests for enqueue functions |
| `src/features/expenses/actions.ts` | **Modify** | Add `applyOutboxCreate` (idempotent INSERT OR IGNORE) |
| `src/features/expenses/components/client/QuickAddForm.tsx` | **Modify** | Use `enqueueCreate` / `enqueueUpdate` instead of direct server actions |
| `src/features/expenses/components/client/DeleteTransactionButton.tsx` | **Modify** | Use `enqueueDelete` instead of direct server action |
| `src/features/expenses/components/client/OutboxBadge.tsx` | **Create** | `useLiveQuery` on parked outbox items; renders warning banner |
| `src/app/_components/FlushProvider.tsx` | **Create** | Client component: mounts flush, online listener, 60s interval |
| `src/app/layout.tsx` | **Modify** | Add `<FlushProvider />` and `<OutboxBadge />` inside `<body>` |

---

### Task 1: Flusher core module

**Files:**
- Create: `src/core/dexie/flusher.ts`
- Create: `src/core/dexie/flusher.test.ts`

- [ ] **Step 1: Write the failing tests**

Create `src/core/dexie/flusher.test.ts`:

```ts
import { describe, it, expect, vi, beforeEach } from 'vitest';
import { calculateNextAttemptAt, MAX_ATTEMPTS } from './flusher';

// Mock the Dexie db before importing flush
vi.mock('./db', () => ({
  db: {
    outbox: {
      where: vi.fn(),
      update: vi.fn(),
      delete: vi.fn(),
    },
  },
}));

describe('calculateNextAttemptAt', () => {
  it('returns a future ISO string for attempt 0', () => {
    const before = Date.now();
    const result = calculateNextAttemptAt(0);
    const after = Date.now();
    const ts = Date.parse(result);
    expect(ts).toBeGreaterThanOrEqual(before + 1000); // BASE_BACKOFF_MS = 1000
    expect(ts).toBeLessThanOrEqual(after + 1500);
  });

  it('doubles delay with each attempt', () => {
    const t0 = Date.parse(calculateNextAttemptAt(0));
    const t1 = Date.parse(calculateNextAttemptAt(1));
    const t2 = Date.parse(calculateNextAttemptAt(2));
    const now = Date.now();
    expect(t1 - now).toBeGreaterThan(t0 - now);
    expect(t2 - now).toBeGreaterThan(t1 - now);
  });

  it('caps at MAX_BACKOFF_MS', () => {
    const t = Date.parse(calculateNextAttemptAt(20)); // 2^20 * 1000 >> 30_000
    const now = Date.now();
    expect(t - now).toBeLessThanOrEqual(31_000); // MAX_BACKOFF_MS + 1s slack
  });
});

describe('flush', () => {
  it('returns immediately when offline', async () => {
    Object.defineProperty(navigator, 'onLine', { value: false, writable: true });
    const { flush } = await import('./flusher');
    const applyMutation = vi.fn();
    await flush(applyMutation);
    expect(applyMutation).not.toHaveBeenCalled();
    Object.defineProperty(navigator, 'onLine', { value: true, writable: true });
  });

  it('returns immediately when no pending items', async () => {
    Object.defineProperty(navigator, 'onLine', { value: true, writable: true });
    const { db } = await import('./db');
    const mockFirst = vi.fn().mockResolvedValue(null);
    vi.mocked(db.outbox.where).mockReturnValue({
      equals: vi.fn().mockReturnValue({
        filter: vi.fn().mockReturnValue({ first: mockFirst }),
      }),
    } as any);
    const { flush } = await import('./flusher');
    const applyMutation = vi.fn();
    await flush(applyMutation);
    expect(applyMutation).not.toHaveBeenCalled();
  });
});

describe('MAX_ATTEMPTS', () => {
  it('is 5', () => {
    expect(MAX_ATTEMPTS).toBe(5);
  });
});
```

- [ ] **Step 2: Run tests — confirm they fail**

```
npx vitest run src/core/dexie/flusher.test.ts
```

Expected: FAIL (module not found)

- [ ] **Step 3: Implement `src/core/dexie/flusher.ts`**

```ts
import 'client-only';
import { db } from './db';
import type { OutboxRow } from './db';

export const MAX_ATTEMPTS = 5;
const BASE_BACKOFF_MS = 1_000;
const MAX_BACKOFF_MS = 30_000;

export function calculateNextAttemptAt(attempts: number): string {
  const delay = Math.min(BASE_BACKOFF_MS * 2 ** attempts, MAX_BACKOFF_MS);
  return new Date(Date.now() + delay).toISOString();
}

export async function flush(
  applyMutation: (row: OutboxRow) => Promise<void>
): Promise<void> {
  if (!navigator.onLine) return;

  const now = new Date().toISOString();
  while (true) {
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
        break;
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
```

- [ ] **Step 4: Run tests — confirm they pass**

```
npx vitest run src/core/dexie/flusher.test.ts
```

Expected: PASS (3 describe blocks, all green)

- [ ] **Step 5: Commit**

```bash
git add src/core/dexie/flusher.ts src/core/dexie/flusher.test.ts
git commit -m "feat(offline): add flusher core with retry/backoff logic"
```

---

### Task 2: Transaction enqueue functions

**Files:**
- Create: `src/features/expenses/offline.ts`
- Create: `src/features/expenses/offline.test.ts`

- [ ] **Step 1: Write the failing tests**

Create `src/features/expenses/offline.test.ts`:

```ts
import { describe, it, expect, vi, beforeEach } from 'vitest';

// Mock Dexie db BEFORE importing offline.ts
vi.mock('@/core/dexie/db', () => ({
  db: {
    transactions: { put: vi.fn(), update: vi.fn(), delete: vi.fn() },
    outbox: { add: vi.fn() },
  },
}));

// Mock uuid so we get predictable ids
vi.mock('uuid', () => ({ v7: () => 'test-uuid-001' }));

import { db } from '@/core/dexie/db';
import { enqueueCreate, enqueueUpdate, enqueueDelete } from './offline';
import type { CreateTransactionInput, UpdateTransactionFullInput } from './dto';

const baseInput: CreateTransactionInput = {
  kind: 'expense',
  amount: 1500,
  currency: 'BDT',
  accountId: 'acct-1',
  toAccountId: null,
  categoryId: 'cat-1',
  note: null,
  occurredAt: '2026-05-22T12:00:00.000Z',
  timezone: 'Asia/Dhaka',
};

beforeEach(() => {
  vi.clearAllMocks();
});

describe('enqueueCreate', () => {
  it('puts the transaction into Dexie with syncStatus pending', async () => {
    const tx = await enqueueCreate(baseInput);
    expect(db.transactions.put).toHaveBeenCalledWith(
      expect.objectContaining({ syncStatus: 'pending', id: 'test-uuid-001' })
    );
    expect(tx.syncStatus).toBe('pending');
    expect(tx.id).toBe('test-uuid-001');
  });

  it('adds a create outbox row', async () => {
    await enqueueCreate(baseInput);
    expect(db.outbox.add).toHaveBeenCalledWith(
      expect.objectContaining({ op: 'create', entity: 'transaction', status: 'pending', attempts: 0 })
    );
  });

  it('stores the full transaction as outbox payload', async () => {
    await enqueueCreate(baseInput);
    const call = vi.mocked(db.outbox.add).mock.calls[0][0];
    expect((call as any).payload).toMatchObject({ id: 'test-uuid-001', kind: 'expense' });
  });
});

describe('enqueueUpdate', () => {
  const updateInput: UpdateTransactionFullInput = {
    id: 'tx-1',
    kind: 'expense',
    amount: 2000,
    currency: 'BDT',
    accountId: 'acct-1',
    toAccountId: null,
    categoryId: 'cat-2',
    note: 'updated',
    occurredAt: '2026-05-22T12:00:00.000Z',
    timezone: 'Asia/Dhaka',
  };

  it('updates the local Dexie transaction', async () => {
    await enqueueUpdate(updateInput);
    expect(db.transactions.update).toHaveBeenCalledWith(
      'tx-1',
      expect.objectContaining({ amount: 2000, syncStatus: 'pending' })
    );
  });

  it('adds an update outbox row', async () => {
    await enqueueUpdate(updateInput);
    expect(db.outbox.add).toHaveBeenCalledWith(
      expect.objectContaining({ op: 'update', entity: 'transaction', status: 'pending' })
    );
  });
});

describe('enqueueDelete', () => {
  it('deletes the transaction from Dexie', async () => {
    await enqueueDelete('tx-99');
    expect(db.transactions.delete).toHaveBeenCalledWith('tx-99');
  });

  it('adds a delete outbox row', async () => {
    await enqueueDelete('tx-99');
    expect(db.outbox.add).toHaveBeenCalledWith(
      expect.objectContaining({ op: 'delete', entity: 'transaction', status: 'pending' })
    );
  });
});
```

- [ ] **Step 2: Run tests — confirm they fail**

```
npx vitest run src/features/expenses/offline.test.ts
```

Expected: FAIL (module not found)

- [ ] **Step 3: Implement `src/features/expenses/offline.ts`**

```ts
import 'client-only';
import { v7 as uuidv7 } from 'uuid';
import { db } from '@/core/dexie/db';
import { nowIso } from '@/core/lib/dates';
import { buildTransactionRow } from './service';
import type { CreateTransactionInput, UpdateTransactionFullInput } from './dto';
import type { Transaction } from '@/core/domain/transaction';

function makeOutboxRow(
  op: 'create' | 'update' | 'delete',
  payload: unknown
) {
  return {
    id: uuidv7(),
    op,
    entity: 'transaction' as const,
    payload,
    attempts: 0,
    nextAttemptAt: nowIso(),
    createdAt: nowIso(),
    lastError: null,
    status: 'pending' as const,
  };
}

export async function enqueueCreate(input: CreateTransactionInput): Promise<Transaction> {
  const row: Transaction = { ...buildTransactionRow(input), syncStatus: 'pending' };
  await db.transactions.put(row);
  await db.outbox.add(makeOutboxRow('create', row));
  return row;
}

export async function enqueueUpdate(input: UpdateTransactionFullInput): Promise<void> {
  // Update local cache with the new field values + mark pending
  await db.transactions.update(input.id, {
    kind: input.kind,
    amount: input.amount,
    currency: input.currency,
    accountId: input.accountId,
    toAccountId: input.toAccountId ?? null,
    categoryId: input.categoryId ?? null,
    note: input.note ?? null,
    occurredAt: input.occurredAt,
    timezone: input.timezone,
    updatedAt: nowIso(),
    syncStatus: 'pending',
  });
  await db.outbox.add(makeOutboxRow('update', input));
}

export async function enqueueDelete(id: string): Promise<void> {
  await db.transactions.delete(id);
  await db.outbox.add(makeOutboxRow('delete', { id }));
}
```

- [ ] **Step 4: Run tests — confirm they pass**

```
npx vitest run src/features/expenses/offline.test.ts
```

Expected: PASS (all 7 tests green)

- [ ] **Step 5: Commit**

```bash
git add src/features/expenses/offline.ts src/features/expenses/offline.test.ts
git commit -m "feat(offline): add transaction enqueue functions with optimistic Dexie writes"
```

---

### Task 3: Idempotent create server action

**Files:**
- Modify: `src/features/expenses/actions.ts`

The outbox `create` payload is the full `Transaction` row built client-side. The server must accept it and skip if already inserted (idempotent replay).

- [ ] **Step 1: Read `src/core/db/schema.ts`** to confirm the Drizzle table object for transactions is named `transactions` and check if Drizzle sqlite has `onConflictDoNothing()`.

Run:
```
npx tsc --noEmit 2>&1 | head -5
```
Expected: no errors (baseline check before modification).

- [ ] **Step 2: Add `applyOutboxCreate` to `src/features/expenses/actions.ts`**

Add this function to the existing file (after the existing `deleteTransaction`):

```ts
/**
 * Called by the outbox flusher to replay a client-generated create.
 * Inserts the full pre-built row. Skips silently if id already exists (idempotent).
 */
export async function applyOutboxCreate(row: Transaction): Promise<void> {
  const parsed = TransactionSchema.parse({ ...row, syncStatus: 'synced' });
  await db.insert(transactions).values(parsed).onConflictDoNothing();
  revalidateAll();
}
```

- [ ] **Step 3: Verify TypeScript**

```
npx tsc --noEmit 2>&1 | head -20
```

Expected: zero new errors. (`onConflictDoNothing()` is supported by Drizzle's libSQL driver.)

- [ ] **Step 4: Commit**

```bash
git add src/features/expenses/actions.ts
git commit -m "feat(offline): add applyOutboxCreate server action (idempotent INSERT OR IGNORE)"
```

---

### Task 4: FlushProvider client component

**Files:**
- Create: `src/app/_components/FlushProvider.tsx`

The FlushProvider:
1. Calls `flush` on mount (drains any queued writes from before the last app close)
2. Listens for `window.online` to flush immediately on reconnect
3. Flushes every 60 seconds as a safety net

It implements the `applyMutation` dispatch: reads `row.entity` and `row.op` and calls the right server action.

- [ ] **Step 1: Write `src/app/_components/FlushProvider.tsx`**

```tsx
'use client';

import { useEffect, useCallback } from 'react';
import { flush } from '@/core/dexie/flusher';
import { invalidateSync } from '@/core/dexie/sync';
import { applyOutboxCreate, updateTransaction, deleteTransaction } from '@/features/expenses/actions';
import type { OutboxRow } from '@/core/dexie/db';
import type { Transaction } from '@/core/domain/transaction';
import type { UpdateTransactionFullInput } from '@/features/expenses/dto';

async function applyMutation(row: OutboxRow): Promise<void> {
  if (row.entity === 'transaction') {
    if (row.op === 'create') {
      await applyOutboxCreate(row.payload as Transaction);
    } else if (row.op === 'update') {
      await updateTransaction(row.payload as UpdateTransactionFullInput);
    } else if (row.op === 'delete') {
      await deleteTransaction((row.payload as { id: string }).id);
    }
  }
}

export function FlushProvider() {
  const runFlush = useCallback(async () => {
    await flush(applyMutation);
    invalidateSync(); // force re-sync after draining
  }, []);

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
```

- [ ] **Step 2: Verify TypeScript**

```
npx tsc --noEmit 2>&1 | head -20
```

Expected: zero errors.

- [ ] **Step 3: Commit**

```bash
git add src/app/_components/FlushProvider.tsx
git commit -m "feat(offline): add FlushProvider — drains outbox on mount, online, and 60s interval"
```

---

### Task 5: Update QuickAddForm to use offline enqueue

**Files:**
- Modify: `src/features/expenses/components/client/QuickAddForm.tsx`

Currently the form calls `createTransaction` and `updateTransaction` server actions directly. Replace these with `enqueueCreate` / `enqueueUpdate` from `offline.ts`. The form gets instant "Saved." feedback (optimistic). The flusher syncs in the background.

- [ ] **Step 1: Read the current `onSubmit` handler in `QuickAddForm.tsx`** (lines 138–193)

The handler has two branches:
- `mode === 'edit'`: calls `await updateTransaction(...)`, then `invalidateSync()`, then `router.push('/transactions')`
- `mode === 'create'`: calls `await createTransaction(...)`, then `invalidateSync()`, resets form, sets `status.ok`

- [ ] **Step 2: Replace the direct server action calls**

Find the imports at the top of the file:

```ts
import { createTransaction, updateTransaction } from '@/features/expenses/actions';
```

Replace with:

```ts
import { enqueueCreate, enqueueUpdate } from '@/features/expenses/offline';
```

(Keep the `invalidateSync` import — it's still called after enqueue.)

Then in `onSubmit`, change the `edit` branch from:

```ts
await updateTransaction({
  id: transactionId,
  kind: values.kind,
  amount: amountMinor,
  currency,
  accountId: values.accountId,
  toAccountId: values.kind === 'transfer' ? values.toAccountId ?? null : null,
  categoryId: values.kind === 'transfer' ? null : values.categoryId ?? null,
  note: values.note?.trim() ? values.note.trim() : null,
  occurredAt,
  timezone: DEFAULT_TIMEZONE,
});
invalidateSync();
router.push('/transactions');
```

To:

```ts
await enqueueUpdate({
  id: transactionId,
  kind: values.kind,
  amount: amountMinor,
  currency,
  accountId: values.accountId,
  toAccountId: values.kind === 'transfer' ? values.toAccountId ?? null : null,
  categoryId: values.kind === 'transfer' ? null : values.categoryId ?? null,
  note: values.note?.trim() ? values.note.trim() : null,
  occurredAt,
  timezone: DEFAULT_TIMEZONE,
});
invalidateSync();
router.push('/transactions');
```

And change the `create` branch from:

```ts
await createTransaction({
  kind: values.kind,
  amount: amountMinor,
  currency,
  accountId: values.accountId,
  toAccountId: values.kind === 'transfer' ? values.toAccountId ?? null : null,
  categoryId: values.kind === 'transfer' ? null : values.categoryId ?? null,
  note: values.note?.trim() ? values.note.trim() : null,
  occurredAt,
  timezone: DEFAULT_TIMEZONE,
});
invalidateSync();
```

To:

```ts
await enqueueCreate({
  kind: values.kind,
  amount: amountMinor,
  currency,
  accountId: values.accountId,
  toAccountId: values.kind === 'transfer' ? values.toAccountId ?? null : null,
  categoryId: values.kind === 'transfer' ? null : values.categoryId ?? null,
  note: values.note?.trim() ? values.note.trim() : null,
  occurredAt,
  timezone: DEFAULT_TIMEZONE,
});
invalidateSync();
```

- [ ] **Step 3: Verify TypeScript**

```
npx tsc --noEmit 2>&1 | head -20
```

Expected: zero new errors.

- [ ] **Step 4: Commit**

```bash
git add src/features/expenses/components/client/QuickAddForm.tsx
git commit -m "feat(offline): QuickAddForm uses enqueueCreate/enqueueUpdate (optimistic)"
```

---

### Task 6: Update DeleteTransactionButton to use enqueue

**Files:**
- Modify: `src/features/expenses/components/client/DeleteTransactionButton.tsx`

Currently calls `deleteTransaction` (server action) directly.

- [ ] **Step 1: Replace the import and call**

Current file imports:
```ts
import { deleteTransaction } from '@/features/expenses/actions';
```

Replace with:
```ts
import { enqueueDelete } from '@/features/expenses/offline';
```

In the `onClick` handler, replace:
```ts
await deleteTransaction(id);
invalidateSync();
```

With:
```ts
await enqueueDelete(id);
invalidateSync();
```

The `invalidateSync` import stays (it's from `@/core/dexie/sync`).

- [ ] **Step 2: Verify TypeScript**

```
npx tsc --noEmit 2>&1 | head -20
```

Expected: zero new errors.

- [ ] **Step 3: Commit**

```bash
git add src/features/expenses/components/client/DeleteTransactionButton.tsx
git commit -m "feat(offline): DeleteTransactionButton uses enqueueDelete (optimistic)"
```

---

### Task 7: OutboxBadge component

**Files:**
- Create: `src/features/expenses/components/client/OutboxBadge.tsx`

Shows a warning banner when there are parked (permanently failed) outbox items. Renders nothing otherwise.

- [ ] **Step 1: Write `src/features/expenses/components/client/OutboxBadge.tsx`**

```tsx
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
```

- [ ] **Step 2: Verify TypeScript**

```
npx tsc --noEmit 2>&1 | head -20
```

Expected: zero errors.

- [ ] **Step 3: Commit**

```bash
git add src/features/expenses/components/client/OutboxBadge.tsx
git commit -m "feat(offline): add OutboxBadge — fixed warning banner for parked sync failures"
```

---

### Task 8: Wire FlushProvider and OutboxBadge into layout

**Files:**
- Modify: `src/app/layout.tsx`

- [ ] **Step 1: Read `src/app/layout.tsx`**

Current `<body>` content:
```tsx
<body className="min-h-screen bg-background font-sans text-foreground antialiased">
  <ThemeSync />
  <SyncProvider />
  {children}
</body>
```

- [ ] **Step 2: Add imports and components**

Add to the import block:
```ts
import { FlushProvider } from './_components/FlushProvider';
import { OutboxBadge } from '@/features/expenses/components/client/OutboxBadge';
```

Update `<body>` to:
```tsx
<body className="min-h-screen bg-background font-sans text-foreground antialiased">
  <ThemeSync />
  <SyncProvider />
  <FlushProvider />
  <OutboxBadge />
  {children}
</body>
```

- [ ] **Step 3: Verify TypeScript**

```
npx tsc --noEmit 2>&1 | head -20
```

Expected: zero errors.

- [ ] **Step 4: Commit**

```bash
git add src/app/layout.tsx
git commit -m "feat(offline): add FlushProvider and OutboxBadge to root layout"
```

---

### Task 9: Full test suite + build verification

**Files:**
- None created. Verify everything passes.

- [ ] **Step 1: Run full test suite**

```
npx vitest run 2>&1 | tail -20
```

Expected: all tests pass (existing 33 + new flusher + new offline tests).

- [ ] **Step 2: TypeScript full check**

```
npx tsc --noEmit 2>&1
```

Expected: zero output (no errors).

- [ ] **Step 3: Next.js build**

```
npx next build 2>&1 | tail -30
```

Expected: build succeeds across all routes (10+).

Fix any errors before marking this task complete.

- [ ] **Step 4: Update docs**

Update `docs/progress/CURRENT_STATE.md`:
- Move "offline writes" from Known Issues to Completed
- Update SYNC_ENGINE.md status from "Phase 2: not implemented" to "Phase 2: implemented (transaction mutations)"

- [ ] **Step 5: Final commit**

```bash
git add docs/
git commit -m "docs: update CURRENT_STATE and SYNC_ENGINE for offline writes"
```

---

## Self-review

**Spec coverage:**
- ✅ Outbox row written on create/update/delete
- ✅ Flusher drains on mount, `online` event, 60s interval
- ✅ Exponential backoff: `BASE_BACKOFF * 2^attempts`, capped at `MAX_BACKOFF`
- ✅ Park after `MAX_ATTEMPTS` (5)
- ✅ `navigator.onLine` guard
- ✅ Idempotent server-side create (`onConflictDoNothing`)
- ✅ Optimistic local Dexie write — item visible immediately in RecentTransactions
- ✅ `syncStatus: 'pending'` on local rows (server sets 'synced' via `applyOutboxCreate`)
- ✅ `invalidateSync()` called after flush drain — forces re-sync from server
- ✅ OutboxBadge shows parked count
- ✅ Boundary rule: `core/dexie/flusher.ts` accepts `applyMutation` fn, never imports `features/`
- ✅ Scope: transactions only (accounts/categories remain online-only)

**Type consistency:**
- `makeOutboxRow` in `offline.ts` → used in Task 2 enqueue functions ✓
- `OutboxRow` imported from `@/core/dexie/db` in both `flusher.ts` and `FlushProvider.tsx` ✓
- `applyOutboxCreate(row: Transaction)` matches `FlushProvider` dispatch cast ✓
- `enqueueCreate` returns `Promise<Transaction>` — matches what `QuickAddForm` used to get from `createTransaction` ✓

**No placeholders:** All code blocks are complete and runnable.
