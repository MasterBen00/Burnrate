# Session Log

_Append-only. One line per session. Newest at the top._

```
YYYY-MM-DD - <task> - <one-sentence outcome>
```

---

- 2026-05-24 - Session 21 auth planning pivot - Docs now mark F008 multi-user/auth as the next build step, with Better Auth ADR 0009 and ownership rules surfaced in bootstrap/architecture docs.
- 2026-05-24 - F008 task breakdown - Multi-user/auth spec now has F008-01 through F008-29 implementation chunks for one-by-one execution.
- 2026-05-24 - F008-01 dependency/env scaffold - Installed Better Auth and Resend, upgraded Drizzle tooling for adapter compatibility, added server-only auth env validation, and documented required auth env vars.
- 2026-05-24 - F008-02/F008-03 auth schema and founder seed - Added auth Drizzle tables + migration and an idempotent maintainer admin seed path.
- 2026-05-24 - F008-04 through F008-09 auth foundation - Wired Better Auth, magic-link/Google login, auth route, session helpers, middleware gating, NavBar sign-out, and Phase 1 verification.
- 2026-05-24 - F008 Phase 2-5 multi-user completion - Added ownership schema/migration, scoped queries/actions/pages, per-user defaults/cache guard, account export/delete/session controls, legal pages/footer, admin metadata/actions, magic-link rate limiting, and full local verification.
- 2026-05-24 - Session 20 production deploy - Burnrate deployed to Vercel against Turso production database; all 10 routes smoke-tested live. Post-deploy observation window (criteria 4 + 5) starts today, ends 2026-06-23.
- 2026-05-24 - Session 19 polish + projection + weekly digest - Sparklines on KPI cards, top-tx magnitude bars, first-run welcome, settings/accounts polish, Quick Add success microinteraction, savings-rate overflow guard, dashboard custom-range crash fix, native date input dark mode, weekly-digest export format, forward balance projection analyzer + chart + 10 tests.
- 2026-05-23 - Next.js learning guide - Expanded the from-scratch guide into a comprehensive 60-section Next.js learning path with a React bridge, feature walkthrough, and professional decision trees.
- 2026-05-23 - F006 recurring rules - Completed rule management, transaction linking, recurring export section 7, JSON recurring output, and recurringRatio with full verification passing.
- 2026-05-23 - Desktop visual redesign - Applied the provided Paper & Ink desktop direction across the app shell, dashboard runway hero, forms, cards, lists, and tables with full verification passing.
- 2026-05-23 - Desktop visual polish - Added grouped navigation, richer paper depth, runway safety states, category bars, and framed filter/export workspaces with verification still passing.
- 2026-05-23 - Favicon polish - Added a browser-tab SVG favicon matching the new Burnrate navigation mark.
- 2026-05-23 - Dev service-worker cleanup - Added a development-only head script to unregister stale localhost PWA workers and clear Workbox caches before hydration.
- 2026-05-23 - Refresh runtime fix - App providers now receive server actions from the server layout instead of importing them directly inside client components.
- 2026-05-23 - Pre-deploy polish - Settings default account now drives Quick Add, categories have a curated Lucide icon picker, and dashboard charts are dynamically split.
- 2026-05-23 - F005 csv/pdf exports - CSV, PDF full report, and PDF summary formats shipped through the pure export pipeline and `/exports` UI.
- 2026-05-22 - F001 transfer-ui - Quick-add now supports transfer transactions with source/destination account validation and transfer-aware payload shaping.
- 2026-05-22 - F003-edit-ui categories - `/categories` gained inline rename, nature, color, reparent, archive, and restore controls.
- 2026-05-22 - F002-edit-ui accounts - `/accounts` gained inline rename/type editing backed by the existing `updateAccount` action.
- 2026-05-22 - F005 exports - Pure export pipeline (11-section markdown, canonical JSON), 3 prompt templates, /exports route with form + preview + copy + download, 7 new tests (33 total). MVP feature-complete.
- 2026-05-22 - F004 dashboard - Pure analytics layer (8 metrics + dashboardPipeline) with 26 Vitest tests, /dashboard route with period selector, KPI cards, Recharts cashflow + category donut.
- 2026-05-22 - F003 categories - Categories slice with depth+cycle validation, /categories tree view, full default category tree seeded, Quick-add gained category selector with last-used persistence, error taxonomy materialized.
- 2026-05-22 - F002 accounts - Accounts slice (dto/service/queries/actions), /accounts route with derived balances, default seed expanded, Quick-add gained an account selector with last-used persistence.
- 2026-05-22 - F001 expenses - Data layer + minimal UI shipped; quick-add form and recent list working end-to-end against local libSQL.
- 2026-05-22 - scaffold - Documentation system, architecture spec, and runnable Next.js skeleton established.
2026-12-05 · Statement import and transaction history · Added CSV mapping, duplicate preview, atomic import and undo, and paginated mobile filters.
2026-12-06 · Statement import · Added a downloadable CSV example and verified it with the default parser mapping.
2026-12-19 · Public statement preview · Signed-out visitors can preview a fictional CSV and see how Burnrate marks a duplicate.
2026-12-23 · What-if runway simulator · Added a read-only page that compares current and new runway for temporary spending and income changes.
