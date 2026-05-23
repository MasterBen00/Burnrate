'use client';

import { useState, useTransition } from 'react';
import { useRouter } from 'next/navigation';
import { Pencil, Plus, Save, Trash2, X as XIcon } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog';
import { createTag, deleteTag, updateTag } from '@/features/tags/actions';
import type { Tag } from '@/core/domain/tag';

const TAG_COLOR_OPTIONS = [
  '#94a3b8',
  '#10b981',
  '#06b6d4',
  '#8b5cf6',
  '#ec4899',
  '#f59e0b',
  '#ef4444',
  '#84cc16',
];

type Props = {
  initialTags: Tag[];
};

export function TagsManager({ initialTags }: Props) {
  const router = useRouter();
  const [tags, setTags] = useState(initialTags);
  const [newName, setNewName] = useState('');
  const [newColor, setNewColor] = useState<string>(TAG_COLOR_OPTIONS[0]!);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [editName, setEditName] = useState('');
  const [editColor, setEditColor] = useState<string>(TAG_COLOR_OPTIONS[0]!);
  const [deleteId, setDeleteId] = useState<string | null>(null);
  const [pending, startTransition] = useTransition();
  const [err, setErr] = useState<string | null>(null);

  function onCreate() {
    setErr(null);
    const name = newName.trim();
    if (!name) {
      setErr('Name required.');
      return;
    }
    startTransition(async () => {
      try {
        const created = await createTag({ name, color: newColor });
        setTags([...tags, created].sort((a, b) => a.name.localeCompare(b.name)));
        setNewName('');
        router.refresh();
      } catch (e) {
        setErr(e instanceof Error ? e.message : 'Failed to create');
      }
    });
  }

  function onEdit(tag: Tag) {
    setEditingId(tag.id);
    setEditName(tag.name);
    setEditColor(tag.color ?? TAG_COLOR_OPTIONS[0]!);
  }

  function onSave(id: string) {
    setErr(null);
    const name = editName.trim();
    if (!name) {
      setErr('Name required.');
      return;
    }
    startTransition(async () => {
      try {
        await updateTag({ id, name, color: editColor });
        setTags(
          tags
            .map((t) => (t.id === id ? { ...t, name, color: editColor } : t))
            .sort((a, b) => a.name.localeCompare(b.name)),
        );
        setEditingId(null);
        router.refresh();
      } catch (e) {
        setErr(e instanceof Error ? e.message : 'Failed to save');
      }
    });
  }

  function onConfirmDelete() {
    if (!deleteId) return;
    startTransition(async () => {
      await deleteTag(deleteId);
      setTags(tags.filter((t) => t.id !== deleteId));
      setDeleteId(null);
      router.refresh();
    });
  }

  const targetTag = tags.find((t) => t.id === deleteId);

  return (
    <div className="space-y-6">
      <section className="rounded-lg bg-card p-5 shadow-card">
        <h2 className="mb-3 text-sm font-medium text-foreground">Create a tag</h2>
        <div className="flex flex-wrap items-end gap-3">
          <div className="space-y-1">
            <Label htmlFor="new-tag-name">Name</Label>
            <Input
              id="new-tag-name"
              value={newName}
              onChange={(e) => setNewName(e.target.value)}
              placeholder="e.g. vacation"
              className="w-48"
            />
          </div>
          <div className="space-y-1">
            <Label>Color</Label>
            <ColorPicker value={newColor} onChange={setNewColor} idPrefix="new" />
          </div>
          <Button type="button" onClick={onCreate} disabled={pending}>
            <Plus className="h-4 w-4" />
            Add tag
          </Button>
        </div>
        {err ? <p className="mt-2 text-xs text-danger">{err}</p> : null}
      </section>

      <section className="rounded-lg bg-card p-5 shadow-card">
        <h2 className="mb-3 text-sm font-medium text-foreground">
          Your tags ({tags.length})
        </h2>
        {tags.length === 0 ? (
          <p className="text-sm text-fg-muted">No tags yet.</p>
        ) : (
          <ul className="space-y-2">
            {tags.map((tag) => (
              <li
                key={tag.id}
                className="flex flex-wrap items-center justify-between gap-3 rounded-md border border-border bg-bg-elev-1 px-3 py-2"
              >
                {editingId === tag.id ? (
                  <div className="flex flex-1 flex-wrap items-end gap-3">
                    <div className="space-y-1">
                      <Label htmlFor={`tag-name-${tag.id}`}>Name</Label>
                      <Input
                        id={`tag-name-${tag.id}`}
                        value={editName}
                        onChange={(e) => setEditName(e.target.value)}
                        className="w-48"
                      />
                    </div>
                    <div className="space-y-1">
                      <Label>Color</Label>
                      <ColorPicker value={editColor} onChange={setEditColor} idPrefix={tag.id} />
                    </div>
                    <Button type="button" size="sm" onClick={() => onSave(tag.id)} disabled={pending}>
                      <Save className="h-3.5 w-3.5" />
                      Save
                    </Button>
                    <Button
                      type="button"
                      size="sm"
                      variant="outline"
                      onClick={() => setEditingId(null)}
                      disabled={pending}
                    >
                      <XIcon className="h-3.5 w-3.5" />
                      Cancel
                    </Button>
                  </div>
                ) : (
                  <>
                    <span className="flex items-center gap-2">
                      <span
                        className="h-3 w-3 rounded-full"
                        style={{ backgroundColor: tag.color ?? '#94a3b8' }}
                        aria-hidden
                      />
                      <span className="font-medium text-foreground">{tag.name}</span>
                    </span>
                    <div className="flex gap-1">
                      <Button
                        type="button"
                        size="icon"
                        variant="ghost"
                        aria-label="Edit"
                        onClick={() => onEdit(tag)}
                        disabled={pending}
                      >
                        <Pencil className="h-4 w-4" />
                      </Button>
                      <Button
                        type="button"
                        size="icon"
                        variant="ghost"
                        aria-label="Delete"
                        className="text-fg-muted hover:text-danger"
                        onClick={() => setDeleteId(tag.id)}
                        disabled={pending}
                      >
                        <Trash2 className="h-4 w-4" />
                      </Button>
                    </div>
                  </>
                )}
              </li>
            ))}
          </ul>
        )}
      </section>

      <Dialog open={deleteId !== null} onOpenChange={(o) => !o && setDeleteId(null)}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Delete tag “{targetTag?.name}”?</DialogTitle>
            <DialogDescription>
              Removes the tag from every transaction it was attached to. The transactions
              themselves are unaffected.
            </DialogDescription>
          </DialogHeader>
          <DialogFooter>
            <Button type="button" variant="outline" onClick={() => setDeleteId(null)} disabled={pending}>
              Cancel
            </Button>
            <Button type="button" variant="danger" onClick={onConfirmDelete} disabled={pending}>
              {pending ? 'Deleting…' : 'Delete'}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}

function ColorPicker({
  value,
  onChange,
  idPrefix,
}: {
  value: string;
  onChange: (color: string) => void;
  idPrefix: string;
}) {
  return (
    <div role="radiogroup" aria-label="Tag color" className="flex gap-1.5">
      {TAG_COLOR_OPTIONS.map((c) => (
        <label key={c} className="inline-flex cursor-pointer">
          <input
            type="radio"
            name={`color-${idPrefix}`}
            value={c}
            checked={value === c}
            onChange={() => onChange(c)}
            className="sr-only"
          />
          <span
            aria-hidden
            className={
              'h-6 w-6 rounded-full ring-offset-background transition-shadow ' +
              (value === c ? 'ring-2 ring-ring ring-offset-2' : 'hover:ring-1 hover:ring-border')
            }
            style={{ backgroundColor: c }}
          />
        </label>
      ))}
    </div>
  );
}
