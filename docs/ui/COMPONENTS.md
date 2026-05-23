# Component Catalog

Populated as components land. Each component documents: where it lives, what it does, props, and the screens that use it.

---

## Format for entries

```markdown
### `<ComponentName>`

- **Path:** `src/components/ui/<file>.tsx` or `src/features/<feature>/components/<server|client>/<file>.tsx`
- **Kind:** server | client
- **Purpose:** one sentence.
- **Props:** typed signature or link to dto.ts.
- **Used by:** list of screens / parent components.
- **Notes:** any non-obvious behavior, accessibility considerations, or dependencies.
```

---

## Primitives (shadcn - installed but not customized)

`Button`, `Input`, `Label`, `Select`, `Dialog`, `Sheet`, `Popover`, `Tabs`, `Card`, `Table`, `DropdownMenu`, `Toast`, `Tooltip`, `Skeleton`, `Separator`, `Badge`.

These are documented in shadcn's own docs; we only document them here if we modify the default.

### `Button`, `Card`, `Input`, `Select`, `Label`

- **Path:** `src/components/ui/*.tsx`
- **Kind:** shared primitives
- **Purpose:** Paper & Ink-styled primitives for the desktop redesign.
- **Props:** Existing shadcn-compatible props.
- **Used by:** All primary app screens.
- **Notes:** Buttons are pill-shaped by default, cards carry a hairline border, and form controls use warm elevated paper surfaces. Labels are compact uppercase metadata.

## Project components

### `AccountCard`

- **Path:** `src/features/accounts/components/client/AccountCard.tsx`
- **Kind:** client
- **Purpose:** Displays an account summary with inline name/type editing plus archive/restore controls.
- **Props:** `{ account: AccountWithBalance }` from `src/features/accounts/dto.ts`.
- **Used by:** `/accounts` via `AccountsList`.
- **Notes:** Balance is still derived server-side by `listAccountsWithBalances`; the card only edits basic account metadata through existing server actions.

### `CategoryCard`

- **Path:** `src/features/categories/components/client/CategoryCard.tsx`
- **Kind:** client
- **Purpose:** Displays a category node with inline editing for name, parent, nature, icon, and color plus archive/restore controls.
- **Props:** `{ category: CategoryNode; rootOptions: RootCategoryOption[]; depth?: 0 | 1 }`.
- **Used by:** `/categories` via `CategoryTree`.
- **Notes:** Parent reassignment is disabled for categories with children to keep the UI from creating depth-3 trees. Icon editing uses the curated Lucide list in `src/features/categories/labels.ts`.

### `CategoryIcon`

- **Path:** `src/features/categories/components/client/CategoryIcon.tsx`
- **Kind:** client
- **Purpose:** Renders a stored category icon name as a Lucide icon with a safe fallback.
- **Props:** `{ name: string | null; className?: string }`.
- **Used by:** `/categories` add/edit forms and category cards.
- **Notes:** Only curated icon names from `CATEGORY_ICON_OPTIONS` should be written by UI.

### `DashboardCharts`

- **Path:** `src/features/dashboard/components/client/DashboardCharts.tsx`
- **Kind:** client
- **Purpose:** Dynamically loads Recharts-based dashboard visualizations so the dashboard route does not pay the chart bundle on first load.
- **Props:** `CashflowChartIsland` accepts `{ points: CashflowPoint[]; currency: string }`; `CategoryDonutIsland` accepts `{ items: DashboardData['categoryBreakdown']; currency: string }`.
- **Used by:** `/dashboard`.
- **Notes:** Keeps chart rendering client-only with small loading placeholders.

### `MetricsCards`

- **Path:** `src/features/dashboard/components/server/MetricsCards.tsx`
- **Kind:** server
- **Purpose:** Renders the dashboard's headline runway hero plus compact secondary metric cards.
- **Props:** `{ metrics: DashboardMetrics; currency: string }`.
- **Used by:** `/dashboard`.
- **Notes:** Runway days are a presentation-only conversion from `metrics.runwayMonths`; the underlying analytics output is unchanged. Visual tone changes at <30 days, <90 days, and stable-buffer ranges.

### `DevServiceWorkerCleanup`

- **Path:** `src/app/_components/DevServiceWorkerCleanup.tsx`
- **Kind:** server
- **Purpose:** Injects a development-only head script that unregisters stale localhost PWA service workers and clears caches before hydration.
- **Props:** none.
- **Used by:** root layout.
- **Notes:** Production returns `null`; this only exists to prevent old Workbox precache manifests from breaking Next dev refreshes.

## Planned

- `MoneyDisplay`
- `BurnCard`
- `CashflowChart`
- `CategoryBreakdownDonut`
- `CategoryPill`
- `QuickAddSheet`
- `RangePicker`
- `RecentTransactions`
- `TransactionList`
- `TransactionRow`
- `ExportForm`
- `ExportPreview`
- `PromptSnippet`
