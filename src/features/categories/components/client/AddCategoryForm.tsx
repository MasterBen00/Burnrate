'use client';

import { useState, useTransition } from 'react';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Select } from '@/components/ui/select';
import { createCategory } from '@/features/categories/actions';
import { CATEGORY_NATURES } from '@/core/config/constants';

const FormSchema = z.object({
  name: z.string().min(1, 'Required').max(80),
  parentId: z.string(), // empty string means "root"
  nature: z.enum(CATEGORY_NATURES),
  color: z
    .string()
    .optional()
    .refine((v) => !v || /^#[0-9a-fA-F]{6}$/.test(v), 'Expected #RRGGBB'),
});
type FormValues = z.infer<typeof FormSchema>;

const NATURE_LABEL: Record<(typeof CATEGORY_NATURES)[number], string> = {
  mandatory: 'Mandatory',
  discretionary: 'Discretionary',
  income: 'Income',
  transfer: 'Transfer',
};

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
    formState: { errors },
  } = useForm<FormValues>({
    resolver: zodResolver(FormSchema),
    defaultValues: { name: '', parentId: '', nature: 'discretionary', color: '' },
  });

  const onSubmit = (values: FormValues) => {
    startTransition(async () => {
      try {
        await createCategory({
          name: values.name.trim(),
          parentId: values.parentId === '' ? null : values.parentId,
          nature: values.nature,
          color: values.color?.trim() ? values.color.trim() : null,
          icon: null,
        });
        reset({ name: '', parentId: values.parentId, nature: values.nature, color: '' });
        setStatus({ kind: 'ok' });
      } catch (e) {
        setStatus({ kind: 'err', msg: e instanceof Error ? e.message : 'Failed to save' });
      }
    });
  };

  return (
    <form onSubmit={handleSubmit(onSubmit)} className="space-y-4">
      <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
        <div className="space-y-1.5">
          <Label htmlFor="name">Name</Label>
          <Input id="name" placeholder="e.g. Coffee" autoComplete="off" {...register('name')} />
          {errors.name && <p className="text-xs text-danger">{errors.name.message}</p>}
        </div>
        <div className="space-y-1.5">
          <Label htmlFor="parentId">Parent (optional)</Label>
          <Select id="parentId" {...register('parentId')}>
            <option value="">— Top-level —</option>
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
                {NATURE_LABEL[n]}
              </option>
            ))}
          </Select>
        </div>
        <div className="space-y-1.5">
          <Label htmlFor="color">Color (optional)</Label>
          <Input id="color" placeholder="#10b981" {...register('color')} />
          {errors.color && <p className="text-xs text-danger">{errors.color.message}</p>}
        </div>
      </div>

      <div className="flex items-center gap-3">
        <Button type="submit" disabled={isPending} className="min-w-28">
          {isPending ? 'Saving…' : 'Add category'}
        </Button>
        {status.kind === 'ok' && <span className="text-xs text-positive">Added.</span>}
        {status.kind === 'err' && <span className="text-xs text-danger">{status.msg}</span>}
      </div>
    </form>
  );
}
