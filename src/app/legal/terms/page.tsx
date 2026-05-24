import Link from 'next/link';

const LAST_UPDATED = '2026-05-24';
const CONTACT_EMAIL = 'bensonhedge00@gmail.com';
const APP_HOST = 'baniamin.com';

export default function TermsPage() {
  return (
    <main className="container mx-auto max-w-3xl px-6 py-10">
      <Link href="/" className="text-sm text-muted-foreground hover:text-foreground">
        ← Back to Burnrate
      </Link>
      <article className="mt-8 space-y-8">
        <header className="space-y-2">
          <p className="text-[10px] font-semibold uppercase tracking-[0.18em] text-muted-foreground">
            Legal · Terms
          </p>
          <h1 className="text-3xl font-semibold text-foreground">Terms of Service</h1>
          <p className="text-sm text-muted-foreground">
            Effective {LAST_UPDATED}. Hosted at <span className="font-mono">{APP_HOST}</span>.
          </p>
        </header>

        <Section title="1. About the service">
          Burnrate (&ldquo;the service&rdquo;) is a personal money-management web app
          provided by the maintainer at no cost to you. It exists to help individuals log
          spending, see their runway, and generate AI-ready exports of their own data. It
          is intended for personal awareness, not as accounting, tax, legal, or financial
          advice. Do not rely on Burnrate output for filings, fiduciary decisions, or
          investment choices.
        </Section>

        <Section title="2. Eligibility">
          You must be at least 13 years old to create an account. By signing up you confirm
          that the email or Google account you use is yours to control.
        </Section>

        <Section title="3. Your account">
          You are responsible for the security of the email account or Google account that
          authenticates your Burnrate session. We will treat any access to your Burnrate
          account from a valid magic link or Google OAuth flow as authorised by you.
          Use the &ldquo;Sign out everywhere&rdquo; control on the Account page if you
          suspect unauthorised access.
        </Section>

        <Section title="4. Your data">
          You retain all rights to the finance data you enter. Granting Burnrate the right
          to store and display your data to you is a limited operational license; it does
          not transfer ownership. We do not sell, rent, license, or share your finance data
          with third parties for marketing or analytics. See our{' '}
          <Link href="/legal/privacy" className="text-accent underline-offset-4 hover:underline">
            Privacy Policy
          </Link>{' '}
          for the full data-handling disclosure.
        </Section>

        <Section title="5. Acceptable use">
          You agree not to:
          <ul className="mt-2 list-disc space-y-2 pl-5">
            <li>Attempt to access other users&rsquo; data, sessions, or auth tokens.</li>
            <li>Reverse-engineer authentication, scrape across user boundaries, or probe
                for vulnerabilities without coordinated disclosure to the maintainer.</li>
            <li>Use the service to store data unlawful in your jurisdiction.</li>
            <li>Send abusive, spam, or automated traffic that degrades availability for
                other users.</li>
          </ul>
          We reserve the right to suspend access for accounts that violate these terms.
        </Section>

        <Section title="6. Availability and changes">
          Burnrate is provided on an as-is, as-available basis. We make no uptime
          guarantees. The maintainer may modify features, change pricing (currently free),
          relocate to a different hosting provider, or shut down the hosted instance with
          reasonable notice via the in-app banner or email to your account address. In the
          event of shutdown, you will have at least 30 days to export your data before
          deletion.
        </Section>

        <Section title="7. Third-party services">
          Sign-in providers (Google), email delivery (Resend), hosting (Vercel), and the
          database (Turso) operate under their own terms. You agree their terms apply to
          their portion of the integrated experience.
        </Section>

        <Section title="8. Export and deletion">
          You can export your full data set as JSON and permanently delete your account
          from the <Link href="/account" className="text-accent underline-offset-4 hover:underline">Account page</Link> at
          any time. Deletion cascades to every row of finance data tied to your account.
          We are unable to restore data after deletion.
        </Section>

        <Section title="9. No warranty">
          The service is provided WITHOUT WARRANTY OF ANY KIND, express or implied,
          including warranties of merchantability, fitness for a particular purpose, and
          non-infringement. Your use of Burnrate is at your sole risk.
        </Section>

        <Section title="10. Limitation of liability">
          To the maximum extent permitted by law, the maintainer is not liable for any
          indirect, incidental, special, consequential, or punitive damages, or any loss of
          profits or revenues, whether incurred directly or indirectly, or any loss of data
          or other intangible losses, resulting from your use of (or inability to use) the
          service. Where liability cannot be excluded, total aggregate liability is limited
          to the greater of (a) the amount you paid for the service in the 12 months prior
          to the claim (which is typically $0), or (b) USD $50.
        </Section>

        <Section title="11. Indemnity">
          You agree to defend, indemnify, and hold harmless the maintainer from any claim
          arising out of your misuse of the service or your violation of these Terms.
        </Section>

        <Section title="12. Termination">
          You may terminate at any time by deleting your account. We may terminate or
          suspend your access without notice for material breach of these Terms,
          particularly the Acceptable Use clause. Sections that by their nature should
          survive termination (e.g. 4 Your data, 9 No warranty, 10 Limitation of liability)
          survive.
        </Section>

        <Section title="13. Governing law">
          These Terms are governed by the laws of the jurisdiction where the maintainer
          resides. Disputes will be resolved in the courts of that jurisdiction unless
          mandatory consumer-protection rules of your country of residence apply.
        </Section>

        <Section title="14. Changes to these Terms">
          We may revise these Terms; the &ldquo;Effective&rdquo; date at the top will be
          updated when we do. Material changes will be announced via in-app banner or
          email. Continued use after changes constitutes acceptance.
        </Section>

        <Section title="15. Contact">
          Questions about these Terms? Email{' '}
          <a className="text-accent underline-offset-4 hover:underline" href={`mailto:${CONTACT_EMAIL}`}>
            {CONTACT_EMAIL}
          </a>
          .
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
