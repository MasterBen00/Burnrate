import { Suspense } from 'react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { CategoryTree } from '@/features/categories/components/server/CategoryTree';
import { AddCategoryForm } from '@/features/categories/components/client/AddCategoryForm';
import { listCategories } from '@/features/categories/queries';
import { APP_NAME } from '@/core/config/constants';
import { NavBar } from '@/app/_components/NavBar';
import { requireUser } from '@/core/auth/session';

export const dynamic = 'force-dynamic';

export default async function CategoriesPage() {
  const user = await requireUser();
  const all = await listCategories(user.id, false);
  const roots = all.filter((c) => c.parentId === null).map((c) => ({ id: c.id, name: c.name }));

  return (
    <main className="container mx-auto max-w-5xl px-6 py-6 lg:py-8">
      <NavBar />

      <header className="mb-8 space-y-1">
        <p className="text-[10px] font-semibold uppercase tracking-[0.18em] text-muted-foreground">{APP_NAME}</p>
        <h1 className="text-3xl font-semibold text-foreground">Categories</h1>
        <p className="text-sm text-muted-foreground">
          Two levels deep. Nature drives discretionary / mandatory metrics in exports.
        </p>
      </header>

      <div className="grid gap-6 lg:grid-cols-[360px_minmax(0,1fr)]">
        <Card>
          <CardHeader>
            <CardTitle>Add category</CardTitle>
          </CardHeader>
          <CardContent>
            <AddCategoryForm roots={roots} />
          </CardContent>
        </Card>

        <section className="space-y-3">
          <h2 className="text-base font-semibold">Your categories</h2>
          <Suspense fallback={<p className="text-sm text-muted-foreground">Loading...</p>}>
            <CategoryTree userId={user.id} />
          </Suspense>
        </section>
      </div>
    </main>
  );
}
