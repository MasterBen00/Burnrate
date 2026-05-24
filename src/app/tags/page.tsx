import { NavBar } from '@/app/_components/NavBar';
import { requireUser } from '@/core/auth/session';
import { listTags } from '@/features/tags/queries';
import { TagsManager } from '@/features/tags/components/client/TagsManager';
import { TagActivity } from '@/features/tags/components/server/TagActivity';

export const dynamic = 'force-dynamic';

export default async function TagsPage() {
  const user = await requireUser();
  const tags = await listTags(user.id);

  return (
    <main className="container mx-auto max-w-3xl px-6 py-6 lg:py-8">
      <NavBar />
      <header className="mb-8 space-y-1">
        <p className="text-[10px] font-semibold uppercase tracking-[0.18em] text-muted-foreground">Burnrate</p>
        <h1 className="text-3xl font-semibold text-foreground">Tags</h1>
        <p className="text-sm text-muted-foreground">
          Cross-cutting labels that categories can&apos;t express — e.g. <em>vacation 2026</em>,
          <em> tax-deductible</em>, <em>side hustle</em>. Attach them from the Quick-add form.
        </p>
      </header>
      <div className="space-y-6">
        <TagsManager initialTags={tags} />
        <TagActivity userId={user.id} tags={tags} />
      </div>
    </main>
  );
}
