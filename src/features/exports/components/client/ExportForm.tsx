'use client';

import { useMemo, useState, useTransition } from 'react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Select } from '@/components/ui/select';
import { generateExport } from '@/features/exports/actions';
import {
  FORMAT_LABELS,
  INTENT_LABELS,
  MODEL_GROUPS,
  MODEL_LABELS,
  type ExportFormat,
  type ModelTarget,
  type PromptIntent,
} from '@/features/exports/dto';
import { resolvePeriod, type PeriodPreset } from '@/core/lib/periods';
import { endOfDayIso, startOfDayIso } from '@/core/lib/dates';
import type { ExportArtifact } from '@/core/exports/exporters/RangeExporter';

const PRESETS: { id: PeriodPreset; label: string }[] = [
  { id: 'today', label: 'Today' },
  { id: 'this-week', label: 'Week' },
  { id: 'this-month', label: 'Month' },
  { id: 'last-30', label: 'Last 30' },
  { id: 'custom', label: 'Custom' },
];

type Props = {
  onArtifact: (artifact: ExportArtifact | null) => void;
};

export function ExportForm({ onArtifact }: Props) {
  const [isPending, startTransition] = useTransition();
  const [preset, setPreset] = useState<PeriodPreset>('this-month');
  const [customFrom, setCustomFrom] = useState('');
  const [customTo, setCustomTo] = useState('');
  const [format, setFormat] = useState<ExportFormat>('markdown');
  const [model, setModel] = useState<ModelTarget>('claude-sonnet-4');
  const [intent, setIntent] = useState<PromptIntent>('general');
  const [error, setError] = useState<string | null>(null);
  const isAiFormat = format === 'markdown' || format === 'json';
  const isDigest = format === 'weekly-digest';

  const onFormatChange = (next: ExportFormat) => {
    setFormat(next);
    if (next === 'weekly-digest' && preset !== 'this-week' && preset !== 'custom') {
      setPreset('this-week');
    }
  };

  const rangeLabel = useMemo(() => {
    if (preset !== 'custom') return PRESETS.find((p) => p.id === preset)!.label;
    if (!customFrom || !customTo) return 'Custom - pick dates';
    return `${customFrom} to ${customTo}`;
  }, [preset, customFrom, customTo]);

  const submit = () => {
    setError(null);
    onArtifact(null);
    let range: { start: string; end: string };
    try {
      if (preset === 'custom') {
        if (!customFrom || !customTo) throw new Error('Pick both dates for a custom range.');
        range = {
          start: startOfDayIso(new Date(customFrom + 'T00:00:00Z').toISOString()),
          end: endOfDayIso(new Date(customTo + 'T00:00:00Z').toISOString()),
        };
      } else {
        range = resolvePeriod(preset);
      }
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Invalid range');
      return;
    }

    startTransition(async () => {
      try {
        const artifact = await generateExport({ range, format, modelTarget: model, intent });
        onArtifact(artifact);
      } catch (e) {
        setError(e instanceof Error ? e.message : 'Failed to generate export');
      }
    });
  };

  return (
    <div className="space-y-5">
      <div className="rounded-lg border border-border bg-bg-elev-1 p-3">
        <Label className="mb-1.5 block">Period</Label>
        <div className="flex flex-wrap gap-2">
          {PRESETS.map((p) => (
            <Button
              key={p.id}
              type="button"
              size="sm"
              variant={preset === p.id ? 'default' : 'outline'}
              disabled={isPending}
              onClick={() => setPreset(p.id)}
            >
              {p.label}
            </Button>
          ))}
        </div>
        {preset === 'custom' && (
          <div className="mt-3 flex flex-wrap items-end gap-2">
            <div className="space-y-1">
              <Label htmlFor="from" className="text-xs">From</Label>
              <Input id="from" type="date" value={customFrom} onChange={(e) => setCustomFrom(e.target.value)} />
            </div>
            <div className="space-y-1">
              <Label htmlFor="to" className="text-xs">To</Label>
              <Input id="to" type="date" value={customTo} onChange={(e) => setCustomTo(e.target.value)} />
            </div>
          </div>
        )}
        <p className="mt-2 text-xs text-muted-foreground">Range: {rangeLabel}</p>
      </div>

      <div className="space-y-3 rounded-lg border border-border bg-bg-elev-1 p-3">
        <div className="space-y-1.5">
          <Label htmlFor="format">Format</Label>
          <Select id="format" value={format} onChange={(e) => onFormatChange(e.target.value as ExportFormat)}>
            {Object.entries(FORMAT_LABELS).map(([id, label]) => (
              <option key={id} value={id}>
                {label}
              </option>
            ))}
          </Select>
          {isDigest && (
            <p className="text-xs text-fg-subtle">
              Compact week-over-week summary tuned for pasting into your AI of choice.
            </p>
          )}
        </div>
        {isAiFormat && (
          <>
            <div className="space-y-1.5">
              <Label htmlFor="model">Target model</Label>
              <Select id="model" value={model} onChange={(e) => setModel(e.target.value as ModelTarget)}>
                {MODEL_GROUPS.map((group) => (
                  <optgroup key={group.label} label={group.label}>
                    {group.ids.map((id) => (
                      <option key={id} value={id}>
                        {MODEL_LABELS[id]}
                      </option>
                    ))}
                  </optgroup>
                ))}
              </Select>
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="intent">Intent</Label>
              <Select id="intent" value={intent} onChange={(e) => setIntent(e.target.value as PromptIntent)}>
                {Object.entries(INTENT_LABELS).map(([id, label]) => (
                  <option key={id} value={id}>
                    {label}
                  </option>
                ))}
              </Select>
            </div>
          </>
        )}
      </div>

      <div className="flex items-center gap-3">
        <Button type="button" disabled={isPending} onClick={submit} className="min-w-32">
          {isPending ? 'Generating...' : 'Generate'}
        </Button>
        {error && <span className="text-xs text-danger">{error}</span>}
      </div>
    </div>
  );
}
