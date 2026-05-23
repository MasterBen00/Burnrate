'use client';

import { useEffect, useRef, useState } from 'react';
import { Check, ChevronDown, Tag as TagIcon, X as XIcon } from 'lucide-react';
import { cn } from '@/core/lib/cn';
import type { Tag } from '@/core/domain/tag';

type Props = {
  availableTags: Tag[];
  selectedIds: string[];
  onChange: (ids: string[]) => void;
};

/**
 * Compact multi-select chip picker for tags. v1: no inline create — point users at
 * /tags if they have none.
 */
export function TagPicker({ availableTags, selectedIds, onChange }: Props) {
  const [open, setOpen] = useState(false);
  const containerRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!open) return;
    function handleClickOutside(event: MouseEvent) {
      if (containerRef.current && !containerRef.current.contains(event.target as Node)) {
        setOpen(false);
      }
    }
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, [open]);

  const selected = availableTags.filter((t) => selectedIds.includes(t.id));

  function toggle(id: string) {
    if (selectedIds.includes(id)) onChange(selectedIds.filter((s) => s !== id));
    else onChange([...selectedIds, id]);
  }

  function remove(id: string) {
    onChange(selectedIds.filter((s) => s !== id));
  }

  return (
    <div ref={containerRef} className="space-y-2">
      <div className="flex flex-wrap items-center gap-1.5">
        {selected.map((tag) => (
          <span
            key={tag.id}
            className="inline-flex items-center gap-1 rounded-full bg-bg-elev-2 px-2 py-0.5 text-xs"
          >
            <span
              className="h-2 w-2 rounded-full"
              style={{ backgroundColor: tag.color ?? '#94a3b8' }}
              aria-hidden
            />
            {tag.name}
            <button
              type="button"
              className="text-fg-muted hover:text-foreground"
              aria-label={`Remove ${tag.name}`}
              onClick={() => remove(tag.id)}
            >
              <XIcon className="h-3 w-3" />
            </button>
          </span>
        ))}
        <button
          type="button"
          onClick={() => setOpen((v) => !v)}
          className="inline-flex items-center gap-1 rounded-full border border-border bg-transparent px-2 py-0.5 text-xs text-fg-muted hover:bg-bg-elev-2 hover:text-foreground"
        >
          <TagIcon className="h-3 w-3" />
          {selected.length === 0 ? 'Add tags' : 'Edit'}
          <ChevronDown className="h-3 w-3" />
        </button>
      </div>

      {open ? (
        <div className="rounded-md border border-border bg-card p-2 shadow-popover">
          {availableTags.length === 0 ? (
            <p className="px-2 py-1.5 text-xs text-fg-muted">
              No tags yet. Create some at <span className="font-mono">/tags</span>.
            </p>
          ) : (
            <ul className="max-h-48 space-y-0.5 overflow-y-auto">
              {availableTags.map((tag) => {
                const checked = selectedIds.includes(tag.id);
                return (
                  <li key={tag.id}>
                    <button
                      type="button"
                      onClick={() => toggle(tag.id)}
                      className={cn(
                        'flex w-full items-center gap-2 rounded px-2 py-1 text-left text-xs',
                        checked ? 'bg-accent-soft text-foreground' : 'text-foreground hover:bg-bg-elev-2',
                      )}
                    >
                      <span
                        className="h-2 w-2 shrink-0 rounded-full"
                        style={{ backgroundColor: tag.color ?? '#94a3b8' }}
                        aria-hidden
                      />
                      <span className="flex-1">{tag.name}</span>
                      {checked ? <Check className="h-3 w-3 text-accent" /> : null}
                    </button>
                  </li>
                );
              })}
            </ul>
          )}
        </div>
      ) : null}
    </div>
  );
}
