# Markdown Format Reference

Implementation reference for the Markdown formatter. Section-by-section style rules. Keep this in sync with `AI_EXPORT_SPEC.md`.

---

## Top-level header

```
# Burnrate Export · {range_label} · {generated_at}
```

- `range_label`: human-friendly: `May 2026`, `2026-05-01 → 2026-05-22`, `Last 30 days`.
- `generated_at`: ISO 8601 UTC, e.g. `2026-05-22T14:32:18Z`.

## Header metadata block

A blockquote with bullet-style metadata pairs separated by `·`. One line.

```
> **Schema:** 1.0.0  ·  **Currency:** BDT  ·  **Timezone:** Asia/Dhaka  ·  **Transactions:** 142  ·  **Token estimate:** ~3,400
```

## Section headers

- Numbered (`## 1. ...`).
- Title-cased.
- Numbers reflect canonical order from `AI_EXPORT_SPEC.md` regardless of which sections are present.

## TL;DR

- Plain text paragraph. No bullets.
- Maximum 3 sentences. Style: terse, declarative.
- If no activity: "No transactions in this period."

## Tables

- Standard markdown tables.
- Right-align numerical columns (Markdown extension, supported by most renderers and LLMs alike): `|---:|`
- Currency: prefix with symbol (`৳`), no decimals for BDT (minor units suppressed in display).
- Percentages: integer percent (`31%`) unless precision matters (savings rate `-8%` is fine; ratios at 2-decimal `0.34`).
- Delta column: signed (`+20%`, `-4%`).

## Numbers

- Use thousands separators (`12,400`).
- Negative values prefixed with `-`, never parenthesized.
- "Infinity" or "None" for divide-by-zero results, never `NaN` or empty.

## Lists

- Bullet style: `-` (hyphen + space).
- Indentation: 2 spaces per level.

## Code blocks

- Cashflow ASCII tables and sparklines in fenced code blocks with no language tag.
- The "Raw Transactions" pipe-delimited rows go in a fenced block.

## Sparklines

Use these characters (8 levels): `▁▂▃▄▅▆▇█`. Negative net flow uses lowercase: not implemented; we use signed magnitudes only.

## Empty sections

If a section has no content (no anomalies detected, no behavioral signals), include the section header with `_No findings in this period._` underneath. Never omit a numbered section silently — the LLM uses the structure as a checklist.

## Collapsed sections

When the formatter collapses a section due to token budget:

```
## 10. Raw Transactions

> Section collapsed for token budget. {N} transactions in range. Switch to a higher-context model or download chunked output to see all rows.
```

## Pre-built prompts

Each prompt in its own blockquote:

```
> **Prompt A — General analysis**
> You are a calm, practical personal-finance coach. ...
```

Maximum 5 prompts. Three is the default.

## Whitespace and trailing

- Single blank line between sections.
- No trailing whitespace on lines.
- File ends with one newline, no more.

## Determinism rules

- Iterating over `Map`/`Set`: sort keys lexicographically before serialization.
- Date formatting: always ISO; never locale-dependent.
- Number formatting: always en-US locale for grouping (commas), regardless of user locale, because LLMs are calibrated on en-US.
