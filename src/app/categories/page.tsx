import Link from 'next/link';
import { Suspense } from 'react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { CategoryTree } from '@/features/categories/components/server/CategoryTree';
import { AddCategoryForm } from '@/features/categories/components/client/AddCategoryForm';
import { listCategories } from '@/features/categories/queries';
import { APP_NAME } from '@/core/config/constants';

export const dynamic = 'force-dynamic';

export default async function CategoriesPage() {
  const all = await listCategories(false);
  const roots = all.filter((c) => c.parentId === null).map((c) => ({ id: c.id, name: c.name }));

  return (
    <main className="container mx-auto max-w-2xl px-6 py-10">
      <nav className="mb-6 flex items-center gap-4 text-sm">
        <Link href="/" className="text-muted-foreground hover:text-foreground">
          ← Home
        </Link>
        <span className="text-muted-foreground">/</span>
        <Link href="/dashboard" className="text-muted-foreground hover:text-foreground">
          Dashboard
        </Link>
        <span className="text-muted-foreground">/</span>
        <Link href="/accounts" className="text-muted-foreground hover:text-foreground">
          Accounts
        </Link>
        <span className="text-muted-foreground">/</span>
        <span className="font-medium">Categories</span>
        <span className="text-muted-foreground">/</span>
        <Link href="/exports" className="text-muted-foreground hover:text-foreground">
          Exports
        </Link>
      </nav>

      <header className="mb-8 space-y-1">
        <p className="text-xs uppercase tracking-widest text-muted-foreground">{APP_NAME}</p>
        <h1 className="font-display text-foreground">Categories</h1>
        <p className="text-sm text-muted-foreground">
          Two levels deep. Nature drives discretionary / mandatory metrics in exports.
        </p>
      </header>

      <Card className="mb-8">
        <CardHeader>
          <CardTitle>Add category</CardTitle>
        </CardHeader>
        <CardContent>
          <AddCategoryForm roots={roots} />
        </CardContent>
      </Card>

      <section className="space-y-3">
        <h2 className="text-lg font-medium">Your categories</h2>
        <Suspense fallback={<p className="text-sm text-muted-foreground">Loading…</p>}>
          <CategoryTree />
        </Suspense>
      </section>
    </main>
  );
}
