# Conventions

The rules that keep the project sane. Read once; violations cost.

---

## Anti-overengineering rules

These are not suggestions:

1. **No generic repositories.** Drizzle is already the abstraction over SQL. Don't wrap it.
2. **No event buses.** If two features need to talk, call each other explicitly or hoist shared state to `core/`.
3. **No CQRS.** We do not separate command and query models. Same Drizzle schema everywhere.
4. **No DI containers.** Imports are dependency injection.
5. **No plugin systems.** When we need extensibility, we add a config flag, not a registry.
6. **Add abstraction on the second use case, never the first.** One implementation is allowed to be specific. Two with copy-paste duplication earns a small abstraction. Three earns refinement.
7. **Prefer deletion over abstraction.** If you can remove complexity, do that instead of hiding it.
8. **Every new subsystem must justify both runtime cost and cognitive cost.** Document the justification in an ADR.

## Four hard rules (also in CLAUDE.md)

- Zod is the single source of truth for types.
- Never let UI components shape AI export formats.
- Everything important is reconstructable from transactions.
- Multi-user data is scoped by authenticated ownership. Server code derives `userId` from the session only; clients never submit it; ownership failures use not-found semantics.

## TypeScript

- `strict: true`, `noUncheckedIndexedAccess: true`, `exactOptionalPropertyTypes: true`.
- Path alias `@/*` → `src/*`. No deep relative imports beyond `../`.
- Branded types for IDs: `type TransactionId = string & { readonly __brand: 'TransactionId' }`. Defined in `core/types/`.
- No `any`. Use `unknown` and narrow.
- No `as` casts in production code except at well-justified boundaries (third-party type bridges) with a comment.

## Imports

- Absolute first (`@/core/...`, `@/features/...`), relative second.
- No cyclic imports. Boundary rules in `BOUNDARY_RULES.md` exist to prevent this structurally.

## Naming

- Files: kebab-case for plain modules (`token-budget.ts`), PascalCase for component files (`BurnChart.tsx`).
- React components: PascalCase.
- Hooks: `useFoo` camelCase.
- Zustand stores: `useFooStore` camelCase.
- Server actions: imperative verbs (`createTransaction`, `deleteAccount`).
- Server queries: noun-prefixed (`transactionsInRange`, `accountById`).

## Error handling

See `ERROR_HANDLING.md` for the full protocol. Briefly:

- Server actions throw typed errors derived from `core/lib/errors.ts`.
- Client surfaces errors via a toast layer; never `alert()`, never silent failures.
- Domain errors (validation, business rule violation) and infra errors (network, DB) are distinguished by class.

## Auth and ownership

F008 turns Burnrate into a hosted multi-user service. Every server action that reads or writes user-owned data must resolve the current user from the authenticated session. Client payloads never contain trusted `userId`.

- Pages call `requireUser()` at the top and pass the resulting `userId` into feature queries.
- Server actions throw `UnauthorizedError` when no session exists.
- Update/delete paths verify ownership before mutation.
- Ownership failures return `NotFoundError`, not `ForbiddenError`, so one user cannot discover another user's row IDs.
- Feature queries accept an explicit `userId`; they do not hide a global current-user lookup inside the query layer.

## File size

- Soft limit: **300 lines per file**. Hard limit: 500.
- Above 300 lines is a signal the file is doing too much. Split.

## Comments

Default to none. Code should explain itself. A comment is warranted when:

- The "why" is non-obvious (a workaround, a regulatory constraint, a domain quirk).
- The invariant is not visible from the type signature.

Banned comment forms: "added for X feature", "see PR #123", "Claude wrote this".

## Determinism

- **All analyzers and export generators must remain deterministic.** Same input → same output, byte-for-byte. No `Date.now()` inside analyzers; pass time as a parameter. No `Math.random()`. No iteration over `Set`/`Map` insertion-order assumptions without sorting first.
- Tests for these subsystems assert byte-for-byte equality of output.

## Tests

See `docs/testing/TESTING.md`. Test analyzers, formatters, services. Smoke-test UI. Don't unit-test trivial code.

## Commits

- One commit per logical change.
- Docs updated **before** the code commit (or in the same commit if tightly coupled).
- Commit subjects ≤72 chars. Body explains _why_ if non-trivial.

## Time zones and money

- Money is **always** stored as integer minor units (paisa for BDT, cents for USD). Never floats. `core/lib/money.ts` exposes helpers for parse/format/arithmetic.
- Time is **always** stored as ISO 8601 UTC. The transaction also stores its IANA timezone so we can display in the user's local time.
- Date math goes through `core/lib/dates.ts`. Avoid raw `new Date()` arithmetic; it's a footgun across DST.
