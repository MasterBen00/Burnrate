# Burnrate Next.js and Stack Learning Guide

**Audience:** You know Vue 2 and how a browser SPA works, but you are new to this app's Next.js, React, TypeScript, and data stack.

**Goal:** Teach the mental model behind Burnrate well enough that you can read the code, debug issues, and know where to add features without guessing.

This guide is intentionally practical. It explains concepts through this app's actual files.

---

## 1. The App In One Sentence

Burnrate is a personal finance app built with:

- Next.js App Router for pages, server rendering, and server actions.
- React components for UI.
- TypeScript for type safety.
- Tailwind and shadcn/ui for styling and UI primitives.
- Drizzle ORM and Turso/libSQL for the main database.
- Dexie/IndexedDB for local offline cache and outbox writes.
- Zod as the source of truth for runtime validation and inferred TypeScript types.
- Zustand for tiny persisted client settings.
- Recharts for dashboard charts.
- React PDF for PDF exports.
- next-pwa for installable/offline shell behavior.
- Vitest for tests.

The most important product idea is:

> The app does not contain in-app AI. It creates structured exports that users paste into an external AI tool.

---

## 2. Vue 2 SPA vs This Next.js App

If you know Vue 2 SPAs, your mental model probably looks like this:

```txt
Browser loads index.html
  -> Vue mounts App
  -> Vue Router chooses a route
  -> Components fetch data from APIs
  -> Browser owns most rendering
```

Burnrate's Next.js App Router model is different:

```txt
Browser requests /dashboard
  -> Next.js runs server components on the server
  -> Server reads database directly
  -> Server sends rendered HTML + React Server Component payload
  -> Client components hydrate only where interactivity is needed
```

In a classic SPA, most components run in the browser.

In this app, components are server components by default. They run on the server unless the file starts with:

```tsx
'use client';
```

That single line is one of the biggest differences from Vue SPA work.

---

## 3. The Big Next.js Ideas Used Here

### 3.1 App Router

Next.js uses folders under `src/app/` to create routes.

Examples:

| URL | File |
|---|---|
| `/` | `src/app/page.tsx` |
| `/dashboard` | `src/app/dashboard/page.tsx` |
| `/accounts` | `src/app/accounts/page.tsx` |
| `/transactions` | `src/app/transactions/page.tsx` |
| `/transactions/[id]/edit` | `src/app/transactions/[id]/edit/page.tsx` |
| `/api/health` | `src/app/api/health/route.ts` |

Special filenames:

- `page.tsx` means "this route's page."
- `layout.tsx` wraps pages below it.
- `route.ts` creates an API route.
- `[id]` means a dynamic route segment.

Vue comparison:

- Vue Router defines routes in JS config.
- Next App Router defines routes with folders and files.

### 3.2 Root Layout

File:

```txt
src/app/layout.tsx
```

This wraps the whole app. It defines:

- `<html>`
- `<head>`
- `<body>`
- global providers/components
- metadata
- viewport settings

In Burnrate, root layout includes:

- `ThemeScript`
- `DevServiceWorkerCleanup`
- `ThemeSync`
- `SyncProvider`
- `FlushProvider`
- `OutboxBadge`
- `{children}`

Think of this as the app shell.

Vue comparison:

- Similar to `App.vue`, but it can run on the server and can directly import server code.

### 3.3 Server Components

In Next.js App Router, every component is a server component unless marked with `'use client'`.

Server components can:

- read from the database
- call server-only modules
- await promises directly
- render HTML before sending to the browser
- import other server components
- pass serializable props to client components

Server components cannot:

- use `useState`
- use `useEffect`
- access `window`
- access `localStorage`
- handle browser click events directly

Example:

```tsx
// src/app/page.tsx
export default async function HomePage() {
  const { firstAccountId, firstCategoryId } = await ensureDefaults();
  const [accounts, categories] = await Promise.all([
    listAccountsForSelector(),
    listCategoriesForSelector(),
  ]);

  return <QuickAddForm accounts={accounts} categories={categories} />;
}
```

