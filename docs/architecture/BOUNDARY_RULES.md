# Boundary Rules — Forbidden Imports

These are enforced by ESLint (`eslint-plugin-boundaries` or equivalent path-based rule). Treat them as architectural invariants.

---

## Layer dependency graph (only downward arrows allowed)

```
        app/
         │
         ▼
       features/
         │
         ▼
        core/  ◄── leaf level
```

- `app/` may import from `features/` and `core/`.
- `features/` may import from `core/`. **`features/` may not import from `app/`.**
- `core/` may **not** import from `features/` or `app/`. `core/` is the leaf.

## Cross-feature imports

- **Forbidden.** `features/expenses/` may not import from `features/accounts/`.
- If two features need to share, the shared piece moves to `core/`.
- Acceptable exception: a feature's Zod schema in `core/domain/` is implicitly shared by all features; that's the intended channel.

## UI / Export separation

This is the critical one. **`core/exports/**` and `core/ai/**` cannot import from `features/**` or `app/**`.**

- Exports derive from domain entities + analyzers, never from view state.
- AI prompts/templates have no dependency on UI.
- Lint rule: `no-restricted-imports` blocks any `@/features/` or `@/app/` import inside `core/exports/` or `core/ai/`.

## Server / Client rules

- Server-only modules (`core/db/`, server actions, RSC files) cannot be imported from client components. Next.js will fail the build if you try, but explicit `import 'server-only';` at the top of server-only modules makes the intent unmissable.
- Client-only modules (`core/dexie/`, `core/sync/`, Zustand stores, Recharts wrappers) cannot be imported from server components. Mark them with `import 'client-only';` at the top.
- Within a feature: `components/server/**` may not import `store.ts` or anything from `hooks/`. `components/client/**` may not import `queries.ts`.

## Auth / user ownership rules

F008 adds hosted multi-user mode. Treat these as boundary rules, not style preferences:

- `userId` is server-owned. Client components, forms, Dexie outbox payloads, and URL params may not be trusted as the source of ownership.
- Pages and server actions resolve the current user through `core/auth/session.ts`; feature queries receive `userId` as an explicit argument.
- `features/*/queries.ts` must include a `userId` predicate for every user-data table access.
- Mutations against existing rows must verify ownership before update/delete. Cross-user ownership failures return not-found semantics.
- `core/exports/**`, `core/ai/**`, and `core/analytics/**` remain user-agnostic pure functions. They receive already-scoped data and do not import auth/session helpers.

## Pure-function islands

`core/exports/analyzers/`, `core/exports/formatters/`, `core/analytics/metrics/`, `core/analytics/pipelines/`, `core/ai/summarizers/`, and `core/ai/chunking.ts` are pure functions only.

- ❌ No `fetch`.
- ❌ No `Date.now()`. (Time comes in as a parameter.)
- ❌ No `Math.random()`. (Determinism rule.)
- ❌ No mutable module-level state.
- ❌ No imports from `core/db/`, `core/dexie/`, or any feature module.

## Forbidden import matrix (cheat sheet)

| From → To | `app/` | `features/` | `core/db` | `core/dexie` | `core/exports` | `core/ai` | `core/domain` | `core/lib` |
|---|---|---|---|---|---|---|---|---|
| `app/`             | – | ✅ | ✅ | ❌* | ✅ | ✅ | ✅ | ✅ |
| `features/`        | ❌ | (own slice only) | ✅ | ✅ | ✅ | ✅ | ✅ | ✅ |
| `core/db`          | ❌ | ❌ | – | ❌ | ❌ | ❌ | ✅ | ✅ |
| `core/dexie`       | ❌ | ❌ | ❌ | – | ❌ | ❌ | ✅ | ✅ |
| `core/exports`     | ❌ | ❌ | ❌ | ❌ | (own subdirs) | ✅ | ✅ | ✅ |
| `core/ai`          | ❌ | ❌ | ❌ | ❌ | ❌ | – | ✅ | ✅ |
| `core/domain`      | ❌ | ❌ | ❌ | ❌ | ❌ | ❌ | – | ✅ |
| `core/lib`         | ❌ | ❌ | ❌ | ❌ | ❌ | ❌ | ❌ | – |

\* `app/` is mostly server code; it doesn't talk to Dexie directly. Client components inside `features/` do.

## When you find yourself wanting to break a rule

Stop. Open an issue or write an ADR. Boundary rules are the load-bearing structure that lets the codebase scale across AI sessions. Bending them once is how rot starts.
