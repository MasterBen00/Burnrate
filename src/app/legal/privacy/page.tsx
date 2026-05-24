import Link from 'next/link';

export default function PrivacyPage() {
  return (
    <main className="container mx-auto max-w-3xl px-6 py-10">
      <Link href="/" className="text-sm text-muted-foreground hover:text-foreground">Back to Burnrate</Link>
      <article className="mt-8 space-y-6">
        <header className="space-y-2">
          <p className="text-[10px] font-semibold uppercase tracking-[0.18em] text-muted-foreground">Legal v1</p>
          <h1 className="text-3xl font-semibold text-foreground">Privacy Policy</h1>
          <p className="text-sm text-muted-foreground">Last updated: 2026-05-24</p>
        </header>
        <Section title="What Burnrate collects">
          Burnrate stores your email address, optional profile name/image from Google sign-in, and the financial records you enter: accounts, categories, transactions, recurring rules, and related settings.
        </Section>
        <Section title="What Burnrate does not collect">
          Burnrate does not use third-party trackers, analytics pixels, payment processors, or in-app AI. Your AI-ready exports are generated for you to download or copy.
        </Section>
        <Section title="Storage and retention">
          Account and finance data is stored in the hosted Turso database for this Burnrate instance. Data remains until you delete your account. Backups may retain deleted data for up to 30 days.
        </Section>
        <Section title="Cookies">
          Burnrate uses an authentication session cookie so you can stay signed in. It is not an advertising or analytics cookie.
        </Section>
        <Section title="Your rights">
          You can download your account data and delete your account from the Account page. For correction requests or questions, contact the maintainer.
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