This page runs on the server. It can load data before rendering.

### 3.4 Client Components

A client component starts with:

```tsx
'use client';
```

Client components can:

- use React hooks like `useState`, `useEffect`, `useTransition`
- read `localStorage`
- handle clicks/forms
- use browser-only libraries
- use Zustand
- use Dexie/IndexedDB

Example:

```tsx
// src/features/expenses/components/client/QuickAddForm.tsx
'use client';

export function QuickAddForm(...) {
  const [isPending, startTransition] = useTransition();
  // browser form behavior here
}
```

Vue comparison:

- Client components are closest to normal Vue components.
- But in this app, only interactive islands are client components.

### 3.5 Server Actions

Server actions are functions that run on the server but can be called from client components.

They live in files with:

```ts
'use server';
```

Example:

```ts
// src/features/expenses/actions.ts
'use server';

export async function updateTransaction(input: UpdateTransactionFullInput): Promise<Transaction> {
  // validate input
  // write to DB
  // revalidate pages
}
```

Vue SPA comparison:

- In Vue SPA you usually call `fetch('/api/transactions')`.
- In Next server actions, the framework wires the call for you.
- You import and call the function, but it still executes on the server.

Important boundary rule:

- Server actions should not be imported casually into deep client modules if it causes bundle issues.
- In this app, app-level providers receive some server actions from `layout.tsx` as props.

### 3.6 Dynamic Rendering

Some pages export:

```ts
export const dynamic = 'force-dynamic';
```

This tells Next:

> Do not statically prerender this page. Render it dynamically because it depends on live database data.

Examples:

- `src/app/page.tsx`
- `src/app/dashboard/page.tsx`

### 3.7 Metadata and Viewport

In `layout.tsx`:

```ts
export const metadata: Metadata = { ... };
export const viewport: Viewport = { ... };
```

These replace manual `<title>`, manifest links, icons, and viewport meta tags.

---

## 4. React Concepts You Need Here

### 4.1 JSX / TSX

React components return JSX:

```tsx
return (
  <main>
    <h1>Quick add</h1>
  </main>
);
```

With TypeScript, React files use `.tsx`.

### 4.2 Props

Props are like Vue props:

```tsx
export function QuickAddForm({
  accounts,
  categories,
}: Props) {
  ...
}
```

The `Props` type defines what must be passed.

### 4.3 Hooks

React hooks are functions that give components behavior.

Common hooks in this app:

- `useState` - local component state
- `useEffect` - run code after render in browser
- `useMemo` - memoize computed values
- `useTransition` - mark async UI updates as pending
- `useCallback` - memoize functions

Vue comparison:

- `useState` is roughly like `data`.
- `useMemo` is roughly like computed.
- `useEffect` is somewhat like `mounted` plus watchers, but not exactly.

### 4.4 Suspense

`Suspense` lets React show fallback UI while something loads.

Example:

```tsx
<Suspense fallback={<p>Loading...</p>}>
  <RecentTransactions />
</Suspense>
```

In this app, server components can be suspended while data loads.

### 4.5 Hydration

Hydration means:

1. Server sends HTML.
2. Browser loads JS.
3. React attaches event handlers and state to that HTML.

If something only exists in the browser, it must be in a client component.

---

## 5. The Folder Architecture

Burnrate follows this layer direction:

```txt
app/
  -> features/
       -> core/
```

The lower layers must not import upward.

### 5.1 `src/app`

Owns:

- routes
- layouts
- page shells
- route-level composition
- app-level providers

Examples:

- `src/app/page.tsx`
- `src/app/dashboard/page.tsx`
- `src/app/layout.tsx`

Should not own:

- business rules
- DB schema
- financial calculations

### 5.2 `src/features`

Owns feature slices.

Examples:

