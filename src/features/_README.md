# Feature Slices

Every feature lives here as a vertical slice. Anatomy:

```
features/<feature>/
├── components/
│   ├── server/         RSC; can import queries.ts
│   └── client/         'use client'; can import store.ts, hooks/*
├── hooks/              client hooks (optional)
├── store.ts            Zustand (only if needed)
├── dto.ts              Zod schemas — source of truth for this slice
├── service.ts          pure business logic
├── queries.ts          server-side reads
└── actions.ts          server actions (mutations)
```

## Rules

- A slice may import from `core/` freely.
- A slice MUST NOT import from another slice. If two slices need to share, lift to `core/`.
- `components/server/` may NOT import `store.ts` or `hooks/*`.
- `components/client/` may NOT import `queries.ts`.

## MVP slices (planned, not implemented in scaffold)

- `expenses/` — Feature 001
- `accounts/` — Feature 002
- `categories/` — Feature 003
- `dashboard/` — Feature 004
- `exports/` — Feature 005

Implementation starts with `expenses/`. See `docs/features/001-expenses.md` and `docs/planning/SPRINT.md`.

## Where to put the first slice

`src/features/expenses/`:

- Create the folder.
- Start with `dto.ts` (Zod schemas).
- Then `service.ts`, `queries.ts`, `actions.ts`.
- Then UI under `components/server/` and `components/client/`.
- Wire from `app/page.tsx` last.
