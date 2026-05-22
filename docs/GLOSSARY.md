# Glossary (quick reference)

For full definitions with formulas and edge cases, see `docs/architecture/DOMAIN_GLOSSARY.md`.

- **Burn rate** — average spend per day (daily) or per month (monthly).
- **Runway** — `cash_on_hand / monthly_burn`, expressed in months.
- **Discretionary spend** — spend in non-essential categories (Entertainment, dining, shopping).
- **Mandatory spend** — spend in essential categories (Rent, utilities, groceries, medicine, debt).
- **Anomaly** — a transaction whose amount is statistically unusual for its category and period.
- **Export artifact** — the structured output of the export pipeline (Markdown, JSON, CSV, PDF).
- **Analysis bundle** — the in-memory result of running all analyzers over a transaction set.
- **Outbox** — Dexie table of pending mutations awaiting sync to Turso.
- **Sync engine** — the worker that drains the outbox.
- **Survival forecast** — projected runway under current spending trajectory.