```txt
features/expenses/
features/accounts/
features/categories/
features/dashboard/
features/exports/
```

Each feature can contain:

- `dto.ts` - Zod schemas and input/output types
- `actions.ts` - server writes
- `queries.ts` - server reads
- `service.ts` - feature business logic
- `components/client` - interactive components
- `components/server` - server components
- `sync-actions.ts` - dump actions for Dexie cache

Vue comparison:

- This is like organizing by domain modules instead of by only `components/`, `store/`, `views/`.

### 5.3 `src/core`

Owns shared low-level logic:

- database schema/client
- domain schemas
- analytics
- exports
- Dexie offline cache
- money/date utilities
- app constants

Important:

`core` must not import from `features` or `app`.

---

## 6. TypeScript In This App

TypeScript adds types to JavaScript.

Example:

```ts
type Props = {
  accounts: QuickAddAccount[];
  categories: QuickAddCategory[];
};
```

This app uses strict TypeScript. That means TypeScript tries hard to catch unsafe code.

Important compiler rules from `docs/architecture/CONVENTIONS.md`:

- `strict: true`
- `noUncheckedIndexedAccess: true`
- `exactOptionalPropertyTypes: true`
- no `any`
- avoid `as` casts unless truly needed

### 6.1 Types From Zod

Burnrate's hard rule:

> Zod schemas are the source of truth.

Example:

```ts
export const TransactionSchema = z.object({
  id: z.string().min(1),
  kind: TransactionKindSchema,
  amount: z.number().int().positive(),
});

export type Transaction = z.infer<typeof TransactionSchema>;
```

This gives both:

- runtime validation
- TypeScript type

Do not create a separate manual transaction type.

---

## 7. Zod

Zod validates data at runtime.

TypeScript only exists at build time. It cannot protect you from bad database rows, browser input, or JSON payloads at runtime.

Zod does.

Example:

```ts
const parsed = CreateCategoryInputSchema.parse(input);
```

If `input` is invalid, Zod throws.

Where Zod lives:

- `src/core/domain/*.ts` for domain entities
- `src/features/*/dto.ts` for feature inputs and DTOs

Common Zod methods:

- `z.string()`
- `z.number()`
- `z.enum([...])`
- `.nullable()`
- `.optional()`
- `.min()`
- `.max()`
- `.refine()`
- `.superRefine()`
- `.parse()`
- `.safeParse()`

In Burnrate:

- form inputs use Zod
- server actions parse inputs with Zod
- DB rows are parsed with Zod
- export JSON round-trips through Zod tests

---

## 8. Database: Turso, libSQL, Drizzle

### 8.1 Turso / libSQL

Turso is a hosted libSQL database. libSQL is SQLite-like.

In local development, the app can use a local database file:

```txt
dev.db
```

In production, it uses Turso via:

- `TURSO_DATABASE_URL`
- `TURSO_AUTH_TOKEN`

### 8.2 Drizzle ORM

Drizzle is the SQL layer.

Schema file:

```txt
src/core/db/schema.ts
```

DB client:

```txt
src/core/db/client.ts
```

Seed defaults:

```txt
src/core/db/seed.ts
```

Drizzle lets you write typed SQL-like code:

```ts
await db.select().from(transactions);
```

```ts
await db.insert(categories).values(row);
```

```ts
await db.update(categories).set(...).where(eq(categories.id, id));
```

Important project rule:

> Do not wrap Drizzle in generic repositories.

Drizzle is already the abstraction.

### 8.3 Migrations

Scripts:

```bash
npm run db:generate
npm run db:migrate
npm run db:studio
```

Meaning:

- `db:generate` creates migration files from schema changes.
- `db:migrate` applies migrations.
- `db:studio` opens a DB browser UI.

---

## 9. Server Reads And Writes

This app separates reads/writes by file type.

### 9.1 Queries

Queries read from the database.

Examples:

