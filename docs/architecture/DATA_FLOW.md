# Data Flow — Lifecycles

Concrete sequences for the major operations.

---

## 1. Transaction lifecycle (create)

```
[user]                [Zustand]             [Dexie]            [server action]        [Turso]
  │                      │                    │                      │                    │
  │ submit form ────────▶│                    │                      │                    │
  │                      │ optimistic add     │                      │                    │
  │                      │ (tempId, pending)  │                      │                    │
  │                      │                    │                      │                    │
  │                      │── createTx(p) ────────────────────────────▶│ validate (Zod)    │
  │                      │                    │                      │── insert ─────────▶│
  │                      │                    │                      │◀── row ───────────│
  │                      │◀── row ──────────────────────────────────│                    │
  │                      │ reconcile          │                      │                    │
  │                      │ (replace tempId)   │                      │                    │
  │                      │── upsert ─────────▶│                      │                    │
  │                      │                    │ (status: synced)     │                    │
  │ ◀── toast: saved     │                    │                      │                    │
```

**Error path:** server action throws → Zustand removes optimistic row → toast: "Failed, retry?" → user retries from form.

## 2. Transaction lifecycle (read, dashboard load)

```
[browser]            [RSC]                [Turso]           [client island]      [Dexie]    [Zustand]
   │                   │                     │                    │                 │           │
   │ navigate /dash ──▶│                     │                    │                 │           │
   │                   │ queries.txInRange ─▶│                    │                 │           │
   │                   │◀── rows ────────────│                    │                 │           │
   │ ◀── HTML+RSC payload                    │                    │                 │           │
   │                                                              │                 │           │
   │ hydrate ────────────────────────────────────────────────────▶│                 │           │
   │                                                              │── bulkUpsert ──▶│           │
   │                                                              │                 │           │
   │                                                              │── setRange ────────────────▶│
   │                                                              │                             │ (renders chart islands)
```

## 3. Export generation lifecycle

```
[user]            [client export UI]      [server action]         [pipeline]                                [client]
  │                    │                       │                       │                                       │
  │ pick range,        │                       │                       │                                       │
  │ format, model ────▶│                       │                       │                                       │
  │                    │── generateExport ────▶│                       │                                       │
  │                    │                       │ load Tx[] ──────────▶ │                                       │
  │                    │                       │                       │ analyzers (parallel, pure)            │
  │                    │                       │                       │   recurring, anomaly, waste, runway,  │
  │                    │                       │                       │   concentration, volatility, behavior │
  │                    │                       │                       │ → AnalysisBundle                      │
  │                    │                       │                       │ summarizers → compact text            │
  │                    │                       │                       │ prompt-builder picks template         │
  │                    │                       │                       │ formatter writes Markdown/JSON        │
  │                    │                       │                       │ token-aware truncation                │
  │                    │                       │ ◀── ExportArtifact ───│                                       │
  │                    │ ◀── artifact ─────────│                                                               │
  │                    │                                                                                       │
  │ ◀─ download / copy ─                                                                                       │
```

Notes:
- Analyzers run in parallel using `Promise.all`. They are pure, so concurrency is safe and fast.
- Token-aware truncation collapses sections in this order: raw transactions → top-N → cashflow → behavior. Never collapses: TL;DR, metrics, anomalies.
- The artifact is stored briefly in memory; not persisted. PDF in Phase 2 may stream as `/api/export/pdf` route handler.

## 4. Outbox lifecycle (Phase 2)

```
[mutation]   [outbox table]            [sync engine]                   [server]
    │              │                         │                              │
    │── enqueue ──▶│                         │                              │
    │              │                         │                              │
    │              │ (online?) ◀─────────────│                              │
    │              │── peek next ───────────▶│                              │
    │              │                         │── apply mutation ───────────▶│
    │              │                         │ ◀── ok / error ──────────────│
    │              │                         │                              │
    │              │ (ok) ◀─ delete ─────────│                              │
    │              │ (err, attempts<5) ◀─ requeue with backoff ─────────────│
    │              │ (err, attempts=5) ◀─ park, surface to user ────────────│
```

Configurable in `core/config/limits.ts`: max attempts, base backoff (default 1s), max backoff (default 60s).

## 5. Failure scenarios → see `ERROR_HANDLING.md`
