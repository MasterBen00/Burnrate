# 010 — What-if Runway Simulator

**Status:** Done
**Phase:** Post-MVP
**Owner:** 2026-12-23
**Spec version:** 1.0

---

## Overview

`/dashboard/what-if` lets the user cut spending categories by a percentage and add one monthly or one-off income or expense. It compares current and new runway, the monthly difference and the zero date. The scenario lives in component state only: no server action, no storage, no AI.

The "What if I spent less?" button under the dashboard runway hero opens it with the same period.

## Code

- `src/core/analytics/metrics/whatIf.ts` — pure `buildWhatIfBasis` and `simulateWhatIf`.
- `loadWhatIfBasis(userId, range, todayIso)` in `src/features/dashboard/queries.ts` — read-only, scoped by user.
- `src/features/dashboard/components/client/WhatIfSimulator.tsx` — the form and result.

## Rules

- **No changes = the dashboard.** Runway uses `monthlyBurn` over the selected period and `liquidAssets`. The zero date uses `projectBalance` with the same 30-day baseline, looking ahead 730 days instead of 90.
- **Runway and zero date differ by design.** Runway ignores existing income; the projection includes it and recurring rules. Extra monthly income in a scenario is subtracted from burn.
- **Recurring expenses are cut once.** Runway cuts apply to actual spend, which already includes logged recurring expenses. In the projection, a category's rules are reduced only for the part of their monthly cost that its last 30 days of spend does not cover. This is conservative when a new rule shares a category with other spending.
- **One-off changes** adjust available money today and are not part of the monthly difference.
- **`includeInRunway`** is applied by `liquidAssets`. **`includeInBurn = false`** spend stays in the total, because the dashboard counts it, but cannot be cut.
- **Currencies are never added together.** Only the dashboard's display currency (first account by name) is used. With other currencies present the page says its runway may differ from the dashboard, which does add them.
- **Transfers** are never spending; they only move money between accounts.

## Edge Cases

- Cuts are clamped to 0–100% and negative amounts count as 0, with a message.
- No burn → runway shows "—" with the reason. Money at or below zero → 0 days and today's date.
- No zero crossing in 730 days → "Not within 2 years".

## Out of Scope

Saving or sharing scenarios, pausing individual rules, currency conversion, and export output.
