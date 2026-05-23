# Data Wipe + Onboarding Tour

**Date:** 2026-05-24
**Status:** Design approved
**Scope:** Two small, independent features. One spec, one plan, one PR.

---

## Feature 1 — Wipe transactions by date range

### Goal

Let a signed-in user permanently delete their own transactions inside a chosen date range, without deleting their account or configuration (accounts, categories, recurring rules).

### Placement

**Account page (`/account`)** gets a new **Danger zone** card below Sessions. This is where the destructive UI lives.

**Settings page (`/settings`)** gets a small new **Data** card with a single link "Wipe transactions →" that navigates to `/account#danger-zone`. This makes the feature discoverable from Settings without duplicating UI.

### Danger zone UI

A `Card` titled **Danger zone** with the description "These actions cannot be undone."

Inside the card:

1. **Range chips row** — five chips:
   - Last 7 days
   - Last 30 days
   - This year
   - All transactions
   - Custom
2. **Custom inputs** — shown only when "Custom" is selected. Two `Input type="date"` controls (`From` / `To`), validated so `From ≤ To`.
3. **Live count** — inline text: "*128 transactions will be deleted*" (or "No transactions in this range" if zero). Recomputes whenever the range changes.
4. **Wipe button** — red `<Button variant="danger">` labeled `Wipe transactions`, disabled when no range is selected or count is zero.
5. Clicking the button opens the **Confirmation dialog**.

### Confirmation dialog

Reuses existing `Dialog` primitive.

- **Title:** *Delete 128 transactions?*
- **Description:** *From 2026-01-01 to 2026-05-24. This cannot be undone.*
- **Input:** plain text `<Input>` with label "Type **DELETE** to confirm". Constant word, works for any range.
- **Footer:** `Cancel` (outline) · `Delete` (`variant="danger"`, disabled until input value === `'DELETE'`).
- On confirm, the dialog stays open in a pending state until the server action returns, then closes and the count updates.

### Server action

`wipeTransactionsInRange(range: WipeRange): Promise<{ deleted: number }>` in `src/features/account/wipe-actions.ts`.

```ts
const WipeRangeSchema = z.discriminatedUnion('preset', [
  z.object({ preset: z.literal('last-7-days') }),
  z.object({ preset: z.literal('last-30-days') }),
  z.object({ preset: z.literal('this-year') }),
  z.object({ preset: z.literal('all') }),
  z.object({ preset: z.literal('custom'), from: z.string(), to: z.string() }),
]);
```