```txt
src/features/accounts/queries.ts
src/features/categories/queries.ts
src/features/expenses/queries.ts
src/features/dashboard/queries.ts
```

Queries are server-side.

They can import:

- Drizzle DB
- schema
- core/domain Zod schemas

They should not be imported into client components.

### 9.2 Actions

Actions write to the database.

Examples:

```txt
src/features/expenses/actions.ts
src/features/accounts/actions.ts
src/features/categories/actions.ts
src/features/exports/actions.ts
```

They use:

```ts
'use server';
```

After writes, they often call:

```ts
revalidatePath('/some-route');
```

This tells Next to refresh cached/server-rendered route data.

---

## 10. Forms: React Hook Form + Zod

Burnrate uses:

- `react-hook-form`
- `@hookform/resolvers/zod`

Example:

```ts
const {
  register,
  handleSubmit,
  formState: { errors },
} = useForm<FormValues>({
  resolver: zodResolver(FormSchema),
  defaultValues: ...
});
```

### 10.1 What React Hook Form Does

It manages:

- input values
- form submission
- validation errors
- form state

### 10.2 What Zod Resolver Does

It connects a Zod schema to the form.

So this:

```ts
amount: z.string().min(1).refine(...)
```

automatically becomes form validation.

### 10.3 Example In Burnrate

File:

```txt
src/features/expenses/components/client/QuickAddForm.tsx
```

This form:

- validates transaction kind
- validates amount
- requires category for expense/income
- requires destination account for transfer
- blocks transfer to same account
- writes through the offline outbox

---

## 11. Styling: Tailwind, shadcn/ui, Radix

### 11.1 Tailwind CSS

Tailwind uses utility classes:

```tsx
<main className="container mx-auto max-w-2xl px-6 py-10">
```

Instead of writing:

```css
.main {
  max-width: ...
}
```

You compose styles directly in `className`.

### 11.2 Design Tokens

Global CSS:

```txt
src/app/globals.css
```

This defines variables like:

- `--background`
- `--foreground`
- `--border`
- `--accent`

Tailwind config maps these to classes.

### 11.3 shadcn/ui

shadcn/ui is not a normal installed component library. It gives you component files in your repo.

Burnrate has primitives in:

```txt
src/components/ui/
```

Examples:

- `Button`
- `Input`
- `Label`
- `Select`
- `Card`

These are used like:

```tsx
import { Button } from '@/components/ui/button';
```

### 11.4 Radix UI

Radix provides accessible primitive behavior behind many shadcn components.

Examples:

- dialogs
- dropdowns
- selects
- popovers
- tabs
- tooltips

Radix handles keyboard/focus/accessibility details.

### 11.5 lucide-react

Icons come from Lucide.

Example:

```tsx
import { Pencil } from 'lucide-react';
```

Burnrate category icons are stored as Lucide icon names.

Relevant files:

- `src/features/categories/labels.ts`
- `src/features/categories/components/client/CategoryIcon.tsx`

---

## 12. Client State: Zustand

Zustand is a small state store.

Burnrate uses it for settings:

```txt
src/core/config/settings-store.ts
```

Settings include:

- currency
- timezone
- default account
- theme

The store uses `persist`, so it saves to localStorage.

Example usage:

```ts
const defaultAccountId = useSettingsStore((s) => s.defaultAccountId);
```

Vue comparison:

- Zustand is like a tiny Vuex/Pinia store.
- But this app uses it only for client preferences, not canonical financial data.

Important:

> Transactions, balances, and analytics are not stored as global Zustand authority.

Financial truth comes from transactions.

---

## 13. Offline Reads/Writes: Dexie and IndexedDB

### 13.1 IndexedDB

IndexedDB is a browser database.

It persists locally and can work offline.

### 13.2 Dexie

Dexie is a friendly wrapper around IndexedDB.

Burnrate Dexie DB:

```txt
src/core/dexie/db.ts
```

Tables:

