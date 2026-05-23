import { CategoryCard } from '@/features/categories/components/client/CategoryCard';
import { listCategoryTree } from '@/features/categories/queries';

export async function CategoryTree({ includeArchived = false }: { includeArchived?: boolean }) {
  const roots = await listCategoryTree(includeArchived);
  const rootOptions = roots.map((root) => ({ id: root.id, name: root.name }));

  if (roots.length === 0) {
    return (
      <div className="rounded-lg border border-dashed border-border bg-bg-elev-1 p-8 text-center">
        <p className="text-sm text-muted-foreground">No categories yet. Add one above.</p>
      </div>
    );
  }

  return (
    <ul className="grid gap-2">
      {roots.map((root) => (
        <CategoryCard key={root.id} category={root} rootOptions={rootOptions} />
      ))}
    </ul>
  );
}
