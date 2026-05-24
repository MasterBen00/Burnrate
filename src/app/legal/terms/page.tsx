import Link from 'next/link';

export default function TermsPage() {
  return (
    <main className="container mx-auto max-w-3xl px-6 py-10">
      <Link href="/" className="text-sm text-muted-foreground hover:text-foreground">Back to Burnrate</Link>
      <article className="mt-8 space-y-6">
        <header className="space-y-2">
          <p className="text-[10px] font-semibold uppercase tracking-[0.18em] text-muted-foreground">Legal v1</p>
          <h1 className="text-3xl font-semibold text-foreground">Terms</h1>
          <p className="text-sm text-muted-foreground">Last updated: 2026-05-24</p>
        </header>
        <Section title="Personal-use service">
          Burnrate is a free personal finance awareness tool offered for friends and family. It is not accounting, tax, legal, or investment advice.
        </Section>
        <Section title="Your responsibility">
          You are responsible for the accuracy of the data you enter and for reviewing any export before sharing it with an external AI or other service.
        </Section>
        <Section title="Availability">
          The service is provided as-is without uptime guarantees. The maintainer may change or shut down the hosted instance with reasonable notice.
        </Section>
        <Section title="Deletion and export">
          You can download your data and delete your account from the Account page. Deletion removes your account-owned rows from the active database.
        </Section>
      </article>
    </main>
  );
}

function Section({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <section className="space-y-2">
      <h2 className="text-lg font-semibold text-foreground">{title}</h2>
      <p className="leading-7 text-muted-foreground">{children}</p>
    </section>
  );
}