- `transactions`
- `accounts`
- `categories`
- `tags`
- `transaction_tags`
- `outbox`
- `meta`

### 13.3 Read Cache

Sync code:

```txt
src/core/dexie/sync.ts
```

App provider:

```txt
src/app/_components/SyncProvider.tsx
```

Server dump actions:

```txt
src/features/expenses/sync-actions.ts
src/features/accounts/sync-actions.ts
src/features/categories/sync-actions.ts
```

Flow:

```txt
Server DB
  -> dump server actions
  -> SyncProvider
  -> Dexie tables
  -> live query hooks
```

### 13.4 Offline Writes / Outbox

Offline write files:

```txt
src/features/expenses/offline.ts
src/core/dexie/outbox.ts
src/core/dexie/flusher.ts
src/app/_components/FlushProvider.tsx
```

Flow:

```txt
User submits transaction
  -> optimistic write to Dexie
  -> queue outbox row
  -> FlushProvider tries to send to server
  -> server action writes canonical DB
  -> sync cache invalidates
```

The outbox is important because browser/network failures should not lose transactions.

### 13.5 Live Queries

Dexie React hooks:

```txt
src/core/dexie/hooks/useTransactions.ts
src/core/dexie/hooks/useAccounts.ts
src/core/dexie/hooks/useCategories.ts
```

They let client components react to IndexedDB changes.

---

## 14. PWA: next-pwa and Workbox

PWA means the app can behave more like an installable app.

Burnrate uses:

```txt
@ducanh2912/next-pwa
```

Config:

```txt
next.config.ts
```

Generated files:

```txt
public/sw.js
public/workbox-*.js
```

### 14.1 Important Dev Detail

PWA service workers can cache old JS chunks.

If you run production builds locally and then switch back to dev, an old service worker can try to load deleted chunks and crash refresh with errors like:

```txt
Cannot read properties of undefined (reading 'call')
bad-precaching-response
/_next/static/chunks/... 404
```

Burnrate has a development-only cleanup component:

```txt
src/app/_components/DevServiceWorkerCleanup.tsx
```

It unregisters stale localhost service workers and clears Workbox caches in development only.

Production PWA behavior remains intact.

---

## 15. Charts: Recharts

Dashboard charts use Recharts.

Files:

```txt
src/features/dashboard/components/client/CashflowChart.tsx
src/features/dashboard/components/client/CategoryDonut.tsx
src/features/dashboard/components/client/DashboardCharts.tsx
```

Recharts is browser-heavy, so Burnrate dynamically loads chart components:

```ts
const CashflowChart = dynamic(() => import(...), { ssr: false });
```

This keeps `/dashboard` first-load smaller.

Current build result:

```txt
/dashboard 3 kB - 119 kB First Load JS
```

Before dynamic chart splitting it was about 229 kB.

---

## 16. Exports and "AI-Ready" Output

Exports are the marquee feature.

Important folders:

```txt
src/core/exports/
src/core/ai/
src/features/exports/
src/app/exports/page.tsx
```

### 16.1 Export Boundary Rule

Hard rule:

> `core/exports/**` may not import from `features/**` or `app/**`.

Why?

Exports must derive from domain data and analyzers, not UI state.

### 16.2 Export Flow

```txt
/exports page
  -> ExportForm client component
  -> generateExport server action
  -> load DB rows
  -> Zod parse rows
  -> runRangeExporter
  -> buildAnalysisBundle
  -> formatter
  -> ExportArtifact
  -> ExportPreview
```

### 16.3 AnalysisBundle

File:

```txt
src/core/exports/analyzers/analysisBundle.ts
```

This gathers:

- current dashboard metrics
- prior period comparison
- account snapshots
- raw transactions
- source hash
- metadata

### 16.4 Formatters

Files:

```txt
src/core/exports/formatters/markdown.ts
src/core/exports/formatters/json.ts
src/core/exports/formatters/csv.ts
src/core/exports/formatters/pdf.tsx
```

