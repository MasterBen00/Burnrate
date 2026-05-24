# 009 — Category Budgets

**Status:** Done
**Phase:** Post-MVP, post-F008
**Owner:** Session 22 (2026-05-25)
**Spec version:** 1.0

---

## Overview

Burnrate's whole pitch is *awareness, not accounting*. The dashboard tells you
how fast you're burning and how long you have, but it doesn't tell you whether
any single category is consuming more than you decided to spend on it. Category
budgets fix that: the user sets a monthly cap per category, and the dashboard
plus a dedicated `/budgets` page show progress against that cap with an early
warning before the user blows past it.

This is the largest user-visible feature missing from the MVP and the highest
single-feature ROI for personal awareness, per `docs/decisions/adr/0009` post-deploy
backlog ranking.

## UX Goals

- A single screen shows every active budget with its current-month progress.
- The dashboard shows the same envelopes inline so users see status without
  navigating away.
- The progress bar turns amber early (≥75% spent, with a week or more left in
  the month) and red when the user is actually over (>100%).
- Setting a budget is a 3-field form: category, amount, currency.
- Editing or removing a budget is one click, inline. No modals.

## Data Model

No schema change required — the `budgets` table from migration
`drizzle/0004_demonic_penance.sql` already exists. Columns:

```sql
id            text primary key
user_id       text not null references users(id) on delete cascade
category_id   text not null references categories(id) on delete cascade
amount        integer not null    -- minor units
currency      text not null       -- 3-letter code
period        text not null       -- enum: 'monthly' (only value today)
created_at    text not null
updated_at    text not null

unique (user_id, category_id, period)
index  (user_id, category_id)
```

The composite uniqueness on `(user_id, category_id, period)` enforces "one
monthly budget per category per user."

`period` is an enum with the single value `'monthly'` for now. Weekly /
quarterly / annual budgets are out of scope; widening the enum is a one-line
change later.

## API

- **Domain Zod:** `BudgetSchema` in `src/core/domain/budget.ts` is the source
  of truth.
- **Server actions** (`src/features/budgets/actions.ts`):
  - `setBudget({ categoryId, amount, currency })` — upsert. Idempotent.
  - `removeBudget({ categoryId })` — delete by `(userId, categoryId)`.
  - Both go through `requireActionUser()` and `assertOwnership('category', …)`.
- **Queries** (`src/features/budgets/queries.ts`):
  - `listBudgets(userId)` — returns all budgets.
  - `budgetForCategory(userId, categoryId)` — single fetch.
  - `listBudgetsWithSpend(userId)` — joins current-month spend per budget.
    Joins `categories` to surface `categoryName` and filters out budgets
    whose category was archived.
- **Pure analyzer** (`src/features/budgets/analytics.ts`):
  ```ts
  type BudgetStatus = 'on-track' | 'warning' | 'exceeded';
  type BudgetProgress = {
    spentMinor: number;
    capMinor: number;
    percent: number;          // 0..∞
    daysLeftInMonth: number;  // 0..30
    status: BudgetStatus;
  };
  budgetProgress(capMinor, spentMinor, now?: Date): BudgetProgress;
  ```
  The analyzer is pure: it takes a `Date` (default `new Date()`) and returns
  status by these rules:
  - `percent > 100` → `exceeded`
  - `percent >= 90` → `warning`
  - `percent >= 75` AND `daysLeftInMonth >= 7` → `warning`
  - otherwise → `on-track`

## UX Surfaces

1. **`/budgets`** — the dedicated overview page.
   - Left column (360px on desktop): `AddBudgetForm` — a single form that
     picks an unbudgeted category from a depth-indented `<select>`, amount,
     currency. Submitting calls `setBudget`.
   - Right column: `BudgetList` (server) renders one `BudgetRow` per active
     budget, sorted by highest percent-of-cap first so over/near-over items
     sit at the top. Each row shows the progress bar, "spent / cap", days
     left in month, status pill, and inline Edit + Trash buttons.
   - Empty state when zero budgets: friendly card with the icon, copy, and a
     hint that you can also set a budget from `/categories`.

2. **`/dashboard`** — `BudgetEnvelopes` server component (already wired before
   this feature pass) renders a card with the same progress rows. When the
   user has no budgets yet, the card shows a one-line "Set a monthly budget"
   nudge with a button to `/budgets`. When they have budgets, the card header
   gets a "Manage" link to `/budgets`.

3. **`/categories`** — each `CategoryCard` shows the `CategoryBudgetButton`
   inline (already wired). Lets a user set/edit/remove a budget from the
   category management screen too. Same `setBudget` / `removeBudget` actions.

4. **NavBar** — `Budgets` link added between `Categories` and `Tags` in the
   responsive pill row.

## Currency

