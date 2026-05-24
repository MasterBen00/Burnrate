# Project Context

## Name

**Burnrate** — a personal money management web application.

## Vision

**Current product direction:** F008 multi-user/auth. Burnrate is live for the maintainer, and the next step is making the same hosted instance safe for friends/family through authentication, per-user data isolation, account deletion/export, legal pages, and minimal admin tooling.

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
- Multi-user collaboration / shared household budgets. F008 adds separate authenticated users with isolated data, not shared data scopes.
- Investment tracking, stocks, crypto portfolio analysis.
- In-app AI inference, on-device LLMs, automated insights.
- Enterprise dashboards or finance-team workflows.

## Product feel

Like Linear meets a modern fintech dashboard. Minimal. Fast. Friction-free. Mobile-first. Calm color palette, generous whitespace, dense but never noisy.

## Who is it for

Initially the maintainer, then trusted friends/family using the same hosted instance with strict per-user isolation. Design assumes: solo developer, mobile-primary usage, Bangladesh-localized financial habits (BDT default, bKash/Nagad wallet awareness) — but not BDT-only. Multi-currency is supported from day one.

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
