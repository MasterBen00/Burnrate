'use client';

import { useState } from 'react';
import { Sparkles } from 'lucide-react';
import { Button } from '@/components/ui/button';
import type { ExportArtifact } from '@/core/exports/exporters/RangeExporter';

const EXTENSIONS: Record<ExportArtifact['mimeType'], string> = {
  'text/markdown': 'md',
  'application/json': 'json',
  'text/csv': 'csv',
  'application/pdf': 'pdf',
};

function downloadBlob(blob: Blob, filename: string) {
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  URL.revokeObjectURL(url);
}

export function ExportPreview({ artifact }: { artifact: ExportArtifact | null }) {
  const [copied, setCopied] = useState(false);

  if (!artifact) {
    return (
      <div className="flex flex-col items-center justify-center gap-3 rounded-lg border border-dashed border-border bg-bg-elev-1 px-6 py-14 text-center">
        <span className="grid h-12 w-12 place-items-center rounded-full border border-border bg-bg-elev-2 text-accent">
          <Sparkles className="h-5 w-5" aria-hidden />
        </span>
        <div className="space-y-1">
          <p className="text-sm font-medium text-foreground">Your export will appear here</p>
          <p className="mx-auto max-w-sm text-xs text-muted-foreground">
            Pick a period and click Generate. Paste the result into Claude, ChatGPT, or Gemini for a
            one-shot financial analysis.
          </p>
        </div>
      </div>
    );
  }

  const isPdf = artifact.mimeType === 'application/pdf';
  const rangeSuffix = `${artifact.range.start.slice(0, 10)}-to-${artifact.range.end.slice(0, 10)}`;
  const filename = isPdf
    ? `burnrate-${rangeSuffix}-${artifact.format === 'pdf-summary' ? 'summary' : 'report'}.pdf`
    : `burnrate-${rangeSuffix}.${EXTENSIONS[artifact.mimeType]}`;

  const copy = async () => {
    try {
      await navigator.clipboard.writeText(artifact.content);
      setCopied(true);
      setTimeout(() => setCopied(false), 1500);
    } catch {
      /* unsupported (older Safari) */
    }
  };

  const download = () => {
    if (isPdf) {
      const bytes = Uint8Array.from(atob(artifact.content), (char) => char.charCodeAt(0));
      downloadBlob(new Blob([bytes], { type: artifact.mimeType }), filename);
      return;
    }

    downloadBlob(new Blob([artifact.content], { type: artifact.mimeType }), filename);
  };

  if (isPdf) {
    const approxKb = Math.round((artifact.content.length * 0.75) / 1024);
    return (
      <div className="space-y-3">
        <p className="text-xs text-muted-foreground">
          schema {artifact.schemaVersion} - source {artifact.sourceHash}
        </p>
        <div className="space-y-4 rounded-lg border border-border bg-bg-elev-1 p-8 text-center">
          <div>
            <p className="text-sm font-medium">PDF generated - {approxKb} KB</p>
            <p className="mt-1 text-xs text-muted-foreground">{filename}</p>
          </div>
          <Button type="button" size="sm" onClick={download}>
            Download PDF
          </Button>
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-3">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <p className="text-xs text-muted-foreground">
          {artifact.tokenEstimate > 0 && <>~{artifact.tokenEstimate.toLocaleString('en-US')} tokens - </>}
          schema {artifact.schemaVersion} - source {artifact.sourceHash}
          {artifact.collapsedSections.length > 0 && (
            <span className="text-warning">{` - collapsed sections ${artifact.collapsedSections.join(', ')}`}</span>
          )}
        </p>
        <div className="flex gap-2">
          <Button type="button" size="sm" variant="outline" onClick={copy}>
            {copied ? 'Copied' : 'Copy'}
          </Button>
          <Button type="button" size="sm" onClick={download}>
            Download
          </Button>
        </div>
      </div>
      <pre className="max-h-[60vh] overflow-auto rounded-lg border border-border bg-bg-elev-1 p-4 text-xs leading-relaxed">
        <code>{artifact.content}</code>
      </pre>
    </div>
  );
}
