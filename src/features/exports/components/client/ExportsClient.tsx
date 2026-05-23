'use client';

import { useState } from 'react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { ExportForm } from './ExportForm';
import { ExportPreview } from './ExportPreview';
import type { ExportArtifact } from '@/core/exports/exporters/RangeExporter';

export function ExportsClient() {
  const [artifact, setArtifact] = useState<ExportArtifact | null>(null);

  return (
    <div className="grid gap-6 lg:grid-cols-[360px_minmax(0,1fr)]">
      <Card>
        <CardHeader>
          <CardTitle>New export</CardTitle>
        </CardHeader>
        <CardContent>
          <ExportForm onArtifact={setArtifact} />
        </CardContent>
      </Card>

      <section className="space-y-3">
        <div className="flex items-baseline justify-between">
          <h2 className="text-base font-semibold">Preview</h2>
          {artifact && (
            <p className="text-xs text-muted-foreground">
              {artifact.format.toUpperCase()} · {artifact.range.start.slice(0, 10)} → {artifact.range.end.slice(0, 10)}
            </p>
          )}
        </div>
        <ExportPreview artifact={artifact} />
      </section>
    </div>
  );
}
