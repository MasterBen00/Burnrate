'use client';

import { useState, useTransition } from 'react';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Select } from '@/components/ui/select';
import { CATEGORY_NATURES } from '@/core/config/constants';
import { createCategory } from '@/features/categories/actions';
import { CategoryBasicsInputSchema } from '@/features/categories/dto';
import {
  CATEGORY_COLOR_OPTIONS,
  CATEGORY_ICON_OPTIONS,
  CATEGORY_NATURE_LABELS,
} from '@/features/categories/labels';
import { CategoryIcon } from './CategoryIcon';

const FormSchema = z.object({
  name: CategoryBasicsInputSchema.shape.name,
  parentId: z.string(), // empty string means "root"
  nature: CategoryBasicsInputSchema.shape.nature,
  icon: CategoryBasicsInputSchema.shape.icon,
  color: z
    .string()
    .optional()
    .refine((v) => !v || /^#[0-9a-fA-F]{6}$/.test(v), 'Expected #RRGGBB'),
});
type FormValues = z.infer<typeof FormSchema>;

export type RootCategoryOption = { id: string; name: string };

export function AddCategoryForm({ roots }: { roots: RootCategoryOption[] }) {
  const [isPending, startTransition] = useTransition();
  const [status, setStatus] = useState<{ kind: 'idle' } | { kind: 'ok' } | { kind: 'err'; msg: string }>({
    kind: 'idle',
  });

  const {
    register,
    handleSubmit,
    reset,
    setValue,
    watch,
    formState: { errors },
  } = useForm<FormValues>({
    resolver: zodResolver(FormSchema),
    defaultValues: { name: '', parentId: '', nature: 'discretionary', icon: null, color: '' },
  });
  const selectedColor = watch('color');
  const selectedIcon = watch('icon');

  const onSubmit = (values: FormValues) => {
    startTransition(async () => {
      try {
        await createCategory({
          name: values.name.trim(),
          parentId: values.parentId === '' ? null : values.parentId,
          nature: values.nature,
          color: values.color?.trim() ? values.color.trim() : null,
          icon: values.icon,
        });
        reset({ name: '', parentId: values.parentId, nature: values.nature, icon: values.icon, color: '' });
        setStatus({ kind: 'ok' });
      } catch (e) {
        setStatus({ kind: 'err', msg: e instanceof Error ? e.message : 'Failed to save' });
      }
    });
  };

  return (
    <form onSubmit={handleSubmit(onSubmit)} className="space-y-4">
      <div className="grid grid-cols-1 items-end gap-3 sm:grid-cols-2">
        <div className="space-y-1.5">
          <Label htmlFor="name">Name</Label>
          <Input id="name" placeholder="e.g. Coffee" autoComplete="off" {...register('name')} />
          {errors.name && <p className="text-xs text-danger">{errors.name.message}</p>}
        </div>
        <div className="space-y-1.5">
          <Label htmlFor="parentId" className="flex items-center gap-1.5">
            <span>Parent</span>
            <span className="text-[9px] normal-case tracking-normal text-fg-subtle">optional</span>
          </Label>
          <Select id="parentId" {...register('parentId')}>
            <option value="">Top-level</option>
            {roots.map((r) => (
              <option key={r.id} value={r.id}>
                {r.name}
              </option>
            ))}
          </Select>
        </div>
      </div>

      <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
        <div className="space-y-1.5">
          <Label htmlFor="nature">Nature</Label>
          <Select id="nature" {...register('nature')}>
            {CATEGORY_NATURES.map((n) => (
              <option key={n} value={n}>
                {CATEGORY_NATURE_LABELS[n]}
              </option>
            ))}
          </Select>
        </div>
        <div className="space-y-1.5">
          <Label>Icon</Label>
          <div className="flex flex-wrap gap-2">
            {CATEGORY_ICON_OPTIONS.map((icon) => (
              <button
                key={icon}
                type="button"
                className={`flex h-8 w-8 items-center justify-center rounded-md border ${
                  selectedIcon === icon ? 'border-foreground ring-2 ring-ring ring-offset-2' : 'border-border'
                }`}
                aria-label={`Use ${icon}`}
                onClick={() => setValue('icon', icon, { shouldDirty: true, shouldValidate: true })}
              >
                <CategoryIcon name={icon} />
              </button>
            ))}
            <button
              type="button"
              className={`h-8 rounded-md border px-2 text-xs ${
                selectedIcon === null ? 'border-foreground ring-2 ring-ring ring-offset-2' : 'border-border'
              }`}
              onClick={() => setValue('icon', null, { shouldDirty: true, shouldValidate: true })}
            >
              None
            </button>
          </div>
        </div>
      </div>

      <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
        <div className="space-y-1.5">
          <Label htmlFor="color" className="flex items-center gap-1.5">
            <span>Color</span>
            <span className="text-[9px] normal-case tracking-normal text-fg-subtle">optional</span>
          </Label>
          <div className="flex flex-wrap gap-2">
            {CATEGORY_COLOR_OPTIONS.map((color) => (
              <button
                key={color}
                type="button"
                className={`h-7 w-7 rounded-full border ${
                  selectedColor === color ? 'border-foreground ring-2 ring-ring ring-offset-2' : 'border-border'
                }`}
                style={{ backgroundColor: color }}
                aria-label={`Use ${color}`}
                onClick={() => setValue('color', color, { shouldDirty: true, shouldValidate: true })}
              />
            ))}
          </div>
          <Input id="color" placeholder="#10b981" {...register('color')} />
          {errors.color && <p className="text-xs text-danger">{errors.color.message}</p>}
        </div>
      </div>

      <div className="flex items-center gap-3">
        <Button type="submit" disabled={isPending} className="min-w-28">
          {isPending ? 'Saving...' : 'Add category'}
        </Button>
        {status.kind === 'ok' && <span className="text-xs text-positive">Added.</span>}
        {status.kind === 'err' && <span className="text-xs text-danger">{status.msg}</span>}
      </div>
    </form>
  );
}
