# 003 - Categories

**Status:** Implemented (MVP + icon picker)
**Phase:** MVP
**Spec version:** 1.1

---

## Overview

Categorize transactions. Categories form a 2-level tree (parent -> child). Each category has a `nature` (`mandatory`, `discretionary`, `income`, `transfer`) that drives downstream analytics (discretionary ratio, mandatory %, etc.).

## UX Goals

- Default tree seeded on first run; user productive immediately.
- Add/edit category from the `/categories` page.
- Color visible everywhere a category is shown.
- Curated Lucide icon picker for add/edit flows.

## Data Model

Lives in `categories` table. See `docs/db/SCHEMA.md`. `parentId` is null for top-level; non-null for children.

## API

### Server actions

- `createCategory(input) -> Category`
- `updateCategory(input) -> void`
- `archiveCategory(id) -> void`
- `restoreCategory(id) -> void`
- `reorderCategories(ids: CategoryId[]) -> void` (Phase 2; MVP uses `sortOrder` updated via `updateCategory`)

### Server queries

- `listCategories(includeArchived?) -> Category[]`
- `listCategoryTree(includeArchived?) -> CategoryNode[]`
- `categoryById(id) -> Category | null`

`CategoryTree` is the typed tree shape:

```ts
type CategoryNode = Category & { children: CategoryNode[] };
```

## Default seed (created on onboarding)

| Category | Nature | Children |
|---|---|---|
| Food | discretionary | Groceries (mandatory), Dining Out, Coffee |
| Transport | mandatory | Fuel, Ride-hailing, Public transport |
| Rent | mandatory | - |
| Utilities | mandatory | Electricity, Internet, Mobile |
| Education | mandatory | Tuition, Books, Courses |
| Health | mandatory | Medicine, Doctor, Insurance |
| Family | mandatory | - |
| Savings | transfer | - |
| Entertainment | discretionary | Streaming, Games, Going out |
| Subscriptions | discretionary | - |
| Debt Payment | mandatory | - |
| Shopping | discretionary | Clothes, Electronics, Misc |
| Income | income | Salary, Freelance, Gift |
| Other | discretionary | - |

A child's `nature` overrides its parent's (so "Groceries" can be mandatory even though "Food" is discretionary).

## UX Flow - Add category

- `/categories` shows a one-screen add form.
- Fields: name, optional parent, nature, icon, color.
- Color picker uses the curated 12-color palette in `src/features/categories/labels.ts`.
- Submit calls `createCategory`, then revalidates `/categories` and `/`.

## UX Flow - Edit category

1. `/categories` shows each node as a `CategoryCard`.
2. "Edit" expands an inline form on that card.
3. Fields: name, parent, nature, icon, and color.
4. Submit calls the existing `updateCategory` server action and revalidates `/categories` and `/`.
5. Archive/restore stays on the same card and continues to preserve historical transactions.

Parent reassign is exposed only when a category has no children. This prevents the UI from moving a parent-with-children below another parent and accidentally creating depth-3 data.

## Edge Cases

- **Delete category that has transactions** -> not allowed. Archive instead; transactions retain `categoryId`.
- **Move a category** between parents -> allowed for leaf categories; `parentId` update only.
- **Loop creation** (set X's parent to one of X's descendants) -> blocked at validation.
- **Deeper than 2 levels** -> blocked at validation; UI doesn't expose nesting beyond level 2.

## Empty States

- New install: onboarding triggers seed.
- Existing user with no custom categories: tree shows the defaults only.

## Performance

- Tree fits in a single fetch (<100 categories).
- Re-render of the tree on update: <50ms.

## Mobile Behavior

- Tap Edit on a category card to open the inline edit form.
- Add category from transaction form via inline "+ New category" link remains future work.

## Analytics Implications

- `nature` drives the discretionary/mandatory split - the single most important downstream metric.
- Category names appear in every breakdown chart and every export.

## Export Implications

- "Category Breakdown" section in Markdown export.
- `categories` array in JSON export with nature tagged.
- Analyzers (`CategoryConcentration`, `RecurringDetector`) cluster by category and depend on stable category IDs.

## Acceptance Criteria

1. Default seed populates on first run.
2. User can create, rename, recolor, change nature, reparent leaf categories, archive, and restore categories.
3. Hierarchy is at most 2 levels deep, enforced.
4. Cannot delete a category that has transactions; archive works.
5. Category `nature` changes are reflected in dashboard metrics within one revalidation cycle.

## Out of Scope

- Drag reorder.
- Bulk operations.
- Importing categories from CSV.
- Custom natures beyond the four.

## Open Questions

_(none)_
