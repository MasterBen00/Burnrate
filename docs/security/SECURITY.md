# Security

A short, honest threat model for a personal finance app on Vercel + Turso. F008 is pivoting the app from single-user to a small hosted multi-user service.

---

## Threat model (v1)

**What we protect:**

- The maintainer's transaction history.
- Account balances.
- Generated exports (until handed off to the LLM provider, at which point the model owner's policy applies).

**Who we protect against (in priority order):**

1. **Casual passersby on the maintainer's devices.** Someone who picks up the unlocked phone and opens the browser. (Mitigation: biometric lock — Phase 3.)
2. **Network adversaries.** MITM on Wi-Fi. (Mitigation: HTTPS-only; Vercel handles certs.)
3. **Third parties at LLM providers.** Whatever Claude / GPT / Gemini do with pasted data. (Mitigation: user choice; we never call an LLM directly.)
4. **Database compromise.** Turso is breached, our data leaks. (Mitigation: at-rest encryption is Turso's responsibility; we keep schema minimal so leakage is bounded.)

**Out of scope (we accept the risk):**

- State-level adversaries.
- Targeted attacks on Vercel infrastructure.
- Physical seizure of devices.

## Secrets handling

- All secrets in `.env.local` (gitignored).
- Vercel secrets in the project's environment variables UI; never echoed to logs.
- `.env.example` lists names without values. Used as the documented source.
- Required secrets: `TURSO_DATABASE_URL`, `TURSO_AUTH_TOKEN`, `BETTER_AUTH_SECRET`, `BETTER_AUTH_URL`, `GOOGLE_CLIENT_ID`, `GOOGLE_CLIENT_SECRET`, `RESEND_API_KEY`, `RESEND_FROM_EMAIL`, `MAINTAINER_USER_ID`.

## Data at rest

**v1 (single-user, no auth):** Turso encrypts at rest. Dexie on the client is not encrypted; we accept this. The threat model says casual passersby are the main risk and they would also have the browser session.

**Phase 3 (encrypted exports):** generated exports may be optionally encrypted with a user-provided passphrase before download. Reversible only with the same passphrase. Useful when the user wants to email a snapshot to themselves or store it.

**Phase 3 (encrypted Dexie):** consider WebCrypto-backed encryption of sensitive Dexie fields. Keys live in `IndexedDB` under a non-extractable `CryptoKey`. Tradeoff: blocking the UI on cold start to derive the key. Earn this in with a real need.

## Data in transit

- HTTPS-only enforced by Vercel.
- Service worker (Phase 2) restricted to same-origin.
- No third-party analytics sending data off-app (see ADR-0005 — no in-app AI; corollary: no telemetry vendors that see financial data).

## Auth (F008)

ADR 0009 chooses Better Auth:

- Database-backed sessions, server-side.
- Magic link primary; Google OAuth secondary.
- Cookie: HttpOnly, Secure, SameSite=Strict.
- No email/password login or password reset flow.
- Every server action derives `userId` from the session; clients never submit trusted ownership.
- Ownership failures return not-found semantics to avoid leaking row existence.
- Magic-link requests are rate-limited through Better Auth: 5 requests per hour.
- `/admin` exposes operational metadata only: email, signup/last-activity dates, session count, and row counts. It has no user-finance data viewer.

## F008 hardening checklist

- Verify the Resend sender/domain in production before inviting users. Local build/test cannot prove inbox deliverability.
- Run a Turso backup/restore drill against staging: snapshot production, restore to staging, run migrations, verify founder and second-user row counts, then discard the staging DB.
- Review Vercel logs after deploy for accidental finance payloads. Logs must not include transaction notes, amounts, account names, category names, or export contents.
- Smoke test with the maintainer and one trusted invitee: both sign in, create rows, generate exports, and confirm isolation.

## Biometric lock (future)

When the app runs in a context that supports WebAuthn (most modern mobile browsers):

- Optional setup. Default off.
- Triggers on app open after >5 minutes idle, or after restart.
- Falls back to passphrase if biometric not available.

## Logging

- No PII in logs. ("Transaction created" — yes. "Transaction ৳3,200 for Dining Out" — no.)
- Server-side error logs in Vercel: error message + stack + request ID. No payload bodies.
- Client-side errors (Sentry, future): scrub before send.

## Receipts and attachments (Phase 3)

When receipt attachments land:

- Stored in object storage (R2 or Vercel Blob) with non-guessable keys.
- Signed URLs for retrieval.
- Server enforces ownership check before serving.
- EXIF stripping at upload time.

## Sensitive operations

These warrant a confirm step in the UI:

- Hard delete (any).
- "Reset app" (settings).
- Export download to disk (subtle — at least show the path).
- Cross-currency transfer (if introduced).

## Open questions

- Whether to ever offer "share export" via a public URL. Default: **no**. If demanded, expiring signed URLs only, never permanent.
- Whether to log analytics about feature usage. Default: **no**. The maintainer's preference: zero telemetry until there's a real reason.
