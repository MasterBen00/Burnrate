import { listCategoryTree } from '@/features/categories/queries';
import { ArchiveCategoryButton } from '@/features/categories/components/client/ArchiveCategoryButton';

const NATURE_LABEL: Record<string, string> = {
  mandatory: 'mandatory',
  discretionary: 'discretionary',
  income: 'income',
  transfer: 'transfer',
};

const NATURE_CLASS: Record<string, string> = {
  mandatory: 'text-foreground',
  discretionary: 'text-muted-foreground',
  income: 'text-positive',
  transfer: 'text-muted-foreground',
};

export async function CategoryTree({ includeArchived = false }: { includeArchived?: boolean }) {
  const roots = await listCategoryTree(includeArchived);

  if (roots.length === 0) {
    return (
      <div className="rounded-lg border border-dashed border-border p-8 text-center">
        <p className="text-sm text-muted-foreground">No categories yet. Add one above.</p>
      </div>
    );
  }

  return (
    <ul className="grid gap-2">
      {roots.map((root) => (
        <li key={root.id} className="rounded-lg border border-border bg-card">
          <div
            className={`flex items-center justify-between gap-3 px-4 py-3 ${root.archivedAt ? 'opacity-60' : ''}`}
          >
            <div className="flex min-w-0 items-baseline gap-2">
              {root.color && (
                <span
                  aria-hidden
                  className="inline-block h-2.5 w-2.5 shrink-0 rounded-full"
                  style={{ backgroundColor: root.color }}
                />
              )}
              <p className="truncate font-medium">{root.name}</p>
              <span className={`text-xs uppercase tracking-wide ${NATURE_CLASS[root.nature] ?? ''}`}>
                {NATURE_LABEL[root.nature]}
              </span>
              {root.archivedAt && <span className="text-xs text-muted-foreground">· archived</span>}
            </div>
            <ArchiveCategoryButton id={root.id} archived={root.archivedAt !== null} />
          </div>

          {root.children.length > 0 && (
            <ul className="border-t border-border">
              {root.children.map((child) => (
                <li
                  key={child.id}
                  className={`flex items-center justify-between gap-3 border-b border-border px-4 py-2.5 pl-10 last:border-b-0 ${child.archivedAt ? 'opacity-60' : ''}`}
                >
                  <div className="flex min-w-0 items-baseline gap-2">
                    {child.color && (
                      <span
                        aria-hidden
                        className="inline-block h-2 w-2 shrink-0 rounded-full"
                        style={{ backgroundColor: child.color }}
                      />
                    )}
                    <p className="truncate text-sm">{child.name}</p>
                    <span className={`text-xs ${NATURE_CLASS[child.nature] ?? ''}`}>{NATURE_LABEL[child.nature]}</span>
                    {child.archivedAt && <span className="text-xs text-muted-foreground">· archived</span>}
                  </div>
                  <ArchiveCategoryButton id={child.id} archived={child.archivedAt !== null} />
                </li>
              ))}
            </ul>
          )}
        </li>
      ))}
    </ul>
  );
}
