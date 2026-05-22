/**
 * Lightweight timing instrumentation.
 *
 * No vendor integration. Phase 3 may add telemetry hooks if there's a reason to;
 * for now this just lets us measure pipeline stages and surface them in logs / a debug panel.
 *
 * Determinism rule: instrumentation must NEVER affect the result of the function it wraps.
 */

type TimingEntry = { label: string; durationMs: number; at: string };

const entries: TimingEntry[] = [];
const MAX_ENTRIES = 200;

export function time<T>(label: string, fn: () => T): T {
  const start = performance.now();
  try {
    return fn();
  } finally {
    record(label, performance.now() - start);
  }
}

export async function timeAsync<T>(label: string, fn: () => Promise<T>): Promise<T> {
  const start = performance.now();
  try {
    return await fn();
  } finally {
    record(label, performance.now() - start);
  }
}

function record(label: string, durationMs: number) {
  entries.push({ label, durationMs, at: new Date().toISOString() });
  if (entries.length > MAX_ENTRIES) entries.shift();
  // Server-side this lands in Vercel logs; client-side in browser devtools.
  if (typeof console !== 'undefined' && process.env.NODE_ENV !== 'production') {
    console.debug(`[timing] ${label} ${durationMs.toFixed(1)}ms`);
  }
}

export function getRecentTimings(): readonly TimingEntry[] {
  return entries.slice();
}

export function clearTimings(): void {
  entries.length = 0;
}
