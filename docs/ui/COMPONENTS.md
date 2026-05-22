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

## Primitives (shadcn — installed but not customized)

`Button`, `Input`, `Label`, `Select`, `Dialog`, `Sheet`, `Popover`, `Tabs`, `Card`, `Table`, `DropdownMenu`, `Toast`, `Tooltip`, `Skeleton`, `Separator`, `Badge`.

These are documented in shadcn's own docs; we only document them here if we modify the default.

## Project components (to be added as built)

_None yet — populated during F001+ implementation._

Planned (MVP):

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
- `AccountCard`
- `CategoryTree`
- `ExportForm`
- `ExportPreview`
- `PromptSnippet`
