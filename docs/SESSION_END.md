# Session End Protocol

**Mandatory before signing off.** Skipping this is how AI memory rots. Doc updates happen **before** the code commit, not after.

---

## 1. Update `docs/progress/CURRENT_STATE.md`

Update all five sections:

- **Completed** — what landed this session.
- **In Progress** — what's started but not done (with a clear hand-off note).
- **Blocked** — anything stuck and why.
- **Next Recommended Step** — what the next session should pick up.
- **Known Issues** — any new bug, regression, or rough edge introduced.

## 2. Append to `docs/progress/SESSION_LOG.md`

One line, no more:

```
YYYY-MM-DD · <task or feature> · <one-sentence outcome>
```

## 3. Log decisions

If this session introduced an architectural decision (new pattern, library choice, schema change, abandoned approach), write a new ADR:

- Path: `docs/decisions/adr/NNNN-<kebab-slug>.md`.
- Template: see `docs/decisions/DECISIONS.md`.
- Add the new row to the index in `DECISIONS.md`.

ADRs are append-only. If a decision is reversed, write a new ADR that supersedes the old one — never edit the original.

## 4. Record drift and shortcuts

This is the rule that prevents silent rot. If during the session you:

- Took a shortcut (a `// TODO`, a hardcoded value, a skipped edge case),
- Violated a rule in `CONVENTIONS.md` under time pressure,
- Discovered the docs no longer match reality,

then write it under **Known Issues** in `CURRENT_STATE.md` with a one-line explanation and a follow-up task in `TASKS.md`. Do not leave undocumented drift.

## 5. Update specs that changed shape

- If schema changed → `docs/db/SCHEMA.md` updated.
- If a feature's data model, API, or UX changed → its `docs/features/NNN-*.md` updated.
- If a new analyzer or formatter landed → `docs/exports/AI_EXPORT_SPEC.md` / `EXPORT_PIPELINE.md` updated.
- If a new component pattern landed → `docs/ui/COMPONENTS.md` updated.

## 6. Move tasks

- Done items in `TASKS.md` move to the **Done** column with the completion date.
- New tasks identified during the session go to **Backlog**.

## 7. Verify

Before committing:

- `pnpm typecheck` (or `npm run typecheck`) passes.
- `pnpm lint` passes.
- `pnpm build` passes (only required if production-relevant code changed).

If any of these fail and you cannot fix them this session, document the failure under Known Issues and stop. Do **not** commit broken code.

## 8. Commit

One commit per session for docs + code is fine if they're tightly related. Otherwise split:

```
chore(docs): session N — <summary>
feat(<feature>): <summary>
```

---

## Anti-pattern: "I'll update docs next session"

No. The cost of writing docs while context is fresh is minutes. The cost of reconstructing it later is hours. Docs first, commit second.