Each budget carries its own currency. There is no cross-currency conversion;
a budget in BDT and transactions in USD against the same category would
produce a misleading percent. In practice users budget the category in the
account currency they actually spend from, and Burnrate runs as a single
primary-currency app today. Cross-currency normalization is the same problem
the runway calculator defers; resolve it once, in one place, when it becomes
real.

## Edge Cases

- **Archived category** — `listBudgetsWithSpend` filters them out so the row
  disappears, but the row remains in the DB. Restoring the category will
  surface the budget again. (`removeBudget` is the explicit delete path.)
- **Zero-cap budget** — `budgetProgress` returns 0% and `on-track`. Defensive
  only; the `SetBudgetInputSchema` requires `amount > 0`, so this can't
  happen via the UI, but the analyzer handles it gracefully.
- **All categories already budgeted** — the AddBudgetForm shows a small
  message pointing to the edit affordance on each row.
- **Spend recorded outside the current month** — only this month's
  transactions count toward `spentMinor`. Last month's spend doesn't affect
  this month's bar, regardless of when transactions were entered.
- **Days left = 0 (last day of month)** — analyzer returns `daysLeftInMonth: 0`;
  the early-warning ≥75% rule does NOT fire on the last day (it requires
  `>= 7` days left). The ≥90% rule still fires.
- **Leap year February** — `daysLeftInMonth` uses `Date.UTC(year, month + 1, 0)`
  which correctly returns 28 or 29. Tested.

## Empty States

- `/budgets` with no budgets → friendly "No budgets yet" card with copy and a
  link to `/categories`.
- Dashboard `BudgetEnvelopes` with no budgets → low-key "Set a monthly budget"
  nudge with a button to `/budgets`. The card is intentionally compact so it
  does not dominate the dashboard for users who don't want budgets.

## Performance

- `listBudgetsWithSpend` is O(B) DB round trips where B = number of budgets,
  because each budget triggers a separate `select amount from transactions
  where userId, categoryId, occurredAt between …` query. At personal scale
  (B < 30), this is fine. If B grows, consolidate into a single grouped
  aggregate query (same pattern as the planned balance SQL aggregate).
- Pure analyzer is O(1).

## Mobile Behavior

- Page collapses to single column under `lg` breakpoint. Add form stacks above
  the list.
- Each `BudgetRow` is full-width, with the action buttons reflowing under the
  progress meta line on narrow viewports.
- Dashboard `BudgetEnvelopes` card already mobile-tightened by the original
  implementation.

## Export Implications

Budgets are **not** currently surfaced in the AI-ready export. Adding a
"Budget compliance" section would mean:
- Extending `AnalysisBundle` with `budgets: BudgetWithSpend[]`.
- A new section in `markdown.ts` (likely slotting in around section 7,
  between Recurring Detected and Anomalies).
- Updating `AI_EXPORT_SPEC.md` and the JSON schema (probably bumping to
  `1.1.0`).

That is a deliberate follow-up, not part of this feature pass. The argument
for adding it: the LLM could give "you exceeded Dining in 3 of the last 4
months" type analysis. The argument against: bumps the export schema for a
feature that's still proving itself in real daily use. Revisit after a month
of real usage.

## Acceptance Criteria

1. `/budgets` route renders, shows the add form + list, empty-states cleanly.
2. NavBar surfaces a `Budgets` link.
3. Adding, editing, removing budgets works and updates the dashboard envelopes
   immediately (`revalidatePath('/dashboard')` already in the actions).
4. Dashboard `BudgetEnvelopes` shows progress for any user with budgets, and
   shows the soft "Set up budgets" CTA for users without.
5. `budgetProgress` has Vitest coverage for: zero cap, under budget, ≥75%
   warning with ≥7 days left, ≥75% on-track with <7 days left, ≥90% warning,
   exactly 100% (warning), >100% exceeded, daysLeft boundary at month start
   and end, leap February.
6. `tsc --noEmit`, `vitest run`, `next lint`, `next build` all clean.

All met as of 2026-05-25.

## Out of Scope

- **Non-monthly periods.** Schema reserves space for `period` but only
  `'monthly'` is wired today. Adding `'weekly'` / `'annual'` is a Zod-enum
  change plus a query update; not until requested.
- **Budget alerts / email digest hot-list.** "You're 90% through Dining with
  6 days left" via the weekly digest email is a natural next step but not
  part of this pass.
- **Cross-currency normalization** for budgets vs spend. See the Currency
  section.
- **Export integration.** See Export Implications above.
- **Rollover budgets** ("unused January Dining money carries into February").
  Out of scope; explicit decision because it adds a temporal layer the rest
  of the app doesn't have.
- **Shared/household budgets** across multiple users. Out of scope; multi-user
  data isolation is the F008 contract.
- **Budget categories beyond `expense` transactions** — income or transfer
  rows in the same category still get counted in `spentMinor` because the
  query doesn't filter by `kind`. Acceptable for v1: in practice no one
  budgets income against an income category, but worth a follow-up if it
  becomes confusing.

## Open Questions

_None._
