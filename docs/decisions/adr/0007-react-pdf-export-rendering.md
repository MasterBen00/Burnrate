# 0007 - React PDF for PDF export rendering

**Status:** Accepted
**Date:** 2026-05-23

## Context

Burnrate needs PDF report and summary export formats without weakening the export pipeline's pure, deterministic architecture. The app already has a structured `AnalysisBundle`, and PDF output should be another formatter over that bundle rather than a separate reporting subsystem.

The app runs on React 19, so the renderer must have compatible peer dependencies and work in Next.js server-side code.

## Decision

We use `@react-pdf/renderer` for PDF export rendering, pinned to the React 19-compatible `^4.5.1` line.

PDF generation happens server-side from `core/exports/formatters/pdf.tsx`. The formatter renders either the full report document or the summary document and returns base64-encoded PDF bytes in `ExportArtifact.content` with `mimeType: application/pdf`.

Next.js marks `@react-pdf/renderer` as a server external package.

## Consequences

Good:
- PDF rendering stays declarative and close to React component patterns already used in the app.
- PDF exports remain downstream of `AnalysisBundle`, preserving UI/export separation.
- Base64 content crosses the server-action boundary without custom streaming infrastructure.

Bad:
- React PDF has its own layout constraints and does not support normal browser CSS.
- Base64 adds size overhead, acceptable for personal-scale exports.
- The PDF renderer is heavier than Markdown/JSON/CSV and should remain server-only.

## Alternatives considered

- Handwritten PDF generation: rejected because it would produce more layout code for less readable reports.
- Browser print-to-PDF: rejected because it couples report output to UI rendering and browser behavior.
- Deferring PDF again: rejected because CSV and PDF were explicitly planned as the next export-format completion task.
