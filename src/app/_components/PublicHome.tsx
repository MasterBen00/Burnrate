import Link from 'next/link';
import { Button } from '@/components/ui/button';
import { SampleStatement } from './SampleStatement';

export function PublicHome() {
  return (
    <main className="container mx-auto max-w-3xl px-6 py-12 md:py-16">
      <section className="space-y-6">
        <p className="text-[10px] font-semibold uppercase tracking-[0.18em] text-muted-foreground">
          Burnrate
        </p>
        <h1 className="text-4xl font-semibold leading-tight text-foreground md:text-5xl">
          Personal money management for awareness, not accounting.
        </h1>
        <p className="max-w-2xl text-base leading-7 text-muted-foreground md:text-lg">
          Log what you spend. See how many days of runway you have left. Export a structured
          snapshot you can hand to any AI for analysis.
        </p>
        <div className="flex flex-wrap items-center gap-3 pt-2">
          <Button asChild size="lg">
            <Link href="/login">Sign in</Link>
          </Button>
          <p className="text-xs text-muted-foreground">
            Email magic link or Google. No password.
          </p>
        </div>
      </section>

      <div className="mt-10">
        <SampleStatement />
      </div>
      <div className="my-12 h-px bg-border md:my-16" />

      <Section eyebrow="01" title="What it does">
        Track every expense, income, and transfer. Group them by account and category. Burnrate
        computes daily burn, monthly burn, savings rate, and survival runway from the same
        ledger — no extra setup, no double-entry.
      </Section>

      <div className="my-10 h-px bg-border" />

      <Section eyebrow="02" title="How it&rsquo;s different">
        No in-app AI. Burnrate produces clean Markdown, JSON, CSV, and PDF exports designed to
        be pasted into Claude, ChatGPT, or whatever model you trust. You pick the model. You
        own the analysis.
      </Section>

      <div className="my-10 h-px bg-border" />

      <Section eyebrow="03" title="Privacy">
        No analytics, ad pixels, or marketing trackers. Your finance data lives in your
        account and is shown only to you. Export everything as JSON or delete the account
        completely whenever you want.
      </Section>

      <div className="mt-12 flex flex-wrap items-center gap-3 md:mt-16">
        <Button asChild>
          <Link href="/login">Get started</Link>
        </Button>
        <Link
          href="/legal/privacy"
          className="text-sm text-muted-foreground underline-offset-4 hover:text-foreground hover:underline"
        >
          Read the privacy policy
        </Link>
      </div>
    </main>
  );
}

function Section({
  eyebrow,
  title,
  children,
}: {
  eyebrow: string;
  title: string;
  children: React.ReactNode;
}) {
  return (
    <section className="grid gap-4 md:grid-cols-[120px_1fr] md:gap-8">
      <p className="text-[10px] font-semibold uppercase tracking-[0.18em] text-muted-foreground">
        {eyebrow}
      </p>
      <div className="space-y-3">
        <h2 className="text-xl font-semibold text-foreground md:text-2xl">{title}</h2>
        <p className="leading-7 text-muted-foreground">{children}</p>
      </div>
    </section>
  );
}
