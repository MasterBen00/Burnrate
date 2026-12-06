# Future Ideas

Speculation, hunches, and "wouldn't it be nice if" entries. Lives separately from `ROADMAP.md` so the roadmap stays a commitment, not a wishlist.

To promote an idea to the roadmap: discuss with the maintainer, draft a feature spec from the template, schedule the work. Until then, ideas can sit here.

---

## Behavioral / analytical

- **Mood tagging** — optional `mood` field on transactions (😊/😐/😢). Could surface emotional spending patterns in exports.
- **Receipts → categorize via OCR** — Phase 4+; would need a third-party API or wasm OCR. Risks the no-AI rule; alternative is just attach the image and let the user categorize.
- **Bill-splitting flow** — log a shared expense and mark portions as "owed by others"; track until settled.
- **"What if" simulator** — slider for "cut Dining by 30%, see new runway".

## Export / AI integrations

- **"Open in Claude" deep link** — copy-then-open vs a direct URL into claude.ai with pre-filled context. Depends on Claude offering a URL-encoded context API.
- **Voice prompt generation** — record a question, generate an audio export and a transcript export.
- **Periodic auto-export** — weekly summary file auto-saved somewhere (Drive, Dropbox).
- **Export templates marketplace** — users can share prompt templates. Probably over-engineering; the templates live in a single file users can edit.

## Integrations

- **Bank sync** (Plaid, Mono in BD?) — high value, high complexity, regulatory exposure.
- **Notion sync** — push monthly summary into a Notion page.
- **iCal feed** — recurring bills as a calendar feed.

## UI / UX

- **Calendar heatmap** for spending intensity.
- **Locked-in monthly budget vs actual** view.
- **Goal tracker** — savings goals with progress bars.
- **Family / household view** — multiple users sharing categories but with separate transactions.

## Power features

- **Bank-statement CSV import** is implemented with column mapping, validation, duplicate preview, and batch undo. Future extensions can cover more statement layouts.
- **Recurring rule editor** with preview of next 12 instances.
- **Tag intelligence** — auto-suggest tags based on note content.
- **Custom analyzer plugins** — risky; violates the no-plugin-system rule. Probably no.

## Backend / scaling

- **Multi-currency portfolio view** with FX conversion.
- **Investment account tracking** (read-only).
- **Multi-device biometric session sharing.**

## Hardware / native

- **Tauri desktop wrapper** with native shortcuts and biometric lock.
- **iOS Shortcut for quick-add** that hits an export endpoint.
- **Wear OS / watchOS complication for daily burn.**

---

## How to add an entry

Just append a bullet. Be specific about the value, not just the feature ("would let me X" is better than "X feature").

If the idea grows to >3 sentences, give it its own file under `docs/future/<idea-slug>.md` and link from here.
