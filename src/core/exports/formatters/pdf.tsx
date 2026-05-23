import { createElement } from 'react';
import type { ReactElement } from 'react';
import { renderToBuffer, type DocumentProps } from '@react-pdf/renderer';
import type { AnalysisBundle } from '@/core/exports/analyzers/analysisBundle';
import { ReportDocument } from '@/core/exports/pdf/ReportDocument';
import { SummaryDocument } from '@/core/exports/pdf/SummaryDocument';

export async function formatPdf(
  bundle: AnalysisBundle,
  variant: 'report' | 'summary',
): Promise<{ content: string; tokenEstimate: 0 }> {
  const document =
    variant === 'report'
      ? createElement(ReportDocument, { bundle })
      : createElement(SummaryDocument, { bundle });
  // React-PDF's renderer requires a Document element; these components return one.
  const buffer = await renderToBuffer(document as ReactElement<DocumentProps>);
  return { content: buffer.toString('base64'), tokenEstimate: 0 };
}