Supported formats:

- Markdown
- JSON
- CSV
- PDF full report
- PDF summary

### 16.5 React PDF

PDF components:

```txt
src/core/exports/pdf/ReportDocument.tsx
src/core/exports/pdf/SummaryDocument.tsx
src/core/exports/pdf/styles.ts
```

They use `@react-pdf/renderer`, not browser HTML/CSS.

PDF output is base64-encoded in `ExportArtifact.content` so it can cross the server-action boundary.

---

## 17. Analytics

Analytics are pure functions.

Files:

```txt
src/core/analytics/metrics/
src/core/analytics/pipelines/dashboardPipeline.ts
```

Examples:

- burn rate
- balance
- runway
- savings rate
- discretionary ratio
- cashflow
- top transactions
- category breakdown

Pure function means:

- no DB calls
- no network
- no browser
- no `Date.now()`
- no random values
- same input gives same output

This makes tests easier and exports deterministic.

---

## 18. Money and Dates

### 18.1 Money

File:

```txt
src/core/lib/money.ts
```

Rule:

> Money is stored as integer minor units.

Examples:

- BDT 1420.00 is stored as `142000`
- USD 19.99 is stored as `1999`

Why?

Floating-point money causes bugs.

Helpers:

- `toMinorUnits`
- `toMajorUnits`
- `formatMoneyDisplay`
- `formatMoneyExport`
- `formatDelta`

### 18.2 Dates

File:

```txt
src/core/lib/dates.ts
```

Rule:

> Store timestamps as ISO 8601 UTC strings.

Helpers:

- `nowIso`
- `startOfDayIso`
- `endOfDayIso`
- `addDaysIso`
- `diffInDays`
- `formatDateOnly`

Avoid raw date math in feature code when helper exists.

---

## 19. Testing: Vitest

Test command:

```bash
npm run test
```

or:

```bash
npx vitest run
```

Test files usually end with:

```txt
.test.ts
```

Examples:

```txt
src/core/analytics/metrics/__tests__/burnRate.test.ts
src/core/exports/formatters/__tests__/markdown.test.ts
src/features/expenses/offline.test.ts
```

What gets tested heavily:

- pure analytics functions
- export formatters
- offline outbox behavior
- deterministic output

What is not heavily unit-tested:

- trivial UI layout
- third-party library behavior

---

## 20. Build, Dev, Start, Lint

Scripts from `package.json`:

```bash
npm run dev
npm run build
npm run start
npm run lint
npm run typecheck
npm run test
```

Meaning:

### `npm run dev`

Starts Next dev server.

Use while developing.

### `npm run build`

Creates production build.

This catches:

- server/client boundary issues
- TypeScript issues
- Next route build issues
- PWA generation issues

### `npm run start`

Runs the production build.

Only works after `npm run build`.

### `npm run typecheck`

Runs TypeScript without emitting files:

```bash
tsc --noEmit
```

### `npm run lint`

Runs Next lint.

### `npm run test`

Runs Vitest tests.

---

## 21. The Most Important Burnrate Rules

### Rule 1: Zod Is The Source Of Truth

Do not create hand-written parallel types for domain data.

Good:

```ts
export type Transaction = z.infer<typeof TransactionSchema>;
```

Bad:

```ts
type Transaction = {
  id: string;
  amount: number;
  ...
};
```

### Rule 2: No UI To Export Coupling

Exports must not depend on UI components.

Good:

```txt
core/exports -> core/domain + core/analytics
```

Bad:

```txt
core/exports -> features/exports/components
```

### Rule 3: Everything Important Is Reconstructable From Transactions

Balances, burn rate, runway, and debt remaining are derived.

Stored aggregates are caches, not truth.

---

## 22. How A Transaction Is Created

This is the most important app flow.

