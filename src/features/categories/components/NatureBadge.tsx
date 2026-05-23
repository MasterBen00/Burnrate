import type { Category } from '@/core/domain/category';
import { CATEGORY_NATURE_LABELS } from '@/features/categories/labels';
import { cn } from '@/core/lib/cn';

const NATURE_BADGE_CLASS: Record<Category['nature'], string> = {
  mandatory: 'bg-foreground/10 text-foreground',
  discretionary: 'bg-fg-muted/10 text-fg-muted',
  income: 'bg-accent/15 text-accent',
  transfer: 'bg-fg-subtle/10 text-fg-subtle',
};

export function NatureBadge({
  nature,
  className,
}: {
  nature: Category['nature'];
  className?: string;
}) {
  return (
    <span
      className={cn(
        'inline-flex items-center rounded-full px-2 py-0.5 text-[10px] font-medium uppercase tracking-[0.08em]',
        NATURE_BADGE_CLASS[nature],
        className,
      )}
    >
      {CATEGORY_NATURE_LABELS[nature]}
    </span>
  );
}
