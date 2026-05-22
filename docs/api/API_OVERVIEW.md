# API Overview

## Policy

- **Server actions for writes.** All mutations are server actions in `features/<feature>/actions.ts`. They are typed, Zod-validated, and called via React's action mechanism.
- **RSC for reads.** Pages fetch data via `queries.ts` modules and pass it down through props. Most reads do not need a `/api/*` route.
- **Route handlers only for streaming or third-party.** `/api/export/[format]` (Phase 2, for streaming PDF downloads) and `/api/health` are the only route handlers planned in v1.

## Server action conventions

Every server action:

```ts
'use server';

import { z } from 'zod';
import { CreateTransactionSchema } from './dto';
import { db } from '@/core/db/client';

export async function createTransaction(input: z.infer<typeof CreateTransactionSchema>) {
  const parsed = CreateTransactionSchema.parse(input);   // throws ValidationError on bad input
  // ... business logic in service.ts
  const inserted = await db.insert(transactions).values(parsed).returning();
  return inserted[0];
}
```

- Always Zod-parse the input.
- Always return typed data (never `any`).
- Catch infra errors and rethrow as a typed Burnrate error.

## Query conventions

```ts
import { db } from '@/core/db/client';
import { TransactionSchema } from '@/core/domain/transaction';

export async function transactionsInRange(range: DateRange) {
  const rows = await db.select().from(transactions).where(/* range filter */);
  return rows.map(r => TransactionSchema.parse(r));   // outbound validation
}
```

- Validate on the way out. Database rows are revalidated to the canonical Zod shape before crossing the server/client boundary.

## Route handlers

### `GET /api/health`

Lightweight DB connectivity probe. Returns:

```json
{ "ok": true, "turso": true, "uptime": <ms> }
```

Used by uptime monitors and during deploys.

### `POST /api/export/[format]` (Phase 2)

Streams large exports (PDF, multi-year markdown). Body: `ExportRequest`. Response: streamed artifact with `Content-Type` matching format. Only added when in-action generation hits the Vercel function timeout.

## Errors over the wire

Server actions throw; the client React handler catches and converts to UI. We do not return error envelopes; we throw. Next.js serializes thrown errors across the action boundary appropriately.

## Pagination

Not needed in MVP — query windows are bounded by date range. If a future query returns >10k rows it gets cursor pagination then, not before.

## Rate limiting

Not needed in MVP (single user). When auth lands, per-user rate limit middleware on mutations (10 per second per user, default).

## OpenAPI / API docs

Not generated. Server actions are not REST. Type contracts are the documentation; Zod schemas live alongside the actions.

## Per-feature API specs

See `docs/api/endpoints/<feature>.md` (created as features land). MVP plans:

- `endpoints/expenses.md` — `createTransaction`, `updateTransaction`, `deleteTransaction`, `transactionsInRange`.
- `endpoints/accounts.md` — `createAccount`, `updateAccount`, `archiveAccount`, `listAccounts`.
- `endpoints/categories.md` — `createCategory`, `updateCategory`, `listCategories`.
- `endpoints/exports.md` — `generateExport`.
