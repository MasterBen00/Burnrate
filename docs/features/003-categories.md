# 003 — Categories

**Status:** Proposed
**Phase:** MVP
**Spec version:** 1.0

---

## Overview

Categorize transactions. Categories form a 2-level tree (parent → child). Each category has a `nature` (`mandatory`, `discretionary`, `income`, `transfer`) that drives downstream analytics (discretionary ratio, mandatory %, etc.).

## UX Goals

- Default tree seeded on first run; user productive immediately.
- Add/edit category from anywhere in the app via a slim popover.
- Color and icon visible everywhere a category is shown.

## Data Model

Lives in `categories` table. See `docs/db/SCHEMA.md`. `parentId` is null for top-level; non-null for children.

## API

### Server actions

- `createCategory(input) → Category`
- `updateCategory(id, input) → Category`
- `archiveCategory(id) → Category`
- `restoreCategory(id) → Category`
- `reorderCategories(ids: CategoryId[]) → void` (Phase 2; MVP uses `sortOrder` updated via `updateCategory`)

### Server queries

- `listCategories(includeArchived?) → CategoryTree[]`
- `categoryById(id) → Category | null`

`CategoryTree` is the typed tree shape:

```ts
type CategoryNode = Category & { children: CategoryNode[] };
```

## Default seed (created on onboarding)

| Category | Nature | Children |
|---|---|---|
| Food | discretionary | Groceries (mandatory), Dining Out, Coffee |
| Transport | mandatory | Fuel, Ride-hailing, Public transport |
| Rent | mandatory | – |
| Utilities | mandatory | Electricity, Internet, Mobile |
| Education | mandatory | Tuition, Books, Courses |
| Health | mandatory | Medicine, Doctor, Insurance |
| Family | mandatory | – |
| Savings | (transfer) | – |
| Entertainment | discretionary | Streaming, Games, Going out |
| Subscriptions | discretionary | – |
| Debt Payment | mandatory | – |
| Shopping | discretionary | Clothes, Electronics, Misc |
| Income | income | Salary, Freelance, Gift |
| Other | discretionary | – |

A child's `nature` overrides its parent's (so "Groceries" can be mandatory even though "Food" is discretionary).

## UX Flow

- `/categories` shows the tree. Top-level items expand to show children.
- Inline rename via double-tap.
- Drag-to-reorder deferred to Phase 2 (uses arrow buttons in MVP).
- Color picker uses a curated 12-color palette.
- Icon picker uses a curated Lucide subset (~40 icons).

## Edge Cases

- **Delete category that has transactions** → not allowed. Archive instead; transactions retain `categoryId`.
- **Move a category** between parents → allowed; `parentId` update only.
- **Loop creation** (set X's parent to one of X's descendants) → blocked at validation.
- **Deeper than 2 levels** → blocked at validation; UI doesn't expose nesting beyond level 2.

## Empty States

- New install: onboarding triggers seed.
- Existing user with no custom categories: tree shows the defaults only.

## Performance

- Tree fits in a single fetch (<100 categories).
- Re-render of the tree on update: <50ms.

## Mobile Behavior

- Tap-to-expand, tap-to-edit. Reorder via long-press handle (Phase 2).
- Add category from any transaction form via inline "+ New category" link.

## Analytics Implications

- `nature` drives the discretionary/mandatory split — the single most important downstream metric.
- Category names appear in every breakdown chart and every export.

## Export Implications

- "Category Breakdown" section in Markdown export.
- `categories` array in JSON export with nature tagged.
- Analyzers (`CategoryConcentration`, `RecurringDetector` cluster by category) depend on stable category IDs.

## Acceptance Criteria

1. Default seed populates on first run.
2. User can create, rename, recolor, change-icon, archive, and restore categories.
3. Hierarchy is at most 2 levels deep, enforced.
4. Cannot delete a category that has transactions; archive works.
5. Category `nature` changes are reflected in dashboard metrics within one revalidation cycle.

## Out of Scope (MVP)

- Drag reorder.
- Bulk operations.
- Importing categories from CSV.
- Custom natures beyond the four.

## Open Questions

_(none)_
