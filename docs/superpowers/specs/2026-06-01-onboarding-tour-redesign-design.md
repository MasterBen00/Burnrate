# Onboarding tour redesign

**Date:** 2026-06-01
**Status:** Approved (design + spec-review gate waived by maintainer; proceed straight to implementation)

## Problem

The first-run tour is five text-only slides (icon + heading + body) in a small dialog. It is hard for a non-finance user to understand, uses jargon ("burn rate", "runway") without explaining it, gives no concrete examples, and predates most of the app — it never mentions goals, budgets, tags, recurring rules, subscriptions, projection, anomaly alerts, or the weekly digest email.

## Goal

A clear, friendly, **read-only explainer** that anyone can follow: plain language, a concrete worked example, and a small visual on every slide. It should teach the core mental model and signal that a deeper toolkit exists, without a slide per feature.

## Decisions (from brainstorming)

- **Approach:** clear explainer slideshow (read-only; no interactive setup, no deep-links into the app).
- **Coverage:** essentials + one "toolkit map" slide (~7 slides).
- **Slide layout:** **visual-on-top** (chosen over side-by-side and compact) — a mini visual panel crowns each slide, then heading, plain body, and an optional "Example" callout. Visual-on-top also stacks cleanly on mobile.
- **Chrome:** progress **dots** replace the "1/5" counter; Skip stays; Back / Next / Finish remain.

## The 7 slides

| # | id | Heading | Visual | Body / example |
|---|----|---------|--------|----------------|
| 1 | `welcome` | Welcome to Burnrate | Brand mark + tagline | One plain sentence: money *awareness and survival*, not bookkeeping. No bank logins, no spreadsheets. |
| 2 | `accounts` | Tell Burnrate where your money lives | Account chips (Cash, bKash, Bank) with balances | Add your accounts — that's where balances come from. |
| 3 | `log` | Logging a spend takes seconds | Faux quick-add row + green "✓ Added" pill | Pick expense/income/transfer, type the amount, save. **Example:** "Added expense · BDT 574 · Lunch". |
| 4 | `categories` | Sort spending into needs vs wants | Two columns: Mandatory / Discretionary with nature badges | Marking mandatory vs discretionary lets Burnrate separate essential burn from optional. |
| 5 | `runway` | See your runway, not just your balance | Runway fuel-gauge | Plain defs: burn rate = how fast money leaves; runway = how long it lasts. **Example:** BDT 60,000, ~2,000/day → ~30 days. |
| 6 | `toolkit` | Your full toolkit | Tile grid (Goals, Budgets, Recurring, Subscriptions, Tags, Projection, Weekly digest) | Signals everything else exists, for when they're ready. |
| 7 | `privacy` | Bring your own AI — and your data is yours | Export-snippet card + shield | Markdown/JSON snapshot for Claude/ChatGPT (no in-app AI). Export or delete everything anytime; nothing analyzed server-side. |

## Architecture

Pure presentational UI inside the existing onboarding feature. No schema, no new dependencies, no `core/exports|domain|ai` changes — clears the CLAUDE.md approval gates.

- **`src/components/ui/onboarding-visuals.tsx`** (new) — seven small, single-purpose presentational components (`WelcomeVisual`, `AccountsVisual`, `QuickAddVisual`, `CategoriesVisual`, `RunwayVisual`, `ToolkitVisual`, `PrivacyVisual`). Theme-token styling only (`bg-accent-soft`, `text-accent`, `bg-bg-elev-2`, `text-fg-muted`, etc.) so they adapt to light/dark. lucide-react icons (already a dependency).
- **`src/components/ui/onboarding-slides.tsx`** — extend the slide model to `{ id, heading, body, example?, Visual }` (drop the bare `icon` field; the visual carries the imagery). Seven slides per the table above.
- **`src/components/ui/onboarding-dialog.tsx`** — render the visual-on-top layout: `<Visual />` panel, `DialogTitle` (heading, kept for Radix a11y), `DialogDescription` (body), optional example callout, then footer with clickable progress dots + Skip + Back/Next/Finish. Widen `DialogContent` to `max-w-xl`. Subtle keyed fade between slides via `tailwindcss-animate`.
- **No change** to `OnboardingProvider.tsx` (first-run trigger), `SettingsForm.tsx` (replay), or `settings-store.ts` (`hasSeenOnboarding`). The `{ open, onOpenChange }` contract is preserved.

## Data flow

`OnboardingProvider` (first run, gated on `hasSeenOnboarding`) **or** `SettingsForm` "Show tour again" → `OnboardingDialog` → reads `ONBOARDING_SLIDES`, renders the current slide's `Visual` + text → Skip/Finish calls `onOpenChange(false)`, which sets `hasSeenOnboarding = true`.

## Testing

A light render test (`onboarding-dialog.test.tsx`) matching the repo's vitest + testing-library setup: dialog open renders the first slide's heading; Next advances; the final slide shows "Finish". Keeps coverage honest without snapshotting visual internals.

## Out of scope

Interactive setup, deep-links into app screens, per-feature slides, and any change to when/where the tour triggers.
