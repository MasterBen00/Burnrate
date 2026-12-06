# Decisions Log

Architectural Decision Records (ADRs). Append-only. To reverse a decision, write a new ADR that supersedes the old one.

## Template

Every ADR follows this shape:

```markdown
# NNNN — <Title>

**Status:** Accepted | Superseded by ADR-NNNN | Deprecated
**Date:** YYYY-MM-DD
**Context:** What forces are at play, what we're choosing between.
**Decision:** What we decided, stated as imperative ("We use X").
**Consequences:** What follows from this decision — good and bad.
**Alternatives considered:** Briefly, what else was on the table and why we rejected each.
```

---

## Index

| # | Title | Status |
|---|---|---|
| 0001 | Hybrid data architecture (Turso primary, Dexie cache + outbox) | Accepted |
| 0002 | Zod as single source of truth for types | Accepted |
| 0003 | Outbox-based sync, last-write-wins, no version vectors in MVP | Accepted |
| 0004 | Vertical feature slices over horizontal layers | Accepted |
| 0005 | No in-app AI; exports only | Accepted |
| 0006 | `@ducanh2912/next-pwa` for PWA on Next.js 15 | Accepted |
| 0007 | React PDF for PDF export rendering | Accepted |
| 0008 | Forward balance projection model (baseline net + recurring fire offset) | Accepted |
| 0009 | Better Auth for multi-user hosted service mode | Accepted |
| 0010 | Export model registry refresh and prompt tightening | Accepted |
| 0011 | Statement import provenance and undo | Accepted |
