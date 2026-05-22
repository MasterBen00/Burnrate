# NNN — <Feature Name>

**Status:** Proposed | In Progress | Done | Deprecated
**Phase:** MVP | Phase 2 | Phase 3
**Owner:** (session date)
**Spec version:** 1.0

---

## Overview

One paragraph: what this feature is and what problem it solves for the user.

## UX Goals

- Bullet list of the experience qualities this feature must deliver (e.g., "Sub-3-second expense logging", "Works one-handed on mobile").

## Data Model

What entities and fields this feature touches. Link to `docs/db/SCHEMA.md` sections; only describe new fields here.

## API

- **Server actions:** list with input/output shapes (link to `dto.ts` once it exists).
- **Server queries:** list with input/output shapes.
- **Route handlers:** rare; document if used.

## UX Flow

Step-by-step description of the primary path. Diagrams welcome.

## Edge Cases

Bullet list. Some defaults to consider:
- What if no data?
- What if the network fails mid-flow?
- What if the user enters an extreme value?
- What if the related entity (category, account) is deleted?

## Empty States

What the user sees when the feature has no data yet, and how we encourage their first action.

## Performance

- Initial render budget (ms on mid-range mobile).
- Network round-trips.
- Bundle impact.
- Specific optimizations (virtualization, lazy load).

## Mobile Behavior

How this feature differs on mobile vs desktop. Touch targets, gestures, keyboards, viewport considerations.

## Analytics Implications

What this feature contributes to the analytics surface. Which metrics in `core/analytics/metrics/` consume its data.

## Export Implications

How this feature's data appears in AI exports. Which analyzers consume it. Whether new analyzers or formatter sections are needed.

## Acceptance Criteria

Numbered list of demonstrable conditions that mean the feature is done. The Session End protocol checks these before marking complete.

## Out of Scope

What this feature explicitly does NOT do. Helps prevent scope creep mid-implementation.

## Open Questions

Anything unresolved. Should be empty by the time work starts.
