# Scaling Strategy

How Burnrate grows from "personal app on Vercel free" toward "real product if we ever go there". Not commitments — paths.

---

## Scale axes we care about

1. **Data volume** — transactions per user grows ~30/month. After 5 years, ~2000 rows. Trivial.
2. **Multi-tenant** — many users, isolated data. Currently single-tenant; auth is the gate.
3. **Computational load** — export generation, PDF rendering, analyzer pipelines.
4. **Concurrent users** — only meaningful if we add auth and share publicly.

## Phase-by-phase outlook

### Up to Phase 2 (single-user, no auth)

- Turso free tier handles 1 user trivially.
- Vercel free tier handles export generation within timeout.
- No background jobs needed; everything runs in the request lifecycle or on the client.

### Phase 3 (auth, multi-user)

F008 auth/multi-user is now the next build step. ADR 0009 chooses Better Auth, magic link + Google OAuth, database-backed sessions, and shared-DB per-user isolation. Older mentions of Lucia, Clerk, or per-user databases are superseded unless a future ADR reverses this.

When we add auth (Lucia, Clerk, or NextAuth — TBD via future ADR):

- Schema gets a `userId` column on every row. Indexes updated.
- Turso supports per-org databases; we may go single-DB-multi-tenant or per-user-DB depending on numbers.
- Row-level security enforced at the query layer (every query takes a `userId` parameter; service tests verify cross-user isolation).

### Phase 4 (larger workloads)

- **Large exports** — multi-year exports may exceed Vercel's 60s function timeout. Move PDF + multi-year markdown to a background job (QStash or Inngest) that writes the artifact to object storage and notifies the user.
- **Background jobs** — recurring-rule expansion runs daily for each user. QStash + scheduled Vercel cron is the lightweight path. Inngest if we need observability and retries.
- **Worker queues** — only if real concurrency matters. Until then, the outbox + scheduled jobs cover everything.

### Hypothetical Phase 5 (Turso → Postgres)

If we ever outgrow Turso (multi-region, complex queries, full-text search needs):

- Postgres on Neon or Supabase. Drizzle supports both.
- Schema migrates straightforwardly because we don't use libSQL-specific extensions.
- Dexie schema unchanged; sync engine unchanged.
- See `MIGRATION_STRATEGY.md` for the playbook.

## What we will NOT do under scale pressure

- ❌ Add caching layers (Redis) before profiling shows a need.
- ❌ Split the monolith. The Next.js app is the whole product.
- ❌ Microservices. Ever.
- ❌ Premature shard / partition / read-replica. Turso solves this within libSQL.
- ❌ Bring in Kafka / message bus. The outbox is sufficient.

## Cognitive scaling

Code complexity is the real scaling problem for a solo project. Mitigations baked into the architecture:

- Vertical feature slices — new features don't entangle existing ones.
- Pure analyzers / formatters — testable in isolation.
- Hard boundaries (see `BOUNDARY_RULES.md`) — surprise cross-imports are caught by lint.
- AI memory system — context never gets lost; new sessions can rejoin without rediscovery.

This is the scaling that actually matters for a long-running solo project.
