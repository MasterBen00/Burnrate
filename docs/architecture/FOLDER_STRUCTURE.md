# Folder Structure

```
burnrate/
├── CLAUDE.md                       Bootstrap loader for AI sessions
├── docs/                           AI memory + project documentation
│   └── ...                         (this folder)
├── public/                         Static assets, PWA manifest, icons
├── drizzle/                        Generated migration files (drizzle-kit output)
├── src/
│   ├── app/                        Next.js App Router routes
│   │   ├── layout.tsx              Root layout (fonts, theme provider)
│   │   ├── page.tsx                Dashboard (server component shell)
│   │   ├── globals.css             Tailwind directives + design tokens
│   │   └── api/                    Route handlers (kept minimal)
│   │       └── health/route.ts     DB connectivity probe
│   ├── features/                   Vertical feature slices
│   │   ├── _README.md              Slice anatomy
│   │   ├── expenses/               Feature 001
│   │   ├── accounts/               Feature 002
│   │   ├── categories/             Feature 003
│   │   ├── dashboard/              Feature 004
│   │   └── exports/                Feature 005
│   ├── core/                       Cross-cutting concerns (the spine)
│   │   ├── db/                     Drizzle schema + Turso client
│   │   ├── dexie/                  IndexedDB mirror + outbox
│   │   ├── sync/                   Outbox flusher (Phase 2)
│   │   ├── ai/                     First-class AI subsystem
│   │   │   ├── prompts/            Prompt templates (markdown files)
│   │   │   ├── summarizers/        Entity → compact text
│   │   │   ├── token-budget.ts     Model-aware token budgets
│   │   │   ├── chunking.ts         Deterministic chunkers
│   │   │   └── context-formatter.ts Final LLM-ready bundle assembly
│   │   ├── exports/                Export pipeline (the differentiator)
│   │   │   ├── analyzers/          Pure analysis functions
│   │   │   ├── prompt-builders/    Compose analyzer output → prompts
│   │   │   ├── formatters/         Markdown, JSON, CSV writers
│   │   │   ├── exporters/          Orchestrators (per export type)
│   │   │   └── pdf/                React PDF (Phase 2)
│   │   ├── analytics/              Metrics + pipelines
│   │   │   ├── metrics/            burn, runway, volatility, concentration
│   │   │   └── pipelines/          Composable metric pipelines
│   │   ├── config/                 Feature flags, limits, thresholds, constants
│   │   ├── domain/                 Zod entities (Transaction, Account, Category)
│   │   ├── lib/                    Money, dates, formatters
│   │   ├── types/                  Branded IDs, utility types, contracts
│   │   └── instrumentation/        Timing hooks (no vendor)
│   └── components/                 Shared UI primitives
│       └── ui/                     shadcn/ui components
├── tests/                          Test setup (Vitest config, test fixtures)
├── .env.example
├── .eslintrc.cjs
├── .gitignore
├── package.json
├── tsconfig.json
├── next.config.ts
├── tailwind.config.ts
├── drizzle.config.ts
└── components.json                 shadcn config
```

## How to decide where a file goes

- **Is it Next.js routing or page-level?** → `src/app/`
- **Is it logic specific to one feature, used by no other?** → `src/features/<feature>/`
- **Is it logic used by ≥2 features OR a cross-cutting concern (DB, sync, exports, analytics)?** → `src/core/<area>/`
- **Is it a shared UI primitive used across features?** → `src/components/ui/`
- **Is it a test fixture?** → `tests/fixtures/`

If you can't decide, default to keeping it in `src/features/<feature>/`. Promote to `src/core/` only when the second consumer appears. **Premature promotion is worse than duplication.**
