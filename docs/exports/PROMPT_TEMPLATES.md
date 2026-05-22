# Prompt Templates

The library of prompt templates lives in `src/core/ai/prompts/` as markdown files with `{{slots}}`. This doc indexes them and explains their evolution.

---

## Template anatomy

```
---
id: general-analysis
version: 1
intent: general
description: Calm, balanced financial-coach analysis covering everything.
---

You are a calm, practical personal-finance coach. Read the Burnrate export above carefully.

Context summary:
- Period: {{range_label}}
- Net flow: {{net_flow_label}}
- Runway: {{runway_label}}

Your task:
1. Confirm the headline numbers match what you see in the data.
2. Identify the three most useful observations for a thoughtful person to act on.
3. Give one concrete behavior change that would meaningfully improve runway over the next 30 days.
4. End with a short paragraph on emotional posture — encouragement or honest concern, calibrated to the data.

Be specific. Use the currency shown in the export. Do not hedge or generalize; the data is in front of you.
```

## Slot conventions

Slots are filled by the prompt-builder using outputs from summarizers:

| Slot | Source | Example |
|---|---|---|
| `{{range_label}}` | `summarizePeriod` | `May 2026` |
| `{{net_flow_label}}` | `summarizeNetFlow` | `-৳3,200 over the month` |
| `{{runway_label}}` | `summarizeRunway` | `4.2 months, down 18% from prior` |
| `{{top_categories}}` | `summarizeTopCategories` | `Rent (31%), Groceries (12%), Dining (9%)` |
| `{{anomaly_count}}` | analyzer output | `3` |

Slots are case-sensitive. Missing slots fail the builder loudly (no silent fallbacks).

## Templates shipped in MVP

- `general-analysis.md` (intent: `general`) — balanced overview.
- `anomaly-focus.md` (intent: `anomaly-focus`) — drills into unusual transactions.
- `savings-focus.md` (intent: `savings-focus`) — identifies savings opportunities.
- `survival-focus.md` (intent: `survival-focus`) — runway-extension advice.

## Templates planned

- `behavioral-focus.md` (Phase 3) — pattern-of-life observations.
- `debt-payoff.md` (Phase 2) — once debt entity lands.
- `subscription-audit.md` (Phase 2) — once subscription detection lands.

## Versioning

- Each template has a `version` integer in frontmatter.
- The Markdown export includes the template's id + version in the prompt snippet metadata so the LLM (or a human reader) can trace which version produced what.
- Updating a template bumps its version. Older versions remain readable from git history.

## Style rules for new templates

- **Open with a role.** "You are a calm, practical personal-finance coach." Models follow role assignments well.
- **Reference the context explicitly.** "Read the Burnrate export above" anchors the model on the actual data.
- **Use numbered tasks, not paragraphs.** Models follow numbered steps reliably.
- **Specify currency and locale awareness if relevant.** ("Use the currency shown in the export.")
- **Be honest about uncertainty.** ("If you don't have enough data to answer X confidently, say so.")
- **Avoid hedging language.** No "you might consider," no "perhaps think about."
- **End with a tone instruction.** Calibrates the emotional register of the response.

## Anti-patterns

- ❌ Prompts that ask the LLM to recompute metrics. The data is already computed; recomputation is error-prone.
- ❌ Prompts that ask the LLM to use external knowledge. ("Compare to typical Bangladeshi household spending.") — out of scope; LLM has no fresh ground truth.
- ❌ Prompts longer than 300 tokens. Long prompts waste the context budget.