```txt
src/app/page.tsx
  -> loads accounts/categories on server
  -> renders QuickAddForm

QuickAddForm
  -> validates browser form with React Hook Form + Zod
  -> converts amount to minor units
  -> calls enqueueCreate

features/expenses/offline.ts
  -> writes optimistic transaction to Dexie
  -> queues outbox row

FlushProvider
  -> periodically calls flush
  -> sends outbox row to server action

features/expenses/actions.ts
  -> writes to Drizzle/Turso
  -> revalidates routes

SyncProvider / Dexie sync
  -> refreshes local cache
```

This is not a simple SPA `POST /api` pattern. It is an offline-first write path.

---

## 23. How The Dashboard Loads

```txt
src/app/dashboard/page.tsx
  -> server component
  -> parse URL period
  -> loadDashboard(range)
  -> render server KPI/list components
  -> render chart islands

DashboardCharts.tsx
  -> dynamically imports Recharts components on client
```

The dashboard shell and metrics are server-rendered.

The charts hydrate separately in the browser.

---

## 24. How Settings Work

Files:

```txt
src/app/settings/page.tsx
src/app/settings/_components/SettingsForm.tsx
src/core/config/settings-store.ts
src/app/_components/ThemeScript.tsx
src/app/_components/ThemeSync.tsx
```

Settings are client preferences stored in localStorage via Zustand.

They are not stored in Turso.

Important behavior:

- Theme is applied before hydration by `ThemeScript`.
- Theme changes at runtime through `ThemeSync`.
- Default account is read by `QuickAddForm`.

---

## 25. How Exports Work

```txt
src/app/exports/page.tsx
  -> renders ExportsClient

ExportsClient
  -> holds current artifact state

ExportForm
  -> user chooses range/format/model/intent
  -> calls generateExport

features/exports/actions.ts
  -> loads all DB data
  -> parses rows with Zod
  -> calls runRangeExporter

core/exports/exporters/RangeExporter.ts
  -> builds AnalysisBundle
  -> dispatches formatter

ExportPreview
  -> text preview for Markdown/JSON/CSV
  -> download card for PDFs
```

Formats:

- Markdown and JSON are AI-bound.
- CSV and PDF are not AI-bound, so token estimate is `0`.

---

## 26. Server/Client Boundary Mistakes To Avoid

This app has both server and browser code. Mixing them incorrectly causes confusing errors.

### Do Not Import Server DB Code Into Client Components

Bad:

```tsx
'use client';
import { db } from '@/core/db/client';
```

Why bad:

- Browser cannot connect directly to server DB.
- Next build may fail or runtime may crash.

### Do Not Import Dexie Into Server Components

Bad:

```tsx
import { db } from '@/core/dexie/db';
```

inside a server component.

Why bad:

- Dexie needs IndexedDB, which only exists in the browser.

### Be Careful With Server Actions In Client Components

Server actions can be called from clients, but app-level provider patterns can create tricky bundling issues.

Burnrate now passes provider server actions from `layout.tsx` into:

- `SyncProvider`
- `FlushProvider`

This keeps the boundary explicit.

---

## 27. Aliases and Imports

The project uses alias:

```txt
@/* -> src/*
```

So:

```ts
import { Button } from '@/components/ui/button';
```

means:

```txt
src/components/ui/button
```

Prefer this over deep relative imports like:

```ts
../../../components/ui/button
```

---

## 28. Environment Variables

Local example:

```txt
.env.example
.env.local
```

Production needs:

```txt
TURSO_DATABASE_URL
TURSO_AUTH_TOKEN
```

Do not commit real secrets.

---

## 29. Deployment Mental Model

Production deployment target:

- Vercel for Next.js app
- Turso for DB

Flow:

```txt
push code
  -> Vercel builds Next app
  -> Next server code runs on Vercel
  -> server actions/query code talks to Turso
  -> browser gets HTML/JS
  -> Dexie caches local data
```

Pre-deploy checklist:

```bash
npm run typecheck
npm run lint
npm run test
npm run build
```

Then deploy and smoke test routes.

---

