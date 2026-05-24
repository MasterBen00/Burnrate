# Subscriptions Tracker

**Date:** 2026-05-24
**Status:** Design approved (autonomous judgement)
**Scope:** v1 — read/write CRUD on the existing `subscriptions` table, with monthly-cost analytics. No auto-transaction generation, no dashboard integration, no exports integration. Those are future features.

---

## Goal

Let a user record every recurring service they pay for (Netflix, Spotify, AWS, mobile plan…) and see at a glance how much they bleed per month from subscriptions. Surfaces "do I really need this?" decisions without bank-statement archaeology.

## Why this fits the project

- The `subscriptions` table already exists in `src/core/db/schema.ts` with: `id, userId, service, amount, currency, cadence ('monthly'|'yearly'), accountId, categoryId, nextRenewalAt, canceledAt, timestamps`. Zero migration needed.
- Subscriptions are a category of spending that's invisible in normal logging — recurring rules cover *expected* spending but you have to think to add them. A dedicated registry surfaces the cost.
- Pure additive — no schema change, no boundary change, no rule change.

## Out of scope (v1)

- Auto-creating transactions on `nextRenewalAt`. (Future job; for now, the user logs renewal payments themselves.)
- Showing subscription cost as a tile on `/dashboard`. (Future, easy to add later.)
- Including subscriptions in the AI export. (Future, requires deciding which export section.)
- Linking a subscription to an existing recurring rule (overlapping concept; users can ignore one or the other).
- Reminders/notifications before renewal.
- Bulk import.

## Data model

No schema change. Use existing `subscriptions` columns. The Zod domain schema gets created where it's missing.

| Field | Source | Notes |
|---|---|---|
| `id` | server (uuid v7) | Created on insert. |
| `userId` | session | Never accepted from client. |
| `service` | user input | Free text. Required. |
| `amount` | user input (minor units) | Required. |
| `currency` | user input | Defaults to user's settings currency. |
| `cadence` | user input | `'monthly'` or `'yearly'`. |
| `accountId` | user input | FK to user's `accounts`. `assertOwnership` on write. |
| `categoryId` | user input | FK to user's `categories`. `assertOwnership` on write. Nullable. |
| `nextRenewalAt` | user input | ISO date (YYYY-MM-DD treated as date). Required. |
| `canceledAt` | server | Set by cancel action, cleared by restore action. |
| `createdAt`, `updatedAt` | server | Standard. |

## Operations

| Operation | Auth | Action |
|---|---|---|
| List active + canceled | requireUser | `listSubscriptions(userId)` returns both, ordered by canceledAt nulls first, then by nextRenewalAt ascending. |
| Create | requireActionUser | `createSubscription(input)` with FK ownership checks on accountId/categoryId. |
| Update | requireActionUser | `updateSubscription(input)` with ownership of the subscription AND any FKs being changed. |
| Cancel | requireActionUser | `cancelSubscription(id)` sets `canceledAt = now()`. |
| Restore | requireActionUser | `restoreSubscription(id)` sets `canceledAt = null`. |
| Delete | requireActionUser | `deleteSubscription(id)` hard delete. Confirmation in UI. |

### Ownership rules

`src/core/auth/ownership.ts` currently supports `'account' | 'category' | 'transaction' | 'recurringRule'`. Add `'subscription'` so update/cancel/restore/delete actions can verify ownership before mutating.

## Analytics

A pure function `monthlyCostFromSubscriptions(subs)` that:

- Excludes canceled subscriptions.
- For monthly subs: adds `amount`.
- For yearly subs: adds `amount / 12` (rounded to minor units).
- Returns a per-currency object: `{ BDT: 1200, USD: 25 }` — because users may mix currencies.

The list page renders this as a header KPI: *"You're paying 4 active subscriptions: 1,200 BDT + $25/mo."*

## UI

### Route: `/subscriptions`

- Header: `<h1>Subscriptions</h1>` + subtitle "Track what you're paying every month."
- KPI bar: monthly cost summary (above the list).
- **Add subscription** button — opens an inline form card (matches how `/recurring` does it).
- **Active** section: cards/rows for each non-canceled sub.
- **Canceled** section: collapsed by default if any exist, expand to see. Each canceled card shows a "Restore" button.

### Subscription card

Each row shows:

- Service name (bold, prominent)
- Amount + cadence (e.g., *$9.99 / month* or *$120 / year*)
- Next renewal date (relative — *"in 12 days"*)
- Account + category as small chips
- Actions: **Edit** (pencil), **Cancel** (or **Restore** if canceled), **Delete** (trash, with confirmation dialog).

Edit toggles the card into inline-form mode (same pattern as account/category cards).

### Add subscription form

Fields (in order): Service (text) · Amount (number) · Currency (Select, defaults to user setting) · Cadence (radio: monthly/yearly) · Account (Select from user's accounts) · Category (Select, optional) · Next renewal (date).

Submit creates the row and refreshes the list.

### Navbar

Add `/subscriptions` link between `/recurring` and `/exports` so it lives next to its conceptual neighbor.

## Files

**Created:**

- `src/core/domain/subscription.ts` — Zod schema + types.
- `src/features/subscriptions/dto.ts` — input DTOs.
- `src/features/subscriptions/queries.ts` — `listSubscriptions`, `subscriptionById`.
- `src/features/subscriptions/actions.ts` — server actions for CRUD + cancel/restore.
- `src/features/subscriptions/analytics.ts` — `monthlyCostFromSubscriptions` pure function (+ test).
- `src/features/subscriptions/analytics.test.ts` — Vitest covering monthly/yearly mix, canceled exclusion, multi-currency.
- `src/app/subscriptions/page.tsx` — server route.
- `src/features/subscriptions/components/server/SubscriptionList.tsx` — renders cards.
- `src/features/subscriptions/components/client/AddSubscriptionForm.tsx`
- `src/features/subscriptions/components/client/SubscriptionCard.tsx` — inline edit + cancel/restore/delete.

**Modified:**

- `src/core/auth/ownership.ts` — add `'subscription'` to `OwnedTable` union and the `tables` map.
- `src/app/_components/NavBar.tsx` — add the new link.

## Acceptance criteria

1. Signed-in user can create a subscription with all required fields. Server derives `userId` from session.
2. Subscriptions list shows active subs, monthly KPI summary, and a collapsed canceled section if any.
3. User can edit a subscription's fields inline. Ownership of FKs is verified on save.
4. Cancel sets `canceledAt`; subscription moves to canceled section. Restore reverses it.
5. Delete prompts a confirmation dialog (matching the existing Dialog pattern) and removes the row.
6. Another user's subscription cannot be edited, canceled, or deleted (NotFoundError).
7. `npm run typecheck`, `npm run lint`, `npm run test`, `npm run build` all pass; `monthlyCostFromSubscriptions` has unit tests.
8. Navbar shows a `Subscriptions` link.

## Risks

- **Multi-currency math:** can't combine BDT + USD into a single number without exchange rates. Spec resolves this by returning a per-currency object and rendering them additively in the UI. Simple, honest.
- **Overlap with recurring rules:** Subscriptions are a registry, recurring rules drive transaction predictions. Both exist; both are useful for different purposes. The Subscriptions page header carries a one-liner clarifying this distinction.
- **Canceled subs cluttering the list:** Mitigated by collapsing them by default.
