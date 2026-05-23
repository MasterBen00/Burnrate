import { Tag } from 'lucide-react';
import { CategoryCard, type CategoryBudgetSummary } from '@/features/categories/components/client/CategoryCard';
import { listCategoryTree } from '@/features/categories/queries';
import { listBudgets } from '@/features/budgets/queries';
import { DEFAULT_CURRENCY } from '@/core/config/constants';

export async function CategoryTree({ userId, includeArchived = false }: { userId: string; includeArchived?: boolean }) {
  const [roots, budgets] = await Promise.all([
    listCategoryTree(userId, includeArchived),
    listBudgets(userId),
  ]);
  const rootOptions = roots.map((root) => ({ id: root.id, name: root.name }));
  const budgetByCategoryId: Record<string, CategoryBudgetSummary | undefined> = {};
  for (const b of budgets) {
    budgetByCategoryId[b.categoryId] = { amount: b.amount, currency: b.currency };
  }

  if (roots.length === 0) {
    return (
      <div className="flex flex-col items-center justify-center gap-3 rounded-lg border border-dashed border-border bg-bg-elev-1 px-6 py-12 text-center">
        <span className="grid h-12 w-12 place-items-center rounded-full border border-border bg-bg-elev-2 text-muted-foreground">
          <Tag className="h-5 w-5" aria-hidden />
        </span>
        <div className="space-y-1">
          <p className="text-sm font-medium text-foreground">Add your first category</p>
          <p className="mx-auto max-w-sm text-xs text-muted-foreground">
            Categories drive discretionary vs mandatory metrics in your AI export. Try
            <span className="font-medium text-foreground"> Groceries</span>,
            <span className="font-medium text-foreground"> Rent</span>, or
            <span className="font-medium text-foreground"> Coffee</span> to start.
          </p>
        </div>
      </div>
    );
  }

  return (
    <ul className="grid gap-2">
      {roots.map((root) => (
        <CategoryCard
          key={root.id}
          category={root}
          rootOptions={rootOptions}
          budgetByCategoryId={budgetByCategoryId}
          defaultCurrency={DEFAULT_CURRENCY}
        />
      ))}
    </ul>
  );
}