## 30. Common Debugging Patterns

### 30.1 "Cannot read properties of undefined (reading 'call')" On Refresh

Often means:

- stale service worker cache
- old Workbox precache manifest
- browser trying to load deleted Next chunks

Check console for:

```txt
bad-precaching-response
/_next/static/chunks/... 404
```

Fix:

- hard refresh
- unregister service worker in DevTools
- clear site data
- Burnrate also has `DevServiceWorkerCleanup` in development

### 30.2 Server/Client Import Error

If you see build/runtime errors around importing a module:

Ask:

- Does this file use `'use client'`?
- Is it importing server-only code?
- Is a server component importing browser-only code?
- Does the module use `window`, `document`, `localStorage`, or IndexedDB?

### 30.3 Hydration Error

Usually means server-rendered HTML differs from client-rendered HTML.

Common causes:

- reading current time in render
- reading localStorage during render
- random values during render
- different theme before/after hydration

Burnrate avoids this with `ThemeScript`.

### 30.4 Type Error From Zod Optional/Nullable

Remember:

```ts
optional means property may be missing
nullable means property exists but may be null
```

This app uses both carefully.

---

## 31. How To Add A New Feature Safely

Use this path:

1. Read `docs/SESSION_START.md`.
2. Read current state and tasks.
3. Find the relevant feature spec.
4. Identify the layer:
   - route shell -> `app`
   - feature UI/action/query -> `features`
   - shared/pure logic -> `core`
5. Add/update Zod schema first if data shape changes.
6. Add server query/action if DB read/write is needed.
7. Add client component only where interactivity is needed.
8. Add tests for pure logic.
9. Run:

```bash
npm run typecheck
npm run lint
npm run test
npm run build
```

10. Update docs before committing.

---

## 32. Where To Look For Specific Things

### Routes

```txt
src/app
```

### Transaction form

```txt
src/features/expenses/components/client/QuickAddForm.tsx
```

### Transaction server writes

```txt
src/features/expenses/actions.ts
```

### Accounts

```txt
src/features/accounts
```

### Categories

```txt
src/features/categories
```

### Dashboard

```txt
src/features/dashboard
src/core/analytics
```

### Exports

```txt
src/features/exports
src/core/exports
src/core/ai
```

### Database

```txt
src/core/db
drizzle/
```

### Offline cache/outbox

```txt
src/core/dexie
```

### Settings

```txt
src/core/config/settings-store.ts
src/app/settings
```

### Styling

```txt
src/app/globals.css
tailwind.config.ts
src/components/ui
```

### Tests

```txt
*.test.ts
```

---

## 33. Glossary

### App Router

Next.js routing system based on files and folders under `src/app`.

### Server Component

React component that runs on the server.

### Client Component

React component that runs in the browser. Marked with `'use client'`.

### Server Action

Server function callable from client components. Marked with `'use server'`.

### Hydration

Browser process where React attaches interactivity to server-rendered HTML.

### RSC

React Server Components. The system that lets server components render and stream data to the browser.

### DTO

Data Transfer Object. In this app, usually Zod-defined input/output shapes in `features/*/dto.ts`.

### ORM

Object Relational Mapper. Drizzle is the ORM here.

### IndexedDB

Browser database.

### Dexie

Wrapper library around IndexedDB.

### Outbox

Local queue of writes waiting to be sent to the server.

### PWA

Progressive Web App. Installable/offline-capable web app behavior.

### Workbox

Library used by PWA tooling to generate service worker caching behavior.

### Revalidation

Next.js process of refreshing cached route/server data after mutations.

---

## 34. The Core Mental Model To Keep

If you remember only one thing, remember this:

```txt
Server components load and render data.
Client components handle interaction.
Server actions mutate canonical DB state.
Dexie keeps a local mirror and offline outbox.
Core analytics/exports are pure and deterministic.
Zod schemas define the data contract.
```

That is Burnrate's backbone.

