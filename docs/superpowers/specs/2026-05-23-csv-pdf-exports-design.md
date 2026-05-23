# CSV & PDF Export Formatters — Design Spec

**Goal:** Add `csv`, `pdf-report`, and `pdf-summary` export formats to the existing Burnrate export pipeline without changing its pure-function architecture.

**Architecture:** Three new formatters plug into `RangeExporter`. `runRangeExporter` becomes `async` (required for `@react-pdf/renderer`'s async `pdf().toBuffer()`). `ExportArtifact` gains `mimeType: string`; PDF bytes travel as base64 in the existing `content: string` field (Next.js server actions serialize through JSON — `Buffer`/`Uint8Array` cannot cross the boundary directly).

**Tech Stack:** `@react-pdf/renderer` (new install) · existing Vitest · existing Zod/AnalysisBundle pipeline.

---

## File Structure

```
src/core/exports/
  formatters/
    csv.ts                          create — pure sync CSV formatter
    pdf.tsx                         create — async PDF formatter, dispatches to report vs summary (JSX required)
    __tests__/
      csv.test.ts                   create — unit tests for CSV formatter
  pdf/
    ReportDocument.tsx              create — @react-pdf full 11-section React component
    SummaryDocument.tsx             create — @react-pdf 1–2 page summary card component
    styles.ts                       create — shared StyleSheet (colors, fonts, spacing)
  exporters/
    RangeExporter.ts                modify — add csv/pdf cases, make async

src/features/exports/
  dto.ts                            modify — expand ExportFormatSchema + FORMAT_LABELS
  actions.ts                        modify — handle new formats
  components/client/
    ExportForm.tsx                  modify — hide model+intent for csv/pdf formats
    ExportPreview.tsx               modify — text preview for csv, download-card for pdf
```

---

## ExportArtifact interface change

Add `mimeType: string` to `ExportArtifact` in `RangeExporter.ts`:

```ts
export type ExportArtifact = {
  content: string;         // text (md/json/csv) or base64-encoded bytes (pdf)
  mimeType: string;        // 'text/markdown' | 'application/json' | 'text/csv' | 'application/pdf'
  format: ExportFormat;
  range: DateRange;
  tokenEstimate: number;   // 0 for csv/pdf (not AI-bound)
  sourceHash: string;
  schemaVersion: '1.0.0';
  generatedAt: string;
  collapsedSections: number[];
};
```

Existing callers pass `mimeType: 'text/markdown'` or `mimeType: 'application/json'` — the field is additive.

---

## ExportFormat expansion

**Note on duplication:** `ExportFormat` is currently defined in two places — `RangeExporter.ts` (`export type ExportFormat = 'markdown' | 'json'`) and `features/exports/dto.ts` (`ExportFormatSchema`). Both must be updated. Core cannot import from features, so they stay in sync manually.

In `src/core/exports/exporters/RangeExporter.ts`:

```ts
export type ExportFormat = 'markdown' | 'json' | 'csv' | 'pdf-report' | 'pdf-summary';
```

In `src/features/exports/dto.ts`:

```ts
export const ExportFormatSchema = z.enum(['markdown', 'json', 'csv', 'pdf-report', 'pdf-summary']);
export type ExportFormat = z.infer<typeof ExportFormatSchema>;

export const FORMAT_LABELS: Record<ExportFormat, string> = {
  markdown:      'Markdown',
  json:          'JSON',
  csv:           'CSV Spreadsheet',
  'pdf-report':  'PDF Full Report',
  'pdf-summary': 'PDF Summary Card',
};
```

`modelTarget` and `intent` are irrelevant for `csv`, `pdf-report`, `pdf-summary`. The action passes defaults (`generic` / `general`) for those fields when not applicable.

---

## CSV formatter — `src/core/exports/formatters/csv.ts`

Pure sync function. No dependency on prompt-builders or AI subsystem.

**Output:** RFC 4180 CSV, UTF-8 with BOM (`﻿`) for Excel compatibility.

**Columns (in order):**
`Date, Kind, Amount, Currency, Category, Account, To Account, Note`

- `Date` — `occurredAt` in `YYYY-MM-DD` format (UTC)
- `Kind` — `expense | income | transfer`
- `Amount` — integer minor units ÷ 100, formatted to 2 decimal places (e.g. `1420.00`)
- `Currency` — from `bundle.meta.currency`
- `Category` — category name resolved from `bundle.categories`; empty string for transfers
- `Account` — account name resolved from `bundle.accounts`
- `To Account` — destination account name for transfers; empty for expense/income
- `Note` — raw note string; empty string if null. Values containing commas or quotes are wrapped in double-quotes per RFC 4180.

**Sort:** `occurredAt` descending, then `id` ascending (deterministic tiebreak).

**Rows:** All transactions within the bundle's date range (`bundle.current.transactions`).

**tokenEstimate:** `0` (not AI-bound).

**mimeType:** `'text/csv'`

```ts
export function formatCsv(bundle: AnalysisBundle): { content: string; tokenEstimate: 0 } { ... }
```

---

## PDF formatter — `src/core/exports/formatters/pdf.ts`

Async. Imports `@react-pdf/renderer`. Returns base64-encoded PDF bytes in `content`.

```ts
export async function formatPdf(
  bundle: AnalysisBundle,
  variant: 'report' | 'summary'
): Promise<{ content: string; tokenEstimate: 0 }> {
  const { pdf } = await import('@react-pdf/renderer');
  const DocComponent = variant === 'report' ? ReportDocument : SummaryDocument;
  const buffer = await pdf(<DocComponent bundle={bundle} />).toBuffer();
  return { content: buffer.toString('base64'), tokenEstimate: 0 };
}
```

Dynamic import keeps `@react-pdf/renderer` out of the initial server bundle.

**mimeType:** `'application/pdf'`

---

## PDF components

### `styles.ts` — shared StyleSheet

```ts
import { StyleSheet } from '@react-pdf/renderer';

export const colors = {
  primary: '#1a1a1a',
  muted: '#6b7280',
  border: '#e5e7eb',
  accent: '#2563eb',
  danger: '#dc2626',
  success: '#16a34a',
};

export const shared = StyleSheet.create({
  page: { fontFamily: 'Helvetica', fontSize: 9, color: colors.primary, padding: 40 },
  h1: { fontSize: 18, fontFamily: 'Helvetica-Bold', marginBottom: 4 },
  h2: { fontSize: 12, fontFamily: 'Helvetica-Bold', marginBottom: 6, marginTop: 16,
        borderBottomWidth: 1, borderBottomColor: colors.border, paddingBottom: 3 },
  tableRow: { flexDirection: 'row', borderBottomWidth: 1, borderBottomColor: colors.border, paddingVertical: 3 },
  tableHeader: { fontFamily: 'Helvetica-Bold', backgroundColor: '#f9fafb' },
  cell: { flex: 1, paddingHorizontal: 4 },
  footer: { position: 'absolute', bottom: 20, left: 40, right: 40,
            fontSize: 7, color: colors.muted, flexDirection: 'row', justifyContent: 'space-between' },
});
```

### `ReportDocument.tsx` — Full 11-section Report

A4 page. Mirrors the Markdown export sections in order. Each section is a `<View>` with an `<h2>`-styled heading.

Sections:
1. **Cover header** — app name, date range, generated at, source hash, transaction count
2. **TL;DR** — `bundle.current.tldr` paragraph
3. **Headline Metrics** — table with This Period / Prior Period / Δ columns (same rows as Markdown section 2)
4. **Accounts Snapshot** — table: Account / Type / Balance / Δ this period
5. **Category Breakdown (top 10)** — table: Category / Spend / % / Nature
6. **Top 10 Transactions** — table: Date / Amount / Category / Account / Note
7. **Cashflow Timeline (weekly)** — table: Week / In / Out / Net / Cumulative
8. **Recurring** — `<Text>No findings (Phase 2)</Text>`
9. **Anomalies** — `<Text>No findings (Phase 2)</Text>`
10. **Behavioral** — `<Text>No findings (Phase 2)</Text>`
11. **Raw Transactions** — full transaction table (Date / Kind / Amount / Category / Account / Note), paginated naturally by @react-pdf
12. **Page footer** on every page — page number / total, generated at

Props: `{ bundle: AnalysisBundle }`

### `SummaryDocument.tsx` — 1–2 Page Summary Card

A4 page, generous white space, designed for quick sharing.

Sections:
1. **Header** — "Burnrate Monthly Summary · {rangeLabel}" + generated date
2. **TL;DR** — `bundle.current.tldr` paragraph, slightly larger font
3. **Key Metrics grid** — 4 cells: Daily Burn / Monthly Burn / Savings Rate / Runway
4. **Top 5 Categories** — table: Category / Spend / % / Nature
5. **Top 5 Transactions** — table: Date / Amount / Category / Account / Note
6. **Footer** — source hash, schema version

Props: `{ bundle: AnalysisBundle }`

---

## RangeExporter changes

`runRangeExporter` signature changes to `async`:

```ts
export async function runRangeExporter(input: ExporterInput): Promise<ExportArtifact>
```

New cases added after existing `json` branch:

```ts
if (input.request.format === 'csv') {
  const csv = formatCsv(bundle);
  return { content: csv.content, mimeType: 'text/csv', format: 'csv', ... };
}

if (input.request.format === 'pdf-report' || input.request.format === 'pdf-summary') {
  const variant = input.request.format === 'pdf-report' ? 'report' : 'summary';
  const p = await formatPdf(bundle, variant);
  return { content: p.content, mimeType: 'application/pdf', format: input.request.format, ... };
}
```

Existing `markdown` and `json` branches wrap into `return await Promise.resolve(...)` — or simply `return` as before since they're sync (TypeScript allows returning a sync value from an async function).

---

## Server action changes (`features/exports/actions.ts`)

`generateExport` is already `async`. It awaits `runRangeExporter`. No other changes needed — the new formats flow through identically.

For `csv`/`pdf-*` formats, `modelTarget` and `intent` are not used by the formatter, but the action still receives them (may be default values). The `ExportRequestSchema` in `dto.ts` continues to include all fields; the formatter simply ignores irrelevant ones.

---

## UI changes

### `ExportForm.tsx`

- Replace the two `<option>` elements with `Object.entries(FORMAT_LABELS).map(...)`.
- Hide the `modelTarget` and `intent` selectors when `format` is `csv`, `pdf-report`, or `pdf-summary`. Use a derived boolean `const isAiFormat = format === 'markdown' || format === 'json'`.

### `ExportPreview.tsx`

Current behavior: renders a `<pre>` with text content + copy + download buttons.

New behavior by `artifact.mimeType`:

- `text/markdown` / `application/json` / `text/csv` — existing `<pre>` preview + copy + download (Blob from text)
- `application/pdf` — render a "Ready to download" card instead of preview:
  ```
  ┌──────────────────────────────────┐
  │  PDF generated · {size} KB       │
  │  [Download PDF]                  │
  └──────────────────────────────────┘
  ```
  Download: `atob(artifact.content)` → `Uint8Array` → `Blob({ type: 'application/pdf' })` → `URL.createObjectURL` → `<a>` click.

Copy button is hidden for `application/pdf`.

---

## Testing

### `csv.test.ts`

- Renders headers in correct order.
- All transactions in bundle appear in output, sorted by date desc.
- Amount divided by 100 and formatted to 2 decimal places.
- Transfer rows have empty Category and populated To Account.
- Expense/income rows have populated Category and empty To Account.
- Values with commas are quoted per RFC 4180.
- Determinism: same bundle → byte-equal output.

No PDF tests — `@react-pdf/renderer` renders in a browser-like environment that requires mocking; visual correctness is verified manually. The formatter function is thin enough that tests add no value beyond the library itself.

---

## Install

```bash
npm install @react-pdf/renderer
```

`@react-pdf/renderer` ships its own TypeScript types. No separate `@types` package needed.

---

## Known constraints

- `@react-pdf/renderer` does not support all CSS. Use only documented primitives (`View`, `Text`, `Page`, `Document`, `StyleSheet`). No `<table>` — use `<View flexDirection="row">` for table rows.
- PDF generation is server-side only (inside the server action / RangeExporter). No client-side PDF rendering.
- Base64 adds ~33% size overhead. For typical personal-scale exports (<500 transactions), the resulting PDF is well under 1 MB, so this is acceptable.
- `tokenEstimate` is `0` for CSV and PDF. The UI should not show token metadata for these formats.
