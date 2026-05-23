'use client';

import { useEffect, useId, useState, useTransition } from 'react';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { Archive, Pencil, RotateCcw, Save, X } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Select } from '@/components/ui/select';
import { CATEGORY_NATURES } from '@/core/config/constants';
import type { CategoryNode } from '@/core/domain/category';
import { archiveCategory, restoreCategory, updateCategory } from '@/features/categories/actions';
import {
  CategoryBasicsInputSchema,
  type CategoryBasicsInput,
} from '@/features/categories/dto';
import {
  CATEGORY_COLOR_OPTIONS,
  CATEGORY_ICON_OPTIONS,
  CATEGORY_NATURE_LABELS,
} from '@/features/categories/labels';
import { NatureBadge } from '@/features/categories/components/NatureBadge';
import type { RootCategoryOption } from './AddCategoryForm';
import { CategoryIcon } from './CategoryIcon';
import { CategoryBudgetButton } from '@/features/budgets/components/client/CategoryBudgetButton';

export type CategoryBudgetSummary = { amount: number; currency: string };

type Status = { kind: 'idle' } | { kind: 'ok'; msg: string } | { kind: 'err'; msg: string };

export function CategoryCard({
  category,
  rootOptions,
  depth = 0,
  budgetByCategoryId,
  defaultCurrency,
}: {
  category: CategoryNode;
  rootOptions: RootCategoryOption[];
  depth?: 0 | 1;
  budgetByCategoryId: Record<string, CategoryBudgetSummary | undefined>;
  defaultCurrency: string;
}) {
  const currentBudget = budgetByCategoryId[category.id];
  const nameId = useId();
  const parentId = useId();
  const natureId = useId();
  const iconId = useId();
  const colorId = useId();
  const [isEditing, setIsEditing] = useState(false);
  const [isPending, startTransition] = useTransition();
  const [status, setStatus] = useState<Status>({ kind: 'idle' });
  const archived = category.archivedAt !== null;
  const canChangeParent = category.children.length === 0;

  const {
    register,
    handleSubmit,
    reset,
    setValue,
    watch,
    formState: { errors },
  } = useForm<CategoryBasicsInput>({
    resolver: zodResolver(CategoryBasicsInputSchema),
    defaultValues: {
      name: category.name,
      parentId: category.parentId,
      nature: category.nature,
      icon: category.icon,
      color: category.color,
    },
  });
  const selectedColor = watch('color');
  const selectedIcon = watch('icon');

  useEffect(() => {
    reset({
      name: category.name,
      parentId: category.parentId,
      nature: category.nature,
      icon: category.icon,
      color: category.color,
    });
  }, [category.color, category.icon, category.name, category.nature, category.parentId, reset]);

  const parentChoices = rootOptions.filter((option) => option.id !== category.id);

  const onSubmit = (values: CategoryBasicsInput) => {
    startTransition(async () => {
      try {
        await updateCategory({
          id: category.id,
          name: values.name.trim(),
          parentId: canChangeParent ? values.parentId : category.parentId,
          nature: values.nature,
          icon: values.icon,
          color: values.color,
        });
        setIsEditing(false);
        setStatus({ kind: 'ok', msg: 'Saved.' });
      } catch (e) {
        setStatus({ kind: 'err', msg: e instanceof Error ? e.message : 'Failed to save.' });
      }
    });
  };

  const onArchiveToggle = () => {
    if (!archived && !confirm('Archive this category? Existing transactions are preserved.')) return;

    startTransition(async () => {
      try {
        if (archived) await restoreCategory(category.id);
        else await archiveCategory(category.id);
        setIsEditing(false);
        setStatus({ kind: 'ok', msg: archived ? 'Restored.' : 'Archived.' });
      } catch (e) {
        setStatus({ kind: 'err', msg: e instanceof Error ? e.message : 'Failed to update.' });
      }
    });
  };

  const cancelEdit = () => {
    reset({
      name: category.name,
      parentId: category.parentId,
      nature: category.nature,
      icon: category.icon,
      color: category.color,
    });
    setIsEditing(false);
    setStatus({ kind: 'idle' });
  };

  return (
    <li
      className={`${
        depth === 0 ? 'rounded-lg border border-border bg-card shadow-card' : 'border-b border-border last:border-b-0'
      } ${archived ? 'opacity-60' : ''}`}
    >
      <div className={`flex flex-col gap-3 px-4 py-3 sm:flex-row sm:items-start sm:justify-between ${depth === 1 ? 'pl-10' : ''}`}>
        <div className="flex min-w-0 items-baseline gap-2">
          <span className="inline-flex shrink-0 text-muted-foreground">
            <CategoryIcon name={category.icon} className={depth === 0 ? 'h-4 w-4' : 'h-3.5 w-3.5'} />
          </span>
          {category.color && (
            <span
              aria-hidden
              className={`${depth === 0 ? 'h-2.5 w-2.5' : 'h-2 w-2'} inline-block shrink-0 rounded-full`}
              style={{ backgroundColor: category.color }}
            />
          )}
          <p className={`truncate ${depth === 0 ? 'font-medium' : 'text-sm'}`}>{category.name}</p>
          <NatureBadge nature={category.nature} />
          {archived && <span className="text-xs text-muted-foreground">Archived</span>}
        </div>

        <div className="flex flex-wrap items-center gap-2 sm:justify-end">
          <Button
            type="button"
            variant="ghost"
            size="sm"
            disabled={isPending}
            onClick={() => {
              setIsEditing(true);
              setStatus({ kind: 'idle' });
            }}
          >
            <Pencil className="h-4 w-4" aria-hidden="true" />
            Edit
          </Button>
          <Button type="button" variant="ghost" size="sm" disabled={isPending} onClick={onArchiveToggle}>
            {archived ? (
              <RotateCcw className="h-4 w-4" aria-hidden="true" />
            ) : (
              <Archive className="h-4 w-4" aria-hidden="true" />
            )}
            {archived ? 'Restore' : 'Archive'}
          </Button>
        </div>
      </div>

      {!archived && !isEditing ? (
        <div className={`px-4 pb-3 ${depth === 1 ? 'pl-10' : ''}`}>
          <CategoryBudgetButton
            categoryId={category.id}
            currentAmount={currentBudget?.amount ?? null}
            currentCurrency={currentBudget?.currency ?? null}
            defaultCurrency={defaultCurrency}
          />
        </div>
      ) : null}

      {isEditing && (
        <form onSubmit={handleSubmit(onSubmit)} className={`mx-4 mb-3 rounded-md border border-border bg-bg-elev-1 p-3 ${depth === 1 ? 'ml-10' : ''}`}>
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            <div className="space-y-1.5">
              <Label htmlFor={nameId}>Name</Label>
              <Input id={nameId} autoComplete="off" {...register('name')} />
              {errors.name && <p className="text-xs text-danger">{errors.name.message}</p>}
            </div>
            <div className="space-y-1.5">
              <Label htmlFor={parentId}>Parent</Label>
              <Select
                id={parentId}
                disabled={!canChangeParent}
                value={watch('parentId') ?? ''}
                onChange={(event) => {
                  setValue('parentId', event.target.value === '' ? null : event.target.value, {
                    shouldDirty: true,
                    shouldValidate: true,
                  });
                }}
              >
                <option value="">Top-level</option>
                {parentChoices.map((option) => (
                  <option key={option.id} value={option.id}>
                    {option.name}
                  </option>
                ))}
              </Select>
            </div>
          </div>

          <div className="mt-3 grid grid-cols-1 gap-3 sm:grid-cols-2">
            <div className="space-y-1.5">
              <Label htmlFor={natureId}>Nature</Label>
              <Select id={natureId} {...register('nature')}>
                {CATEGORY_NATURES.map((nature) => (
                  <option key={nature} value={nature}>
                    {CATEGORY_NATURE_LABELS[nature]}
                  </option>
                ))}
              </Select>
            </div>
            <div className="space-y-1.5">
              <Label htmlFor={iconId}>Icon</Label>
              <div id={iconId} className="flex flex-wrap gap-2">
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

          <div className="mt-3 grid grid-cols-1 gap-3 sm:grid-cols-2">
            <div className="space-y-1.5">
              <Label htmlFor={colorId}>Color</Label>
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
                <button
                  type="button"
                  className={`h-7 rounded-md border px-2 text-xs ${
                    selectedColor === null ? 'border-foreground ring-2 ring-ring ring-offset-2' : 'border-border'
                  }`}
                  onClick={() => setValue('color', null, { shouldDirty: true, shouldValidate: true })}
                >
                  None
                </button>
              </div>
              <Input
                id={colorId}
                placeholder="#10b981"
                value={selectedColor ?? ''}
                onChange={(event) =>
                  setValue('color', event.target.value.trim() === '' ? null : event.target.value, {
                    shouldDirty: true,
                    shouldValidate: true,
                  })
                }
              />
              {errors.color && <p className="text-xs text-danger">{errors.color.message}</p>}
            </div>
          </div>

          <div className="mt-3 flex flex-wrap items-center gap-2">
            <Button type="submit" size="sm" disabled={isPending}>
              <Save className="h-4 w-4" aria-hidden="true" />
              {isPending ? 'Saving...' : 'Save'}
            </Button>
            <Button type="button" size="sm" variant="ghost" disabled={isPending} onClick={cancelEdit}>
              <X className="h-4 w-4" aria-hidden="true" />
              Cancel
            </Button>
          </div>
        </form>
      )}

      {status.kind !== 'idle' && (
        <p
          className={`px-4 pb-3 text-xs ${status.kind === 'ok' ? 'text-positive' : 'text-danger'}`}
          aria-live="polite"
        >
          {status.msg}
        </p>
      )}

      {depth === 0 && category.children.length > 0 && (
        <ul className="border-t border-border">
          {category.children.map((child) => (
            <CategoryCard
              key={child.id}
              category={child}
              rootOptions={rootOptions}
              depth={1}
              budgetByCategoryId={budgetByCategoryId}
              defaultCurrency={defaultCurrency}
            />
          ))}
        </ul>
      )}
    </li>
  );
}
