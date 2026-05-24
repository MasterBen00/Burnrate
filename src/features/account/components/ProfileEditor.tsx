'use client';

import { useState, useTransition } from 'react';
import { useRouter } from 'next/navigation';
import { Pencil, Save, X as XIcon } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { updateMyProfile } from '@/features/account/actions';

type Props = {
  email: string;
  initialName: string | null;
  initialImage: string | null;
  emailVerified: boolean;
};

export function ProfileEditor({ email, initialName, initialImage, emailVerified }: Props) {
  const router = useRouter();
  const [editing, setEditing] = useState(false);
  const [name, setName] = useState(initialName ?? '');
  const [image, setImage] = useState(initialImage ?? '');
  const [pending, startTransition] = useTransition();
  const [err, setErr] = useState<string | null>(null);

  const displayName = initialName ?? 'Not set';
  const initials = (initialName ?? email).trim().charAt(0).toUpperCase();

  function onSave() {
    setErr(null);
    startTransition(async () => {
      try {
        await updateMyProfile({
          name: name.trim() === '' ? null : name.trim(),
          image: image.trim() === '' ? null : image.trim(),
        });
        setEditing(false);
        router.refresh();
      } catch (e) {
        setErr(e instanceof Error ? e.message : 'Failed to save');
      }
    });
  }

  function onCancel() {
    setName(initialName ?? '');
    setImage(initialImage ?? '');
    setEditing(false);
    setErr(null);
  }

  return (
    <div className="space-y-4">
      <div className="flex items-start gap-4">
        <span className="inline-flex h-16 w-16 shrink-0 items-center justify-center overflow-hidden rounded-full bg-bg-elev-2 text-xl font-semibold text-foreground">
          {initialImage ? (
            // eslint-disable-next-line @next/next/no-img-element
            <img src={initialImage} alt="" className="h-full w-full object-cover" />
          ) : (
            <span>{initials}</span>
          )}
        </span>
        <div className="min-w-0 flex-1 space-y-1.5 text-sm">
          <Row label="Email" value={email} />
          <Row label="Name" value={displayName} />
          <Row label="Email verified" value={emailVerified ? 'Yes' : 'No'} />
        </div>
        {!editing ? (
          <Button type="button" size="sm" variant="outline" onClick={() => setEditing(true)}>
            <Pencil className="h-3.5 w-3.5" />
            Edit
          </Button>
        ) : null}
      </div>

      {editing ? (
        <div className="space-y-3 rounded-md border border-border bg-bg-elev-1 p-4">
          <div className="space-y-1.5">
            <Label htmlFor="profile-name">Display name</Label>
            <Input
              id="profile-name"
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder="How you'd like to be addressed"
              maxLength={80}
            />
          </div>
          <div className="space-y-1.5">
            <Label htmlFor="profile-image">Avatar image URL</Label>
            <Input
              id="profile-image"
              value={image}
              onChange={(e) => setImage(e.target.value)}
              placeholder="https://example.com/avatar.jpg"
              inputMode="url"
              maxLength={2048}
            />
            <p className="text-xs text-fg-muted">
              Paste an https:// URL to an image. To remove, clear this field.
            </p>
          </div>
          {image && image.trim() !== '' ? (
            <div className="flex items-center gap-2">
              <span className="text-xs text-fg-muted">Preview:</span>
              <span className="inline-flex h-10 w-10 items-center justify-center overflow-hidden rounded-full bg-bg-elev-2">
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img
                  src={image}
                  alt=""
                  className="h-full w-full object-cover"
                  onError={(e) => {
                    (e.currentTarget as HTMLImageElement).style.display = 'none';
                  }}
                />
              </span>
            </div>
          ) : null}
          {err ? <p className="text-xs text-danger">{err}</p> : null}
          <div className="flex gap-2">
            <Button type="button" size="sm" onClick={onSave} disabled={pending}>
              <Save className="h-3.5 w-3.5" />
              {pending ? 'Saving…' : 'Save'}
            </Button>
            <Button type="button" size="sm" variant="outline" onClick={onCancel} disabled={pending}>
              <XIcon className="h-3.5 w-3.5" />
              Cancel
            </Button>
          </div>
        </div>
      ) : null}
    </div>
  );
}

function Row({ label, value }: { label: string; value: string }) {
  return (
    <div className="flex items-center justify-between gap-4 border-b border-border pb-2 last:border-b-0 last:pb-0">
      <span className="text-muted-foreground">{label}</span>
      <span className="text-right font-medium text-foreground">{value}</span>
    </div>
  );
}
