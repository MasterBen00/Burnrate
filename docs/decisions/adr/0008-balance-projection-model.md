# 0008 — Forward balance projection model

**Status:** Accepted
**Date:** 2026-05-24

## Context

The dashboard already exposes a static runway number (`liquid assets / monthly burn`). It collapses every assumption about the future into a single integer. Users opening the app on payday and the day before rent see the same `0 days runway` even though the picture is radically different.

We want a forward-looking visual: project balance day-by-day across a horizon (default 90 days) and surface when (if ever) the balance crosses zero. This is the natural extension of an app called *Burnrate*.

The question is how to compose three signals into one curve:

1. **Observed baseline behavior** — how the user has actually been spending and earning recently.
2. **Scheduled known cashflows** — recurring rules (salary, rent, subscriptions) with known fire dates and amounts.
3. **Liquid starting balance** — what we have right now.

Naive options considered:

- **Flat extrapolation only** (`balance(t+1) = balance(t) - dailyBurn`). Simple. Ignores recurring rules entirely — no visible "salary payday" bump, no rent-day cliff. Boring and wrong on the days that matter.
- **Sum of recurring rules only** (`balance(t+1) = balance(t) + sum(rules firing today)`). Ignores discretionary spend baseline. Stays flat between rule fires, missing the constant drip of expenses.
- **Both, naively added** (`balance(t+1) = balance(t) + baseline + sum(rules firing today)`). Double-counts: the past 30-day baseline already includes past recurring fires averaged into the daily mean.

## Decision

We project balance using **baseline net + recurring fire offset**:

```
For each day t in (today, today + horizon]:
  delta = baselineNetMinor                          // observed net flow per day
  for each active rule r firing on day t:
    sign     = +1 if income, -1 if expense
    adjust   = sign * r.amount - dailyShareOf(r)    // lumpy fire minus baseline share
    delta   += adjust
  balance += delta
  emit { date: t, balance, recurringDelta }
```

Where:

- `baselineNetMinor` is the observed net flow per day computed from the **last 30 days** of transactions (income totals minus spending-flavored kinds, divided by 30).
- `dailyShareOf(r)` is the rule's monthly-equivalent amount divided by 30, signed by kind. This is the portion of `r` that's already baked into the baseline — we subtract it on the rule's fire day so the lumpy fire replaces (not stacks on) its averaged share.

The function is **pure** (`projectBalance(input)`), takes `todayIso` as input (no clock reads), filters paused / ended rules, and supports all four cadences (`daily`, `weekly`, `monthly`, `yearly`) via inline fire-day predicates rather than reusing the export's `expectedOccurrencesInRange`. We did not reuse the export helper because it returns a count, not a per-day predicate.

The first zero-cross (balance ≤ 0) is recorded as `zeroCrossDate`. If the starting balance is already ≤ 0, day 0 is the cross.

## Consequences

**Good**

- Single curve shows both the slow drip and the lumpy events without double-counting.
- Pure analyzer — easy to test, reuse, and reason about. 10 Vitest cases shipped with the analyzer.
- No schema change. Balance is reconstructable from transactions + accounts + rules per the rule-3 invariant in `CLAUDE.md`.
- Honest empty state: if there are no recurring rules and net is zero, the curve is flat at the current balance — and we surface a "Holds above zero across the window" subtitle.

**Bad / known limitations**

- **Baseline is a flat 30-day average.** It does not detect acceleration or deceleration. If the user's burn is climbing, the curve underestimates the slope.
- **No confidence band.** We render a single deterministic line. Adding `projectedLow / projectedHigh` (e.g., based on weekday variance) is a Phase 2 nice-to-have.
- **Recurring rules with non-amount-stable cadences (e.g., yearly insurance premiums) still apply their full lumpy amount on their fire day**, which can produce a sudden cliff in the curve. Acceptable — that's the truth of the user's calendar.
- **Two DB fetches per dashboard render** (`loadDashboard` + `loadProjection`). Both pull all transactions. At MVP scale this is fine; consolidate when the planned SQL aggregate for balances lands.

## Alternatives considered

- **Carbon-copy of the past 30 days into the future** (every day t+N inherits the actual transactions of t-30+N). Closer to "ground truth" for short horizons but breaks at the 30-day mark and ignores the structure of recurring rules. Rejected — turns the analyzer into a data-replay loop with no real predictive power.
- **Pull a forecasting library** (`simple-statistics`, an ARIMA implementation). Overkill for MVP. The baseline + offset model is honest about its assumptions; a black-box forecast would launder them.
- **Confidence-band Monte Carlo** (sample N futures from category-level distributions, render p10/p50/p90 envelopes). Right answer eventually; wrong amount of work for this session. Will revisit if the flat-line model misleads in practice.
