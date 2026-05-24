import { v7 as uuidv7 } from 'uuid';
import type { Category, CategoryNode } from '@/core/domain/category';
import type { CreateCategoryInput } from './dto';
import { nowIso } from '@/core/lib/dates';

/**
 * Pure helpers. No I/O. Testable as plain functions.
 */

export function buildCategoryRow(input: CreateCategoryInput, userId: string): Category {
  const now = nowIso();
  return {
    id: uuidv7(),
    userId,
    name: input.name,
    parentId: input.parentId ?? null,
    nature: input.nature,
    icon: input.icon ?? null,
    color: input.color ?? null,
    sortOrder: input.sortOrder ?? 0,
    archivedAt: null,
    createdAt: now,
    updatedAt: now,
  };
}

/**
 * Compose flat category rows into a 2-level tree. Sort siblings by (sortOrder, name).
 * Determinism: same input → same output (`localeCompare` is stable for ASCII names).
 */
export function buildTree(categories: readonly Category[]): CategoryNode[] {
  const byId = new Map<string, CategoryNode>(
    categories.map((c) => [c.id, { ...c, children: [] as CategoryNode[] }]),
  );
  const roots: CategoryNode[] = [];
  for (const node of byId.values()) {
    if (node.parentId && byId.has(node.parentId)) {
      byId.get(node.parentId)!.children.push(node);
    } else {
      roots.push(node);
    }
  }
  const sort = (arr: CategoryNode[]) => {
    arr.sort((a, b) => a.sortOrder - b.sortOrder || a.name.localeCompare(b.name));
    for (const n of arr) sort(n.children);
  };
  sort(roots);
  return roots;
}

/**
 * Flat ordered list following tree-traversal order. Useful for selectors:
 * parents come first, then their immediate children indented.
 */
export type FlatCategory = Category & { depth: 0 | 1 };

export function flattenTree(nodes: readonly CategoryNode[]): FlatCategory[] {
  const out: FlatCategory[] = [];
  for (const n of nodes) {
    const { children, ...rest } = n;
    out.push({ ...rest, depth: 0 });
    for (const c of children) {
      const { children: _g, ...c2 } = c;
      out.push({ ...c2, depth: 1 });
    }
  }
  return out;
}

/**
 * The proposed parent must be a root (parentId === null). MVP enforces a max depth of 2.
 */
export function validateDepth(
  proposedParentId: string | null,
  allCategories: readonly Category[],
): { ok: true } | { ok: false; reason: string } {
  if (proposedParentId === null) return { ok: true };
  const parent = allCategories.find((c) => c.id === proposedParentId);
  if (!parent) return { ok: false, reason: 'Parent not found' };
  if (parent.parentId !== null) return { ok: false, reason: 'Hierarchy may not exceed 2 levels' };
  return { ok: true };
}

/**
 * Setting `proposedParentId` on `updatingId` must not introduce a cycle.
 * In practice, with depth ≤ 2 the only cycle risk is a category becoming its own parent.
 * Implementation is still general so it remains correct if depth limits ever change.
 */
export function validateNoCycle(
  updatingId: string,
  proposedParentId: string | null,
  allCategories: readonly Category[],
): { ok: true } | { ok: false; reason: string } {
  if (proposedParentId === null) return { ok: true };
  if (proposedParentId === updatingId) return { ok: false, reason: 'A category cannot be its own parent' };
  let cursor: Category | undefined = allCategories.find((c) => c.id === proposedParentId);
  const seen = new Set<string>();
  while (cursor) {
    if (cursor.id === updatingId) return { ok: false, reason: 'This change would create a cycle' };
    if (seen.has(cursor.id)) return { ok: true }; // already-broken data; don't infinite-loop
    seen.add(cursor.id);
    if (cursor.parentId === null) return { ok: true };
    cursor = allCategories.find((c) => c.id === cursor!.parentId);
  }
  return { ok: true };
}
