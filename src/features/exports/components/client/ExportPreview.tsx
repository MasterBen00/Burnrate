'use client';

import { useState } from 'react';
import { Button } from '@/components/ui/button';
import type { ExportArtifact } from '@/core/exports/exporters/RangeExporter';

export function ExportPreview({ artifact }: { artifact: ExportArtifact | null }) {
  const [copied, setCopied] = useState(false);

  if (!artifact) {
    return (
      <div className="rounded-lg border border-dashed border-border p-8 text-center">
        <p className="text-sm text-muted-foreground">Generate an export to see the preview here.</p>
      </div>
    );
  }

  const copy = async () => {
    try {
      await navigator.clipboard.writeText(artifact.content);
      setCopied(true);
      setTimeout(() => setCopied(false), 1500);
    } catch {
      /* unsupported (older Safari); fall through */
    }
  };

  const download = () => {
    const blob = new Blob([artifact.content], {
      type: artifact.format === 'json' ? 'application/json' : 'text/markdown',
    });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    const ext = artifact.format === 'json' ? 'json' : 'md';
    a.download = `burnrate-${artifact.range.start.slice(0, 10)}-to-${artifact.range.end.slice(0, 10)}.${ext}`;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);
  };

  return (
    <div className="space-y-3">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <p className="text-xs text-muted-foreground">
          ~{artifact.tokenEstimate.toLocaleString('en-US')} tokens · schema {artifact.schemaVersion} ·{' '}
          source {artifact.sourceHash}
          {artifact.collapsedSections.length > 0 && (
            <>
              {' '}
              · <span className="text-warning">collapsed §{artifact.collapsedSections.join(', §')}</span>
            </>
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
      <pre className="max-h-[60vh] overflow-auto rounded-lg border border-border bg-muted p-4 text-xs leading-relaxed">
        <code>{artifact.content}</code>
      </pre>
    </div>
  );
}
