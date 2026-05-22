# Example Exports

Reference outputs the export pipeline must be able to produce. These are used for:

- Manual verification during development.
- Determinism tests (the formatter's snapshot tests reference these).
- Prompt iteration (paste into Claude/GPT to test what produces useful analysis).
- Onboarding new AI sessions ("here's what the output looks like").

## Files

- `small-export.md` — 1 week, ~15 transactions. Tests structure with sparse data.
- `medium-export.md` — 1 month, ~80 transactions. Realistic everyday case.
- `large-export-chunked.md` — 1 year, ~1000 transactions. Triggers chunking; this file is the first chunk.
- `anonymized-export.md` — names/notes replaced with placeholders for sharing publicly.

## Regenerating examples

When the canonical format changes, regenerate these files from fixture data:

```bash
pnpm tsx scripts/regenerate-examples.ts
```

(Script lands in Phase 1 alongside the formatter.)

## Style for examples

- Use realistic but fictional data. No identifying information.
- Currency: BDT.
- Range: relative to a fixed reference date so examples are stable across regenerations.
- Random seed: 42 in fixture generation, so examples are deterministic.
