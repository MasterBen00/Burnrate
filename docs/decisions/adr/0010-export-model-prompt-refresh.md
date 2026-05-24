# 0010 - Export model registry refresh and prompt tightening

**Status:** Accepted
**Date:** 2026-05-25

## Context

F005 (Exports — the marquee feature) shipped in early MVP with a `modelTarget`
enum of five values: `claude-sonnet`, `claude-opus-1m`, `gpt-4o`, `gemini-1.5`,
and `generic`. The three prompt intents — general / survival-focus /
savings-focus — were calm, balanced, and model-agnostic, but generic enough
that downstream LLMs sometimes produced unanchored advice ("make coffee at
home") rather than referencing the export's actual structure.

By 2026-05-25 the model list is meaningfully stale:

- `gpt-4o` was superseded by GPT-5 in 2025.
- `gemini-1.5` was superseded by Gemini 2.5 (Pro / Flash) families.
- Claude versioning has advanced to Sonnet 4.6 and Opus 4.7.
- An entire open-weights tier (Llama 4, DeepSeek V3, Qwen3, Mistral Large 2)
  is now widely used for personal data analysis — both via hosted inference
  (Groq, Together, Fireworks) and locally (Ollama, LM Studio). Burnrate's
  AI-ready exports are explicitly aimed at users who pick their own model;
  ignoring the open-source tier is incoherent with that positioning.

## Decision

Refresh the `ModelTarget` enum to 11 current values across five families,
update `limits.tokenBudgets` to match each model's real context window, and
rewrite the three existing prompt intents (bumping version 1 → 2) while
adding two new intents.

### Model registry (new)

| Family       | Id                  |
|--------------|---------------------|
| Anthropic    | `claude-sonnet-4`   |
| Anthropic    | `claude-opus-4`     |
| OpenAI       | `gpt-5`             |
| OpenAI       | `gpt-5-mini`        |
| Google       | `gemini-2.5-pro`    |
| Google       | `gemini-2.5-flash`  |
| Open weights | `llama-4`           |
| Open weights | `deepseek-v3`       |
| Open weights | `qwen3`             |
| Open weights | `mistral-large-2`   |
| Fallback     | `generic`           |

Grouping is surfaced in the UI through a `MODEL_GROUPS` table in
`features/exports/dto.ts` and rendered via native `<optgroup>` in the
`ExportForm` model select — no new component primitive needed.

### Prompts

All five prompts share a tightened structural pattern:

1. Open with a one-line role declaration.
2. Reference the export's 11-section structure by name and number so the
   model can cite specific sections in its reply.
3. Embed the dynamic slots (`range_label`, `runway_label`, `net_flow_label`,
   `top_categories`).
4. Enumerate tasks (3–4 per prompt).
5. Add explicit ground rules: "if a number is not in the export, say so",
   "do not invent transactions", "use the currency in the export's metadata".
6. End with a `Reply in this shape:` output schema hint so responses are
   parseable without coupling to a specific model's formatting bias.

New intents:

- `subscription-audit` (v1) — surfaces autopilot drains. Authoritative on
  section 7 (recurring detected), augmented with subscription-shaped lines
  detected in section 5 (top 10 transactions) that aren't yet tracked.
- `month-comparison` (v1) — uses the export's built-in prior-period deltas
  (section 2 and section 4) to identify the three biggest swings and one
  runway-bending trend; explicitly told to stop and say so if prior-period
  numbers are absent.

Rewritten intents bump version to 2: `general` (general-analysis),
`survival-focus`, `savings-focus`.

### What we explicitly chose not to do

- **No per-model prompt variants.** Tailoring formatting hints per family
  (Claude's `<task>` tags, GPT's JSON scaffolds, Llama's explicit role
  anchoring) would 5× the prompts to maintain. Model-agnostic prompts work
  on all 11 targets; users wanting model-specific framing can wrap the
  export themselves.
- **No prompt-content dependence on `modelTarget`.** `modelTarget` continues
  to influence only the token budget and the UI label. Prompt rendering
  remains a pure function of intent and slots.
- **No new sections in the export.** This change is to the *prompt* and
  *model registry* surface only; the 11-section export format is unchanged
  and the JSON schema version stays at `1.0.0`.

## Consequences

**Positive**

- Default token budgets are now realistic — no more conservative collapse
  triggering on Gemini 2.5 Pro (1M context) or GPT-5 (~400K) when the export
  is well under their real ceiling.
- Open-weights users have first-class options in the picker. Aligns the
  product with its stated "you pick the model" stance.
- Prompts reference the export's actual section structure, reducing the
  failure mode where the LLM invents advice unmoored from the data.
- Output schemas in each prompt make responses easier to copy back into
  Burnrate notes or other tools without per-model re-templating.

**Negative / trade-offs**

- Eleven items in the picker is a longer list than five. Optgroup mitigates
  but does not eliminate the choice burden. If a future analytic shows
  users mostly stay on the default (`claude-sonnet-4`), revisit.
- Prompt rewrites change the *shape* of LLM responses for existing users
  who had grown used to v1. Mitigated by the version bump (v2) — anyone
  who cares can compare with git history.

**Reversal cost**

Low. Adding/removing a model is a Zod-enum tweak plus a `tokenBudgets`
entry. Reverting a prompt to its v1 body is a single-file change.

## Alternatives considered

- **Keep the existing 5 models, just rename to current versions.** Rejected
  because it leaves the open-source tier unrepresented, which is at odds
  with the product's "you pick the model" positioning.
- **Drive prompt content from `modelTarget` (per-model variants).**
  Rejected as overengineering — see "What we explicitly chose not to do".
- **Move prompts out of TypeScript into Markdown files.** Rejected: would
  require a custom loader and the current TS-module registry is already
  versioned, typed, and trivially testable. Anti-overengineering rule:
  add abstraction only when the second use case exists.

## References

- `src/features/exports/dto.ts` — `ModelTargetSchema`, `PromptIntentSchema`,
  `MODEL_GROUPS`.
- `src/core/config/limits.ts` — `tokenBudgets`.
- `src/core/ai/prompts/` — five template modules.
- `src/core/ai/prompts/__tests__/prompts.test.ts` — registry coverage,
  grounding-rule presence, output-schema presence.
- `docs/exports/AI_EXPORT_SPEC.md` — "Supported target models" table and
  updated section 11.
