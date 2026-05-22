# Component Boundaries — Server vs Client

## Default: server component

In the App Router, components are server components unless marked otherwise. We lean on this hard.

A component should be a **server component** if it:

- Reads data (queries).
- Renders static or one-shot layouts.
- Doesn't need hooks (`useState`, `useEffect`, `useContext`).
- Doesn't need browser APIs.

A component should be a **client component** (`'use client'`) if it:

- Uses Zustand or any React hook with state.
- Uses event handlers (`onClick`, `onChange`) that fire after hydration.
- Uses browser APIs (`localStorage`, `IndexedDB`, `navigator`).
- Renders interactive charts (Recharts is client-only).
- Wraps a form with React Hook Form.

## The folder convention

```
features/<feature>/
├── components/
│   ├── server/   ← RSC. Can import queries.ts. Cannot import store.ts or hooks/*.
│   └── client/   ← 'use client'. Can import store.ts, hooks/*, dto.ts. Cannot import queries.ts.
```

A lint rule enforces this. Server components passing data to client islands serialize through plain object props (`Date` becomes ISO string, etc.).

## Component patterns

### Pattern: server shell + client island

The dashboard page is a server component that fetches once, renders the layout, and embeds client islands for interactive pieces:

```tsx
// app/dashboard/page.tsx (server)
import { dashboardQueries } from '@/features/dashboard/queries';
import { DashboardShell } from '@/features/dashboard/components/server/DashboardShell';
import { BurnChart } from '@/features/dashboard/components/client/BurnChart';

export default async function DashboardPage() {
  const data = await dashboardQueries.summary(currentPeriod());
  return (
    <DashboardShell>
      <BurnChart initial={data.cashflow} />
    </DashboardShell>
  );
}
```

`DashboardShell` is server-rendered (cards, headings, the static parts). `BurnChart` is a client component that hydrates with the initial data and subscribes to the Zustand store for live updates.

### Pattern: server form + server action

For simple forms (add a category, edit account name), we use a server-rendered form whose `action` prop is a server action. No JS required for submission.

```tsx
// features/categories/components/server/AddCategoryForm.tsx
import { createCategory } from '@/features/categories/actions';

export function AddCategoryForm() {
  return (
    <form action={createCategory}>
      <input name="name" required />
      <button>Add</button>
    </form>
  );
}
```

For richer forms (expense quick-add with type-ahead, last-used defaults, validation), we use a client component with React Hook Form + Zod resolver.

## Hydration boundary discipline

- Pass only serializable data across the server/client boundary.
- Don't import client-only modules (Dexie, Zustand, Recharts) from server files.
- A bad import generally surfaces at build time, but typing helps catch it earlier.

## When in doubt

Default to server. Promote to client only when you actually need a hook or a browser API. Each `'use client'` is a JS payload tax.
