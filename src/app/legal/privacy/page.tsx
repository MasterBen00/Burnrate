import Link from 'next/link';

const LAST_UPDATED = '2026-05-24';
const CONTACT_EMAIL = 'bensonhedge00@gmail.com';
const APP_HOST = 'baniamin.com';

export default function PrivacyPage() {
  return (
    <main className="container mx-auto max-w-3xl px-6 py-10">
      <Link href="/" className="text-sm text-muted-foreground hover:text-foreground">
        ← Back to Burnrate
      </Link>
      <article className="mt-8 space-y-8">
        <header className="space-y-2">
          <p className="text-[10px] font-semibold uppercase tracking-[0.18em] text-muted-foreground">
            Legal · Privacy
          </p>
          <h1 className="text-3xl font-semibold text-foreground">Privacy Policy</h1>
          <p className="text-sm text-muted-foreground">
            Effective {LAST_UPDATED}. Hosted at <span className="font-mono">{APP_HOST}</span>.
          </p>
        </header>

        <Section title="Summary">
          Burnrate is a personal money-tracking app. We store the financial entries you make
          and the minimum identity needed to sign you in. We do not sell your data. We do not
          run trackers, analytics pixels, ads, or in-app AI. You can export everything you
          have and delete your account at any time.
        </Section>

        <Section title="What we collect">
          <ul className="list-disc space-y-2 pl-5">
            <li>
              <strong className="text-foreground">Account identity:</strong> your email
              address, and (if you sign in with Google) your name and profile image URL as
              provided by Google. We do not request access to your Gmail, Drive, contacts,
              or any other Google service.
            </li>
            <li>
              <strong className="text-foreground">Authentication sessions:</strong> a session
              identifier (cookie) and approximate IP address plus user-agent string for each
              active session, used to keep you signed in and let you see and revoke sessions
              from the Account page.
            </li>
            <li>
              <strong className="text-foreground">Finance data you enter:</strong> accounts,
              categories, transactions, recurring rules, tags, subscriptions, budgets, savings
              goals, and any notes or amounts you record.
            </li>
            <li>
              <strong className="text-foreground">Operational metadata:</strong> timestamps
              of account creation and last activity, and counts of your rows. Used for
              uptime and to populate your own Account page.
            </li>
          </ul>
        </Section>

        <Section title="What we never collect">
          We do not use third-party analytics (no Google Analytics, no Plausible, no
          Mixpanel). We do not use advertising trackers or marketing pixels. We do not have
          payment processing. We do not send your finance data to any AI service from inside
          the app. The AI-ready exports are generated for you to download or copy and
          paste yourself, on a service you choose.
        </Section>

        <Section title="How we use your data">
          <ul className="list-disc space-y-2 pl-5">
            <li>To authenticate you and keep you signed in.</li>
            <li>To render your dashboard, runway, and exports — only ever to you.</li>
            <li>
              To send transactional email: the magic-link sign-in email and, if enabled, the
              weekly digest email of your own data. We do not send marketing email.
            </li>
            <li>
              For operational integrity: backups, error monitoring (no payload contents),
              and abuse prevention.
            </li>
          </ul>
        </Section>

        <Section title="Subprocessors">
          We rely on the following providers to operate Burnrate. Each receives only what is
          necessary for its function.
          <ul className="mt-2 list-disc space-y-2 pl-5">
            <li>
              <strong className="text-foreground">Vercel</strong> — application hosting and
              serverless function execution. Receives standard HTTP request/response data.
            </li>
            <li>
              <strong className="text-foreground">Turso (libSQL)</strong> — managed database
              storing your account row, finance data, and sessions. Hosted in the region
              configured by the maintainer.
            </li>
            <li>
              <strong className="text-foreground">Resend</strong> — transactional email
              delivery for magic-link sign-in and weekly digests. Receives your email
              address and the email body that you would receive.
            </li>
            <li>
              <strong className="text-foreground">Google</strong> — OAuth identity provider
              when you sign in with Google. Google sees that you authenticated to Burnrate.
              We receive only your email, name, and profile image URL.
            </li>
          </ul>
        </Section>

        <Section title="Cookies">
          Burnrate uses a single first-party authentication cookie issued by the Better Auth
          library. It exists so you remain signed in across page loads. It is not used for
          analytics, advertising, or any cross-site tracking. Sign out (or delete the cookie
          from your browser) to invalidate it locally; use &ldquo;Sign out everywhere&rdquo;
          on the Account page to invalidate every session server-side.
        </Section>

        <Section title="Data location and retention">
          Your data lives in the Turso (libSQL) database for this Burnrate instance. It is
          retained until you delete your account from the Account page, at which point all
          your rows are removed from the active database. Database backups may retain
          deleted rows for up to 30 days before being overwritten. Vercel function logs are
          retained per Vercel&rsquo;s defaults and contain request metadata, not finance
          payloads.
        </Section>

        <Section title="International users">
          Burnrate may be accessed worldwide. Hosting regions for Vercel and Turso may be
          outside your country of residence. By using Burnrate you consent to your data
          being processed in those regions.
        </Section>

        <Section title="Children">
          Burnrate is not directed to children under 13. If you believe a child has signed
          up, contact us and we will remove the account.
        </Section>

        <Section title="Your rights">
          You can, at any time, from the <Link href="/account" className="text-accent underline-offset-4 hover:underline">Account page</Link>:
          <ul className="mt-2 list-disc space-y-2 pl-5">
            <li><strong className="text-foreground">Export your data</strong> as JSON.</li>
            <li>
              <strong className="text-foreground">Wipe transactions by date range</strong>{' '}
              from the Account &rarr; Danger zone section.
            </li>
            <li>
              <strong className="text-foreground">Sign out everywhere</strong> to invalidate
              all active sessions.
            </li>
            <li>
              <strong className="text-foreground">Delete your account</strong> entirely,
              which cascades to every finance row you own.
            </li>
          </ul>
          For correction requests, questions, or to exercise rights granted by laws in your
          jurisdiction (GDPR, CCPA, etc.) email us at the address below.
        </Section>

        <Section title="Changes to this policy">
          When this policy materially changes, we will update the &ldquo;Effective&rdquo;
          date at the top. Continued use after a change indicates acceptance.
        </Section>

        <Section title="Contact">
          Maintainer email: <a className="text-accent underline-offset-4 hover:underline" href={`mailto:${CONTACT_EMAIL}`}>{CONTACT_EMAIL}</a>.
        </Section>
      </article>
    </main>
  );
}

function Section({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <section className="space-y-2">
      <h2 className="text-lg font-semibold text-foreground">{title}</h2>
      <div className="leading-7 text-muted-foreground">{children}</div>
    </section>
  );
}
