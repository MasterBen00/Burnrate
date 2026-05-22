# MVP Scope (locked)

## One-sentence definition

The MVP is **Track + Export, lean**: expense logging, basic accounts and categories, a dashboard with daily/monthly burn, and Markdown + JSON exports with prompt generation.

## In scope

| Area | What ships |
|---|---|
| Entities | `transactions`, `accounts`, `categories` (no recurring, debt, subscriptions, installments). |
| Transaction kinds | `expense`, `income`, `transfer` only. `recurring_instance`, `installment_payment`, `debt_payment` exist in the schema but unused in MVP. |
| UI | Dashboard, Quick-add, Transaction history, Categories, Accounts, Export center, Settings (minimal). |
| Analytics | Daily burn, monthly burn, runway, category breakdown, top transactions, cashflow line. |
| Exports | Markdown + JSON. PDF and CSV deferred. |
| Storage | Turso primary, Dexie read-cache. Mutations require online connection in MVP. |
| PWA | Manifest + service-worker shell only. Full offline writes are Phase 2. |
| Auth | None. Single user. Personal-URL deployment on Vercel. |

## Explicitly out of scope (do not build in MVP)

- Recurring/subscription/debt/installment logic.
- Receipt attachments, location capture.
- Tags (UI + relations exist in schema, but no UI to manage them — they can be set programmatically for testing).
- PDF reports.
- Offline write queue (Dexie outbox table exists but unused in MVP).
- Conflict resolution.
- Behavioral analyzers (late-night spend, post-payday spike, etc.).
- Calendar heatmaps.
- Encrypted exports.
- Biometric lock.

## MVP success criteria

1. Maintainer logs ≥1 transaction per day for 30 consecutive days.
2. One monthly Markdown export, pasted into Claude or ChatGPT, produces useful financial analysis with no follow-up prompting.
3. Dashboard loads on a mid-range mobile device in <2s on a 4G connection.
4. Zero data loss across 30 days of usage.
5. No more than 5 production errors logged in the first 30 days (Vercel logs).

## When to expand scope

Never mid-sprint. Scope changes go through a new ADR and an update to this file. If a feature feels essential but isn't here, add it to `docs/future/FUTURE_IDEAS.md` and discuss in the next planning session.
