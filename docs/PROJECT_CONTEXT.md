# Project Context

## Name

**Burnrate** — a personal money management web application.

## Vision

A calm, mobile-first, offline-capable spending tracker whose primary output is **AI-ready financial exports**. The app does not run AI. It produces structured artifacts (Markdown, JSON, PDF) that a user pastes into ChatGPT, Claude, or Gemini for analysis. The app's job is to capture clean financial signal; the LLM's job is to interpret it.

## Primary goals

1. **Financial awareness** — make spending visible and emotionally grounded.
2. **Spending control** — quick-add expenses with minimum friction.
3. **Survival budgeting** — show runway, burn, and how long current cash lasts.
4. **Behavioral analysis** — surface patterns (late-night spend, post-payday spikes, subscription bloat).
5. **AI-ready exports** — produce intelligence-grade structured context for external LLMs.

## Non-goals (in v1, and probably forever)

- Accounting / double-entry bookkeeping.
- Tax reporting.
- Multi-user collaboration.
- Investment tracking, stocks, crypto portfolio analysis.
- In-app AI inference, on-device LLMs, automated insights.
- Enterprise dashboards or finance-team workflows.

## Product feel

Like Linear meets a modern fintech dashboard. Minimal. Fast. Friction-free. Mobile-first. Calm color palette, generous whitespace, dense but never noisy.

## Who is it for

A single user (the maintainer) initially, with architecture extensible to authenticated multi-user later. Design assumes: solo developer, mobile-primary usage, Bangladesh-localized financial habits (BDT default, bKash/Nagad wallet awareness) — but not BDT-only. Multi-currency is supported from day one.

## Why now

Personal finance apps optimize for either accounting (YNAB, GNUCash) or marketing-driven engagement (Mint successors). Neither produces structured context an LLM can reason about. The frontier of personal finance is LLM-assisted reflection, but the data is locked in formats designed for humans. Burnrate fills the gap.

## Distribution

PWA on Vercel free tier. Personal-use URL. No marketing site, no waitlist. The maintainer is the first user; anything beyond that is bonus.

## Success criteria for v1 (MVP)

- The maintainer logs ≥1 expense per day for 30 days without the app getting in the way.
- A monthly Markdown export, pasted into Claude, produces useful analysis in one shot.
- App works on a flaky mobile connection without losing data.

## Constraints

- Vercel free tier — no long-running background processes, no persistent filesystem.
- Turso free tier — DB size and connection limits respected.
- Solo developer — every subsystem must justify its runtime cost **and** cognitive cost.
- AI-session-friendly — every code change touches docs in the same session.