Flow:
1. `requireActionUser()` → derive `userId` from session.
2. Resolve the range to ISO timestamps using the existing `core/lib/periods.ts` helpers.
3. `db.delete(transactions).where(and(eq(transactions.userId, userId), gte(...), lte(...)))` returns the deleted-row count (`.returning({ id: transactions.id }).length` is the portable approach across libSQL).
4. Delete affected `balance_snapshots` for the user (they're caches; safer to invalidate). `transaction_tags` cascades automatically via FK.
5. `revalidatePath('/')`, `'/transactions'`, `'/dashboard'`, `'/account'`.
6. Return `{ deleted: N }`.

### Count query

A read-only `countTransactionsInRange(userId, range)` helper in the same module, used by the Danger zone UI to render the live count. Uses `count(*)` aggregate.

### Out of scope (Feature 1)

- Undo. (No soft-delete column; introducing one is its own feature.)
- Export-before-wipe. Users can hit "Download all my data" first.
- Wiping non-transaction tables. Accounts/categories/recurring stay.

---

## Feature 2 — Onboarding tour

### Goal

A short modal walkthrough that explains Burnrate to a brand-new user, shown automatically on first visit to the home page, and replayable from Settings anytime.

### Format

Modal slide deck, 5 slides, reuses existing `Dialog` primitive at `max-w-lg`.

### Slide content

Each slide has: a Lucide icon (large), a heading, 2-line body copy, and a small schematic SVG or screenshot crop on the right side (desktop) / above the copy (mobile).

1. **Welcome → Quick Add**
   *Heading:* "Log an expense in five seconds"
   *Body:* "Pick the kind (expense, income, transfer), enter the amount, save. Your spending stays current without spreadsheets."
   *Icon:* `Plus`

2. **Accounts & Categories**
   *Heading:* "Tell Burnrate where money lives"
   *Body:* "Define your cash, bank, and card accounts. Sort spending into mandatory and discretionary categories so the dashboard knows what's essential."
   *Icon:* `Wallet`

3. **Dashboard & Runway**
   *Heading:* "See your runway, not just your balance"
   *Body:* "Burnrate computes daily burn, monthly burn, runway months, and savings rate from your transactions — live, no manual maintenance."
   *Icon:* `TrendingUp`

4. **AI-ready exports** *(marquee)*
   *Heading:* "Bring your own AI"
   *Body:* "Generate a Markdown or JSON snapshot of your spending. Paste it into Claude or ChatGPT for instant analysis. No in-app AI, ever."
   *Icon:* `Sparkles`

5. **Privacy & ownership**
   *Heading:* "Your data is yours"
   *Body:* "Export everything anytime. Wipe a date range or delete the whole account. We don't share your data and we don't analyze it on the server."
   *Icon:* `Shield`

### Navigation

Footer of the dialog has, left to right:
- **Skip** (link variant) — closes and marks `hasSeenOnboarding = true`.
- Progress text: *1 / 5*.
- **Back** (outline) — disabled on slide 1.
- **Next** (default) — becomes **Finish** on slide 5; closes and marks `hasSeenOnboarding = true`.

Closing via the X corner button also marks the flag.

### Trigger logic

`hasSeenOnboarding: boolean` added to the Zustand settings store at `src/core/config/settings-store.ts`. The store already persists to localStorage, so the flag is per-device.

A new client component `OnboardingProvider` is mounted in the Home page (`src/app/page.tsx`). On mount:
- If `hasSeenOnboarding === false`, open the onboarding dialog.
- Defer with a small `setTimeout(0)` to avoid flashing the dialog before the page paints.

`OnboardingProvider` exposes a single export. It is intentionally narrow — re-launch from Settings uses a separate button that simply opens the dialog imperatively (Zustand getter — temporarily set `hasSeenOnboarding = false`? No — cleaner: a transient `tourOpen` state in the settings store).

Actually cleaner: the onboarding dialog itself receives `open` / `onOpenChange` props. The Provider owns the open state. Settings page imports the dialog directly with its own open state.

### Re-launch

`/settings` Data card gets a "Show tour again" button. Clicking it sets a local React state to open the onboarding dialog (mounted inline in Settings page).

### Persistence rationale

Per-device (localStorage) is intentional. Multi-device users will see it on each new device — acceptable for a 60-second walkthrough. Server-side persistence would need a column on `users` and a migration; not worth it for this.

### Out of scope (Feature 2)

- Server-side persistence of the seen flag.
- Tour completion analytics.
- Per-route contextual tooltips (rejected approach during brainstorming).
- Interactive spotlights on real UI elements.

---

## File map

**New:**
- `src/components/ui/onboarding-dialog.tsx`
- `src/components/ui/onboarding-slides.tsx`
- `src/app/_components/OnboardingProvider.tsx`
- `src/features/account/wipe-actions.ts`
- `src/features/account/components/DangerZone.tsx`

**Modified:**
- `src/core/config/settings-store.ts` (add `hasSeenOnboarding`)
- `src/app/account/page.tsx` (render Danger zone with id="danger-zone" anchor)
- `src/app/settings/_components/SettingsForm.tsx` (add Data card: Wipe transactions link + Show tour again button)
- `src/app/page.tsx` (render OnboardingProvider)

---

## Acceptance criteria

1. User on `/account` can select a preset range, see the live affected count, and wipe.
2. Custom range with From > To is blocked (validation message inline).
3. Confirmation dialog requires the user to type `DELETE` before the Delete button enables.
4. After wipe, transactions in the range are gone for the current user only (other users unaffected — verified by reading `where userId = ?` in the action).
5. Dashboard, /transactions, and / show updated state without manual refresh.
6. A brand-new signup who visits / sees the onboarding dialog automatically.
7. Skip and Finish both mark `hasSeenOnboarding = true` and never auto-show again on that device.
8. `/settings` Data card has both "Wipe transactions →" (deep-link) and "Show tour again" (re-launch).
9. `npm run typecheck`, `npm run lint`, `npm run test`, `npm run build` all pass.

---

## Risks

- **Range chip semantics:** "All transactions" is the nuclear option. Live count + type-DELETE confirmation should make this safe enough.
- **balance_snapshots stale:** if we wipe transactions in 2024 but leave 2025 snapshots, they'll be wrong until recomputed. Wiping the user's entire `balance_snapshots` table on every wipe is the safest cache-invalidation strategy.
- **Onboarding dialog flicker on first paint:** mitigated by deferring open with `setTimeout(0)` + ssr-safe Zustand hydration.
