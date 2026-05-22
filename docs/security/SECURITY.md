# Security

A short, honest threat model for a single-user personal finance app on Vercel + Turso.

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
- Required secrets: `TURSO_DATABASE_URL`, `TURSO_AUTH_TOKEN`. (Future: auth provider keys.)

## Data at rest

**v1 (single-user, no auth):** Turso encrypts at rest. Dexie on the client is not encrypted; we accept this. The threat model says casual passersby are the main risk and they would also have the browser session.

**Phase 3 (encrypted exports):** generated exports may be optionally encrypted with a user-provided passphrase before download. Reversible only with the same passphrase. Useful when the user wants to email a snapshot to themselves or store it.

**Phase 3 (encrypted Dexie):** consider WebCrypto-backed encryption of sensitive Dexie fields. Keys live in `IndexedDB` under a non-extractable `CryptoKey`. Tradeoff: blocking the UI on cold start to derive the key. Earn this in with a real need.

## Data in transit

- HTTPS-only enforced by Vercel.
- Service worker (Phase 2) restricted to same-origin.
- No third-party analytics sending data off-app (see ADR-0005 — no in-app AI; corollary: no telemetry vendors that see financial data).

## Auth (future)

When auth lands (Phase 3):

- Session-based, server-side. Lucia or Clerk (TBD via ADR).
- Cookie: HttpOnly, Secure, SameSite=Strict.
- No password storage on our side if we use a managed provider.
- 2FA via TOTP from launch of auth.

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
