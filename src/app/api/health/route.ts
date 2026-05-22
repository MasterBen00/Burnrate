import 'server-only';
import { NextResponse } from 'next/server';

const startedAt = Date.now();

export async function GET() {
  // Lightweight readiness probe. Once core/db/client.ts is wired, this should ping Turso.
  // Kept intentionally minimal in the scaffold so /api/health works even without env vars set.
  return NextResponse.json({
    ok: true,
    turso: Boolean(process.env.TURSO_DATABASE_URL),
    uptimeMs: Date.now() - startedAt,
    version: process.env.NEXT_PUBLIC_BUILD_VERSION ?? 'dev',
  });
}
