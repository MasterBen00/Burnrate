# Screens

The screen inventory. Each screen has a route, primary purpose, and the data it needs.

---

## Navigation tree

```
/                       Dashboard (default)
/transactions           Transaction history
/add                    Quick add (mobile bottom-sheet style overlay; route for deep-linking)
/accounts               Accounts management
/categories             Categories management
/exports                Export center
/exports/[id]           Export viewer (re-download / copy)
/settings               Settings (minimal in MVP)
/onboarding             First-run flow (one-time)
```

Mobile bottom nav: Dashboard, Add (centered FAB), Transactions, More (menu drawer with the rest).

## Screen detail

### Dashboard `/`

- **Purpose:** at-a-glance financial state.
- **Data:** current period burn (day, week, month), runway, top categories, cashflow line, last 5 transactions.
- **Components:** `BurnCard ×3`, `CashflowChart`, `CategoryBreakdownDonut`, `RecentTransactions`.
- **Empty state:** "Log your first expense to see your dashboard come alive." With a CTA to `/add`.

### Quick Add `/add`

- **Purpose:** sub-3-second expense logging on mobile.
- **Behavior:** opens as a bottom sheet over the previous screen on mobile; as a centered dialog on desktop.
- **Fields:** amount (numeric keyboard auto-focused), type (Expense default), category (typeahead), account (last-used default), date (today default), note (collapsed by default).
- **Keyboard:** Enter submits, Esc cancels, Tab moves through fields.
- **Empty state:** if user has no accounts/categories yet, redirects to onboarding.

### Transaction history `/transactions`

- **Purpose:** searchable, filterable list of all transactions.
- **Filters:** date range, category, account, kind, tag.
- **Layout:** virtualized list on mobile, table on desktop.
- **Row tap:** opens the edit dialog.
- **Empty state:** "No transactions match your filters."

### Accounts `/accounts`

- **Purpose:** manage accounts/wallets and view balances.
- **Layout:** list of cards, each showing name, type, current balance (derived), small sparkline of net change over last 30 days.
- **Actions:** add, edit, archive.

### Categories `/categories`

- **Purpose:** manage the category tree.
- **Layout:** parents at top level, children nested. Drag to reorder (Phase 2).
- **Actions:** add, edit, archive, recolor, change icon.

### Export center `/exports`

- **Purpose:** generate an AI-ready export.
- **Form:** range picker, format toggle (Markdown / JSON), target model selector (Claude / GPT / Gemini / Generic), intent selector (General analysis / Anomaly focus / Savings focus / Survival focus).
- **Output:** preview pane, download button, copy button, "Open in ChatGPT/Claude" pre-fill helper (Phase 2).
- **History:** last 5 exports re-downloadable.

### Export viewer `/exports/[id]`

- **Purpose:** view and re-download a generated export.
- **Layout:** rendered Markdown on the left, raw on the right, prompt snippets at the bottom.

### Settings `/settings` (MVP)

- Currency, timezone, default account, dark mode toggle.
- "Export full database (JSON)" — local backup.
- "Reset app" — destructive, confirmed twice.

### Onboarding `/onboarding`

- **Purpose:** first-run only. Sets currency, timezone, creates two default accounts (Cash, bKash) and the default category tree.
- Three steps max.

## Responsive breakpoints

- `sm` (640px+): single-column with denser spacing.
- `md` (768px+): two-column dashboard, table-style transactions.
- `lg` (1024px+): full sidebar nav, three-column dashboard.

Default is mobile (no media query).
