# 0005 — No in-app AI; exports only

**Status:** Accepted
**Date:** 2026-05-22

## Context

The market direction for "AI personal finance" is in-app inference: an embedded LLM that classifies, predicts, and advises. That path requires API keys (user friction or maintainer cost), inference latency, vendor lock-in, and prompt-management infrastructure. It also creates ambient AI behavior the user can't fully inspect.

A different path: produce structured intelligence artifacts that the user feeds into the LLM of their choice (Claude, GPT, Gemini, local). The app is a context engine; the LLM is the analyst.

## Decision

**The app contains no AI inference. Ever.**

What the app does:

- Runs deterministic analyzers (`core/exports/analyzers/`).
- Produces token-budgeted, model-aware structured exports (`core/exports/formatters/`).
- Generates ready-to-paste prompts (`core/exports/prompt-builders/` + `core/ai/prompts/`).

What the app does **not** do:

- Call OpenAI / Anthropic / Google APIs.
- Embed transformers, ONNX models, or any on-device inference.
- Auto-classify, auto-tag, or auto-categorize transactions using ML.

**Explicit rule:** *The app generates structured intelligence artifacts — users choose external AI systems.*

## Consequences

**Good:**
- Zero inference cost; works on Vercel free tier forever.
- No API keys to manage, no rate limits to handle.
- Deterministic output; analyzers are testable as pure functions.
- User retains full control over which model sees their financial data.
- No vendor lock-in. The export format is stable; the model is interchangeable.

**Bad:**
- One more manual step for the user (copy → paste).
- Acceptable because the user gains: model choice, privacy control, longer context windows than any embedded option, no recurring cost.

## Alternatives considered

- *Embedded LLM inference:* rejected — adds the largest dependency and operational cost in the app for marginal UX gain.
- *Optional LLM integration (user provides their own API key):* deferred; can be added later as a feature flag without architectural changes, because the export pipeline already produces the prompt.
