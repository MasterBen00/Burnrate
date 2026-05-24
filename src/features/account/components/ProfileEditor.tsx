'use client';

import { useRef, useState, useTransition } from 'react';
import { useRouter } from 'next/navigation';
import { ImagePlus, Link2, Pencil, Save, Trash2, X as XIcon } from 'lucide-react';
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

const AVATAR_SIZE_PX = 256;
const JPEG_QUALITY = 0.85;
const MAX_INPUT_BYTES = 8 * 1024 * 1024; // 8 MB raw input — anything larger we reject

export function ProfileEditor({ email, initialName, initialImage, emailVerified }: Props) {
  const router = useRouter();
  const fileInputRef = useRef<HTMLInputElement>(null);
  const [editing, setEditing] = useState(false);
  const [name, setName] = useState(initialName ?? '');
  // `image` holds either a data: URI (uploaded), an http(s) URL (pasted), or ''.
  const [image, setImage] = useState(initialImage ?? '');
  const [showUrlInput, setShowUrlInput] = useState(false);
  const [processing, setProcessing] = useState(false);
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
    setShowUrlInput(false);
    setEditing(false);
    setErr(null);
  }

  async function onFileChosen(event: React.ChangeEvent<HTMLInputElement>) {
    const file = event.target.files?.[0];
    event.target.value = ''; // reset so the same file can be re-selected later
    if (!file) return;
    if (!file.type.startsWith('image/')) {
      setErr('Please choose an image file.');
      return;
    }
    if (file.size > MAX_INPUT_BYTES) {
      setErr('Image is too large (max 8 MB before resize).');
      return;
    }
    setErr(null);
    setProcessing(true);
    try {
      const dataUrl = await readFileAsDataUrl(file);
      const compressed = await cropAndResizeToDataUrl(dataUrl, AVATAR_SIZE_PX, JPEG_QUALITY);
      setImage(compressed);
    } catch (e) {
      setErr(e instanceof Error ? e.message : 'Failed to process image.');
    } finally {
      setProcessing(false);
    }
  }

  function onRemoveImage() {
    setImage('');
    setShowUrlInput(false);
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
        <div className="space-y-4 rounded-md border border-border bg-bg-elev-1 p-4">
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

          <div className="space-y-2">
            <Label>Avatar</Label>
            <div className="flex items-start gap-3">
              <span className="inline-flex h-20 w-20 shrink-0 items-center justify-center overflow-hidden rounded-full bg-bg-elev-2 text-2xl font-semibold ring-1 ring-inset ring-border">
                {image ? (
                  // eslint-disable-next-line @next/next/no-img-element
                  <img
                    src={image}
                    alt=""
                    className="h-full w-full object-cover"
                    onError={(e) => {
                      (e.currentTarget as HTMLImageElement).style.opacity = '0.2';
                    }}
                  />
                ) : (
                  <span>{initials}</span>
                )}
              </span>
              <div className="flex min-w-0 flex-1 flex-col gap-2">
                <input
                  ref={fileInputRef}
                  type="file"
                  accept="image/*"
                  className="hidden"
                  onChange={onFileChosen}
                />
                <div className="flex flex-wrap gap-2">
                  <Button
                    type="button"
                    size="sm"
                    variant="outline"
                    onClick={() => fileInputRef.current?.click()}
                    disabled={processing}
                  >
                    <ImagePlus className="h-3.5 w-3.5" />
                    {processing ? 'Processing…' : image ? 'Replace image' : 'Upload image'}
                  </Button>
                  {image ? (
                    <Button
                      type="button"
                      size="sm"
                      variant="outline"
                      className="text-fg-muted hover:text-danger"
                      onClick={onRemoveImage}
                      disabled={processing}
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                      Remove
                    </Button>
                  ) : null}
                  <Button
                    type="button"
                    size="sm"
                    variant="ghost"
                    onClick={() => setShowUrlInput((v) => !v)}
                  >
                    <Link2 className="h-3.5 w-3.5" />
                    {showUrlInput ? 'Hide URL input' : 'Or use a URL'}
                  </Button>
                </div>
                <p className="text-xs text-fg-muted">
                  Auto-cropped to a 256×256 square and saved as JPEG. ~15–25 KB.
                </p>
              </div>
            </div>
            {showUrlInput ? (
              <Input
                id="profile-image-url"
                value={image.startsWith('data:') ? '' : image}
                onChange={(e) => setImage(e.target.value.trim())}
                placeholder="https://example.com/avatar.jpg"
                inputMode="url"
                maxLength={2048}
              />
            ) : null}
          </div>

          {err ? <p className="text-xs text-danger">{err}</p> : null}
          <div className="flex gap-2">
            <Button type="button" size="sm" onClick={onSave} disabled={pending || processing}>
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
      <span className="truncate text-right font-medium text-foreground">{value}</span>
    </div>
  );
}

function readFileAsDataUrl(file: File): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(reader.result as string);
    reader.onerror = () => reject(new Error('Could not read file.'));
    reader.readAsDataURL(file);
  });
}

function loadImage(src: string): Promise<HTMLImageElement> {
  return new Promise((resolve, reject) => {
    const img = new Image();
    img.onload = () => resolve(img);
    img.onerror = () => reject(new Error('Could not decode image.'));
    img.src = src;
  });
}

/**
 * Center-crops the image to a square and resizes to `size` px square,
 * then encodes to a JPEG data URL.
 */
async function cropAndResizeToDataUrl(srcDataUrl: string, size: number, quality: number): Promise<string> {
  const img = await loadImage(srcDataUrl);
  const sourceSize = Math.min(img.naturalWidth, img.naturalHeight);
  const sx = (img.naturalWidth - sourceSize) / 2;
  const sy = (img.naturalHeight - sourceSize) / 2;

  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d');
  if (!ctx) throw new Error('Browser does not support canvas 2D context.');
  // White background so transparent PNGs don't end up black after JPEG encoding.
  ctx.fillStyle = '#ffffff';
  ctx.fillRect(0, 0, size, size);
  ctx.imageSmoothingQuality = 'high';
  ctx.drawImage(img, sx, sy, sourceSize, sourceSize, 0, 0, size, size);

  return canvas.toDataURL('image/jpeg', quality);
}
