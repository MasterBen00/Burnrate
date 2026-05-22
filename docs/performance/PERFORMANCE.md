# Performance Strategy

How we keep Burnrate fast.

---

## Targets (also in `BUDGETS.md`)

- Time-to-interactive on mid-range mobile, 4G, cold: **<2s**.
- Time-to-interactive on warm reload (Dexie cache populated): **<800ms**.
- Quick-add submit perceived latency: **<100ms** (optimistic).
- Export generation, 1 month of data: **<2s** server.
- Transaction list, 500 rows: **<300ms** to first paint.

## Strategies

### Bundle

- Default to server components. Each `'use client'` is a tax.
- Lazy-load Recharts and React PDF behind dynamic import. Chart route only loads when the dashboard is visited.
- Split feature bundles via route boundaries — Next.js handles this automatically with the App Router.
- Tree-shake icons: import individual Lucide icons, not the index barrel.
- Use shadcn's "copy what you need" model; we don't ship unused primitives.

### Server rendering

- Initial dashboard is server-rendered with data, not just HTML shell. The first paint already includes meaningful numbers.
- Use Next.js cache directives carefully: revalidate on user action, not on a timer.

### Charts

- Recharts only on routes that show charts.
- Throttle re-renders: charts read from Zustand selectors, not the whole store.
- Aspect ratio fixed at the wrapper level to avoid layout shift.
- Animations on mount only, not on data change.

### IndexedDB

- Bulk-upsert returned RSC data into Dexie once per page load, not row-by-row.
- Use compound indexes for the dominant queries (see `DEXIE_SCHEMA.md`).
- Never query Dexie inside a render. Use a hook (`useLiveQuery` from dexie-react-hooks) which subscribes and re-renders on change.

### Virtualization

- Transaction list >100 rows → virtualized with `@tanstack/react-virtual` (or React's `useDeferredValue` for smaller lists).
- Category tree: not virtualized (assume <200 nodes).

### Caching

- RSC data caching: rely on Next.js Cache (`unstable_cache` where applicable) keyed by `range + userId + filters`.
- Dexie acts as the client-side cache. After first load, subsequent navigations skip the network unless explicitly revalidated.
- Service worker (PWA, Phase 2) caches static assets and the app shell. Data fetches go through the network (no stale finance data).

### Database

- Indexes per `SCHEMA.md` cover the dominant access patterns.
- Avoid `SELECT *` in queries that don't need every column (Drizzle's `.select()` lets us project).
- Batch reads in the export pipeline: one query for `transactionsInRange`, one for `accounts`, one for `categories`, then everything else is pure.

### Image and asset

- Next/Image for any user-uploaded receipt thumbnails (Phase 3).
- PWA icons hand-optimized (manual SVG → PNG export).
- Fonts via `next/font` for zero-FOUT.

## Profiling

- Lighthouse CI on every PR (Phase 2 — add when CI matures).
- Vercel Analytics enabled in production.
- Custom timing hooks in `core/instrumentation/` log durations for: export generation, sync flush, analyzer pipeline. No vendor integration; just `performance.mark()` and a debug panel.

## Anti-patterns to avoid

- ❌ Fetching data in `useEffect` when RSC could fetch on the server.
- ❌ Re-rendering charts on every store change.
- ❌ Loading a feature's bundle on routes that don't use it.
- ❌ Premature memoization. Profile first.
- ❌ Heavy main-thread work during interaction. Push to Web Workers if a pipeline genuinely blocks the UI (Phase 2 if measured).
