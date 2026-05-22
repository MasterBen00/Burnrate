# Feature Implementation Workflow

Use this for every feature task. Skipping steps is how regressions happen.

---

## 1. Spec first

- Ensure `docs/features/NNN-<feature>.md` exists and is current.
- If the feature spec doesn't exist yet, write it before touching code. Use `docs/features/_TEMPLATE.md`.
- If the spec exists but is outdated, update it first (and note the update in `CURRENT_STATE.md`).

## 2. Schema next

If the feature touches the database:

- Update `src/core/db/schema.ts` (Drizzle).
- Update `docs/db/SCHEMA.md` to match exactly.
- Generate a migration with `drizzle-kit generate`. Review it.
- Update `src/core/dexie/db.ts` if the client cache needs to mirror the change.

## 3. Zod schemas FIRST (before any UI)

- Create or update `src/features/<feature>/dto.ts`.
- Every input shape, every output shape, every server-action payload — Zod.
- Derive TypeScript types from Zod with `z.infer<typeof Schema>`. Never write parallel TS types.

## 4. Pure logic next

Implement in this order, with tests if the function is non-trivial:

1. `src/features/<feature>/service.ts` — pure business logic.
2. `src/features/<feature>/queries.ts` — server-side reads.
3. `src/features/<feature>/actions.ts` — server actions for mutations.

## 5. UI last

- `src/features/<feature>/components/server/` — RSC, can import `queries.ts`.
- `src/features/<feature>/components/client/` — `'use client'`, can import `store.ts`.
- `src/features/<feature>/store.ts` — Zustand store (only if the feature has interactive client state).
- Wire Dexie cache after the server flow works end-to-end.

## 6. Test the right things

See `docs/testing/TESTING.md`. In short:

- Always test: analyzers, formatters, services (pure functions).
- Sometimes test: server actions (with a test Turso DB).
- Rarely test: UI components beyond a smoke test.

## 7. Verify before claiming done

```
pnpm typecheck && pnpm lint && pnpm build && pnpm test
```

All four pass. Then load the feature in the browser, test the golden path, test the obvious edge cases.

## 8. Session End protocol

See `docs/SESSION_END.md`. Update docs, log session, commit.

---

## "Prefer deletion over abstraction"

If during implementation you find a clean way to **remove** complexity rather than abstract it, take the deletion. Three near-duplicate lines beat one premature interface every time.
