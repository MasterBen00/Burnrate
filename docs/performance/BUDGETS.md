# Performance Budgets

Hard targets. If we miss them, we slow down to investigate, not feature-forward.

---

## Bundle sizes (gzip, after build)

| Route | Budget | Notes |
|---|---|---|
| Shared baseline (all pages) | 80 KB | React, Next.js runtime, Tailwind, shadcn primitives |
| `/` (Dashboard) | +50 KB | Recharts (~30 KB), dashboard pipeline |
| `/transactions` | +20 KB | Virtualized list lib |
| `/exports` | +15 KB | Formatter + prompt builder are pure TS, no runtime libs |
| `/exports` PDF route (Phase 2) | +60 KB | React PDF only loaded on PDF generation |
| Quick-add `/add` | +10 KB | React Hook Form + Zod resolver |

Total target for "first meaningful page": **<130 KB gzip**.

## Export generation

| Range | Target |
|---|---|
| 1 week | <500ms |
| 1 month | <2s |
| 1 quarter | <4s |
| 1 year | <8s (chunking may apply for token budget reasons before timing reasons) |

All targets server-side on Vercel free + Turso free.

## Dashboard render

| Stage | Target |
|---|---|
| RSC fetch (1 month of data) | <250ms |
| First contentful paint | <800ms (4G, cold) |
| Time to interactive | <2s (4G, cold) |
| Time to interactive | <800ms (warm) |
| Pipeline computation (in-memory) | <50ms for 1 month |

## Transaction list

| Rows | Target |
|---|---|
| 50 | <100ms render |
| 500 | <300ms with virtualization |
| 5000 | <500ms with virtualization (Phase 2; not a real user case yet) |

## IndexedDB

| Operation | Target |
|---|---|
| Read 100 transactions by index | <20ms |
| Bulk upsert 1000 rows | <100ms |
| Outbox flush single row | <50ms server round-trip excluded |

## Sync engine (Phase 2)

| Scenario | Target |
|---|---|
| Online idle → drained outbox notification | <500ms |
| Single mutation flush | <300ms round-trip on 4G |
| 50-row backlog drain | <30s (serial; not parallelized) |

## Memory

- Dexie storage usage at 1 year of data: <5 MB.
- Zustand store size: <500 KB per slice in JSON-serialized form.

## When budgets are missed

1. Investigate via the instrumentation hooks in `core/instrumentation/`.
2. If the regression is a known tradeoff (e.g., a new analyzer that demonstrably improves output quality), document it in an ADR and update this file.
3. Otherwise, stop the feature and fix the regression first.
