# Four Features: Anomaly Detection · Budget Envelopes · Weekly Digest Email · Tags

**Date:** 2026-05-24
**Status:** Design approved (autonomous judgement)
**Scope:** Four small-to-medium features implemented in sequence. Each ships independently and gets its own commit. Each is at v1 scope — deeper iterations are explicit follow-ups.

---

## Feature A — Anomaly detection in exports

**Why:** Section 8 of the Markdown export currently says *"No findings"* — a placeholder. Real detection makes the marquee AI-export dramatically more useful.

**Approach:** Pure analyzer that scores transactions against the user's own history. No ML. Two signals:

1. **Spike vs rolling median** — a transaction's amount is ≥ 3× the rolling-7-day median for its category. Reports the top 5 by magnitude.
2. **Unfamiliar payee/note** — a transaction whose `note` token set doesn't overlap with the prior 90 days for the same category. Reports the top 3.

**Output shape** (used by formatter):

```ts
type Anomaly = {
  transactionId: string;
  date: string;          // ISO date
  amount: number;        // minor units
  currency: string;
  category: string | null;
  note: string | null;
  reason: 'spike' | 'unfamiliar';
  detail: string;        // e.g. "3.2× rolling median for Dining"
};
```

**Files:**
- New: `src/core/exports/analyzers/anomaly.ts` (pure function)
- New: `src/core/exports/analyzers/__tests__/anomaly.test.ts`
- Modify: `src/core/exports/analyzers/analysisBundle.ts` — compute and attach anomalies
- Modify: `src/core/exports/formatters/markdown.ts` — section 8 reads from bundle
- Modify: `src/core/exports/formatters/json.ts` — emits `anomalies` array

**Out of scope:** ML-driven detection, user-tunable thresholds.

---

## Feature B — Budget envelopes per category

**Why:** Let users cap discretionary categories. Surfaces *"75% of Dining used with 8 days left"* on the dashboard.

**Schema:** New table `budgets`.

```ts
budgets {
  id          text pk
  userId      text not null fk→users(id) on delete cascade
  categoryId  text not null fk→categories(id) on delete cascade
  amount      integer not null      // minor units
  currency    text not null
  period      text not null         // 'monthly' (only value v1)
  createdAt   text not null
  updatedAt   text not null
  index (userId, categoryId)        // unique per user+category v1
  unique (userId, categoryId, period)
}
```

**Operations:**
- `setBudget(categoryId, amount, currency)` — upsert. userId from session.
- `removeBudget(categoryId)` — delete.
- `listBudgetsWithProgress(userId)` — returns budgets joined with current-month spend.

**Analytics (pure):**
```ts
function budgetProgress(budget, transactions): {
  spentMinor: number;
  percent: number;       // 0..100+ (over 100 if blown)
  daysLeftInMonth: number;
  status: 'on-track' | 'warning' | 'exceeded';
}
```
`warning` = ≥ 75% with ≥ 7 days left, or ≥ 90% with any days left. `exceeded` = > 100%.

**UI:**
- New section on `/categories` page or inline on each category card: a small "Set budget" button → opens an inline form (amount + currency, monthly).
- New tile group on `/dashboard` between MetricsCards and Cashflow: **Budget envelopes** — shows progress bars for each budget with the category name, *"৳240 / ৳300 (80%) · 8 days left"*, color coded.

**Files:**
- New: `drizzle/0003_budgets.sql` (generated)
- Modify: `src/core/db/schema.ts` — add `budgets` table
- New: `src/core/domain/budget.ts`
- New: `src/features/budgets/dto.ts`
- New: `src/features/budgets/queries.ts`
- New: `src/features/budgets/actions.ts`
- New: `src/features/budgets/analytics.ts` + test
- New: `src/features/budgets/components/server/BudgetEnvelopes.tsx`
- New: `src/features/budgets/components/client/CategoryBudgetButton.tsx`
- Modify: `src/features/categories/components/server/CategoryList.tsx` — embed budget button
- Modify: `src/app/dashboard/page.tsx` — render `<BudgetEnvelopes />`
- Modify: `src/core/auth/ownership.ts` — add `'budget'`

**Out of scope:** weekly/yearly periods, multi-currency budgets per category, rollover.

