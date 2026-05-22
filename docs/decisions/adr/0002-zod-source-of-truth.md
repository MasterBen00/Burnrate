# 0002 — Zod as single source of truth for types

**Status:** Accepted
**Date:** 2026-05-22

## Context

A Next.js app with Drizzle ORM, React Hook Form, server actions, and external export formats has many places where types live: Drizzle row inference, hand-written TypeScript interfaces, form schemas, API DTOs, JSON export schemas. Keeping these aligned by hand is the #1 source of "works in dev, broken in prod" bugs.

## Decision

**Zod schemas are the canonical type definition. All other types derive from them.**

- Domain Zod schemas live in `src/core/domain/<entity>.ts`.
- Feature-specific Zod schemas (action inputs, query results) live in `src/features/<feature>/dto.ts`.
- TypeScript types are derived via `z.infer<typeof Schema>`. We never hand-write a parallel `interface`.
- Drizzle column types are validated against Zod at the boundaries (server action input parse, query output parse) — the runtime check is the safety net.
- AI export shapes (Markdown frontmatter, JSON exports) are produced from typed entities and validated against their Zod schemas before write.

## Consequences

**Good:**
- One file to change when an entity gains a field.
- Runtime validation comes for free at every boundary.
- AI export format is enforced by code, not by hope.

**Bad:**
- Zod's compile-time type inference can be slow on very deep schemas. Mitigation: keep schemas shallow, compose with `.merge()` and `.extend()` rather than nesting deeply.
- Drizzle's `$inferSelect` is technically a separate type system; we treat it as private and re-validate to the Zod shape before returning from queries.

## Alternatives considered

- *Drizzle types as primary:* rejected because Drizzle types don't validate at runtime and don't compose with forms.
- *Hand-written TS + Zod runtime:* rejected — duplication, drift.
