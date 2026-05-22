# Testing Philosophy

We test what regresses silently. We don't test what fails obviously.

---

## What we always test

### Pure functions (analyzers, formatters, summarizers, services)

- All of `core/exports/analyzers/`, `core/exports/formatters/`, `core/exports/prompt-builders/`, `core/ai/summarizers/`, `core/ai/chunking.ts`, `core/analytics/metrics/`, `core/analytics/pipelines/`, and every `features/<feature>/service.ts`.
- Unit tests with fixture inputs in `tests/fixtures/`.
- For analyzers and formatters: **byte-equal snapshot tests** asserting determinism.

### Domain Zod schemas

- For every schema in `core/domain/`, a test that valid examples parse and known-invalid examples fail.

### Money / dates utilities

- `core/lib/money.ts` and `core/lib/dates.ts` — every edge case (zero, negative, very large, DST transitions, leap year).

## What we sometimes test

### Server actions

- A handful of integration tests against a test Turso DB (or libsql in-memory for fast tests).
- Each action: success path, validation failure, infra failure with proper error type.
- One end-to-end smoke per feature is enough; don't aim for full coverage.

### Critical UI flows

- One Playwright smoke test for quick-add (Phase 2 when worth the cost).
- One Playwright smoke test for export generation (Phase 2).

## What we rarely test

- Trivial getter/setter UI components.
- Tailwind class assignment.
- Storybook-style component states (not worth the maintenance).

## Tooling

- **Vitest** for unit tests. Fast, ESM-native, Vite-aligned.
- **@testing-library/react** if we need UI snapshot tests (don't reach for it unless necessary).
- **Playwright** for end-to-end (Phase 2+).
- Snapshot tests for export determinism live next to the formatter:

```
src/core/exports/formatters/__tests__/markdown.test.ts
```

## Export validation strategy

The most important tests in the project.

1. **Snapshot test per fixture × per format × per intent.** Each combination produces a byte-equal output across runs.
2. **Schema validation test:** every JSON export validates against the export schema in `core/domain/`.
3. **Token-budget test:** for each model target, the generated export fits within the soft limit on the medium fixture.
4. **Manual paste test (not automated, but mandatory before shipping a format change):** paste the medium fixture's export into Claude / GPT / Gemini and confirm useful analysis comes back.

## Analytics validation strategy

1. **Round-trip test:** compute metric from a fixture, hand-verify the number, lock it in a snapshot.
2. **Consistency test:** dashboard pipeline and export pipeline must produce identical metrics for the same input range.
3. **Edge cases:** zero data, single transaction, all-income, all-expense, DST-crossing range, leap-year range.

## Fixtures (`tests/fixtures/`)

See `docs/testing/FIXTURES.md`. Generated with a fixed seed for determinism. Categories of fixtures:

- `tiny.json` — ~5 transactions, edge cases.
- `realistic-month.json` — ~80 transactions, normal month.
- `realistic-year.json` — ~1000 transactions, full year.
- `with-recurring.json` — patterns the recurring detector should catch.
- `with-anomalies.json` — outliers the anomaly detector should flag.

## Coverage

We do **not** chase coverage percentages. Pure functions in `core/` should reach 90%+ naturally. UI coverage is whatever falls out of writing the tests above.

## Running tests

```
pnpm test              # vitest run, all
pnpm test --watch      # local dev
pnpm test:export       # only export pipeline tests
pnpm test:analytics    # only analytics tests
pnpm test:e2e          # Playwright (Phase 2)
```

## Anti-patterns

- ❌ Testing implementation details ("calls fn X with arg Y").
- ❌ Mocking the database in service tests when we can use a test Turso DB.
- ❌ Snapshot tests for output that's expected to change frequently (UI text).
- ❌ Flaky tests left in CI. Quarantine immediately, fix or delete within the session.