---

## Feature C — Weekly digest email

**Why:** Users who don't open the app on Sunday still benefit from a digest in their inbox. Uses the weekly digest formatter that already exists.

**Approach:** A Vercel-Cron-triggered route at `app/api/cron/weekly-digest/route.ts`. Runs every Monday at 09:00 Asia/Dhaka. For each user with `≥ 1 transaction in the past 7 days`, generates the existing weekly-digest export and sends via Resend.

**Auth:** Vercel-Cron sends an `Authorization: Bearer $CRON_SECRET` header. The route validates it.

**Env vars added:**
- `CRON_SECRET` — shared secret between Vercel and the route.

**Vercel config (`vercel.json`):**
```json
{
  "regions": ["bom1"],
  "crons": [{ "path": "/api/cron/weekly-digest", "schedule": "0 3 * * 1" }]
}
```
(`0 3 * * 1` UTC = Monday 09:00 Asia/Dhaka.)

**Files:**
- New: `src/app/api/cron/weekly-digest/route.ts`
- Modify: `vercel.json` — add cron entry
- Modify: `.env.example` — document `CRON_SECRET`

**Out of scope:** per-user opt-out toggle, custom digest cadence, per-user timezone scheduling.

---

## Feature D — Tags v1

**Why:** Cross-cutting labels categories can't express ("vacation 2026", "side hustle", "tax-deductible"). Schema already exists.

**Scope v1 — minimal, expandable later:**
- New `/tags` page with full CRUD on the user's tags.
- Multi-select tag chips on the Quick-add form only.
- Tag display chips inside `TransactionTable` rows.
- **NOT in v1:** tag filter on `/transactions`, tag selector on the edit form, tags in exports, tag-based analytics.

**Operations:**
- `listTags(userId)` — alphabetical.
- `createTag(name, color)` — unique per user.
- `updateTag(id, ...)`.
- `deleteTag(id)` — cascades via FK on `transaction_tags`.
- `setTransactionTags(transactionId, tagIds[])` — replaces the set for a transaction. Asserts ownership of the transaction and each tag.

**UI:**
- `/tags` page: list of tag chips (with color), inline create form, inline edit/delete on each chip.
- Quick-add form: small "+ Add tags" affordance after the note field; opens a popover with checkboxes for each tag. Selected tags shown as chips above. New tag inline-creatable via "+ New tag" at the top of the popover.
- `TransactionTable`: tag chips render under the description (only if the row has tags).

**Files:**
- New: `src/core/domain/tag.ts`
- New: `src/features/tags/dto.ts`
- New: `src/features/tags/queries.ts`
- New: `src/features/tags/actions.ts`
- New: `src/app/tags/page.tsx`
- New: `src/features/tags/components/client/TagsManager.tsx`
- New: `src/features/tags/components/client/TagPicker.tsx`
- Modify: `src/features/expenses/components/client/QuickAddForm.tsx` — add TagPicker + post-create `setTransactionTags`
- Modify: `src/features/expenses/components/server/TransactionTable.tsx` — render tag chips
- Modify: `src/features/expenses/queries.ts` — augment query results with each row's tag list
- Modify: `src/core/auth/ownership.ts` — add `'tag'`
- Modify: `src/app/_components/NavBar.tsx` — add `/tags`

**Out of scope (v1):** tag filter in `/transactions`, tag selector on edit form, tags in AI exports, tag analytics.

---

## Acceptance criteria (all features)

- `npm run typecheck`, `npm run lint`, `npm run test`, `npm run build` pass after each feature.
- Cross-user isolation: every new query/action scoped by `userId`, every new mutation calls `assertOwnership` on its FKs.
- Multi-user privacy posture preserved (NotFoundError, not Forbidden).
- Each feature is one independent commit so any can be reverted without breaking the others.

---

## Sequencing

1. **A — Anomaly detection** (pure analyzer; no schema, no UI; lowest risk).
2. **B — Budget envelopes** (new schema + UI; medium risk).
3. **C — Weekly digest email** (cron route + vercel.json; no schema).
4. **D — Tags v1** (existing schema; biggest UI surface; saved for last).

Each feature gets a self-contained commit.
