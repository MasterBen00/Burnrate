# Three more features: Savings Goals · Tags v2 · Subscription Auto-Renew

**Date:** 2026-05-24
**Status:** Design approved (autonomous judgement)

---

## Feature E — Savings goals

**Goal:** Let users set a savings target (amount + target date, optionally bound to an account) and see progress on the dashboard.

**Schema:** New `goals` table.

```ts
goals {
  id           text pk
  userId       text not null fk→users(id) on delete cascade
  label        text not null
  targetAmount integer not null   // minor units
  currency     text not null
  targetDate   text not null      // YYYY-MM-DD
  accountId    text fk→accounts(id) on delete set null    // optional; null means "all liquid accounts"
  completedAt  text
  createdAt    text not null
  updatedAt    text not null
  index (userId, completedAt)
}
```

**Progress math (pure):**
- If `accountId` set → progress = current balance of that account.
- If not → progress = sum of balances of all unarchived non-card accounts (existing "liquid" definition).
- `percent = clamp(progress / targetAmount * 100, 0, 200)`.
- `daysLeft = max(0, days(targetDate - today))`.
- Required `perMonth = max(0, (targetAmount - progress) / max(1, daysLeft / 30))`.
- `status: 'on-track' | 'behind' | 'completed'`.
- `completed` when progress ≥ targetAmount.

**UI:**
- New `/goals` page: list of active + completed sections, inline add form.
- Each goal card: label, progress bar, *"৳12,000 / ৳50,000 (24%) · 8 months left"*, status badge, edit/delete actions.
- Mark-complete and reopen actions.
- Dashboard tile (above projection): top 3 active goals with mini progress bars.

**Out of scope:** monthly contribution recommendation auto-applied to budgets, goal categories, recurring auto-deposits.

---

## Feature F — Tags v2

**Builds on v1.** Filter, edit-form selector, exports inclusion.

**Changes:**

1. **`/transactions` tag filter.** Multi-select chip row above the existing filters. Selecting one or more tag chips adds `tagIds=a,b,c` to the URL. `transactionsFiltered` accepts `tagIds: string[]` and INNER JOINs `transaction_tags`.
2. **Edit form tag picker.** Quick-add edit mode renders `TagPicker` (already exists, just needs wiring). The `EditTransactionClient` fetches existing tag IDs server-side and passes them via `initialTagIds`. On save, calls `setTransactionTags`.
3. **Tags in exports.**
   - Markdown section 5 (Top Transactions) gets a `tags` column where applicable.
   - Markdown section 10 (Raw Transactions) tag list appended to the `note` cell as `[#tag1 #tag2]`.
   - JSON `transactions[]` items gain a `tags: string[]` field (names only — no internal IDs).
4. **Tag stats on `/tags`.** Below the manager: a small "Activity this month" summary showing `<tag name> · <N transactions> · <sum>` for each tag with usage.

**Out of scope:** tag-based dashboard slicing, tag auto-suggestions from note content.

---

## Feature G — Subscription auto-renew

**Goal:** Stop forcing users to manually log every subscription payment.

**Approach:** Daily Vercel-cron route at 06:00 UTC (12:00 Asia/Dhaka). Finds subscriptions whose `nextRenewalAt <= today` and `canceledAt IS NULL`. For each:
1. Insert a transaction: kind=`expense`, amount/currency/accountId/categoryId from the subscription, `occurredAt = nextRenewalAt + T12:00:00Z`, note=`Subscription: <service>`, `sourceRuleId = null`.
2. Bump `nextRenewalAt` forward by 1 month or 1 year based on cadence (skip past multiple periods if the cron didn't run for a while).
3. If the subscription's accountId or categoryId no longer belongs to the user (deleted/archived), skip and log.

**Route:** `/api/cron/process-subscriptions`, same `CRON_SECRET` auth as the digest job.

**Vercel config:** add `{ path: '/api/cron/process-subscriptions', schedule: '0 6 * * *' }` to `vercel.json`.

**Out of scope:** retroactive backfill of missed periods (not a concern for fresh subscriptions), proration, weekly cadence.

---

## Acceptance criteria

- All schema changes via Drizzle migrations.
- Every query/action scoped by `userId`; ownership checks on FKs.
- `npm run typecheck`, `npm run lint`, `npm run test`, `npm run build` pass after each feature.
- One commit per feature so they're independently revertible.
