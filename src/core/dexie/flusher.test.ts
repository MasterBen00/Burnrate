import { describe, it, expect, vi, beforeEach } from 'vitest';
import { calculateNextAttemptAt, MAX_ATTEMPTS } from './flusher';

vi.mock('./db', () => ({
  db: {
    outbox: {
      where: vi.fn(),
      update: vi.fn(),
      delete: vi.fn(),
    },
  },
}));

describe('calculateNextAttemptAt', () => {
  it('returns a future ISO string for attempt 0', () => {
    const before = Date.now();
    const result = calculateNextAttemptAt(0);
    const after = Date.now();
    const ts = Date.parse(result);
    expect(ts).toBeGreaterThanOrEqual(before + 1000);
    expect(ts).toBeLessThanOrEqual(after + 1500);
  });

  it('doubles delay with each attempt', () => {
    const now = Date.now();
    const t0 = Date.parse(calculateNextAttemptAt(0)) - now;
    const t1 = Date.parse(calculateNextAttemptAt(1)) - now;
    const t2 = Date.parse(calculateNextAttemptAt(2)) - now;
    expect(t1).toBeGreaterThan(t0);
    expect(t2).toBeGreaterThan(t1);
  });

  it('caps at MAX_BACKOFF_MS', () => {
    const t = Date.parse(calculateNextAttemptAt(20));
    const now = Date.now();
    expect(t - now).toBeLessThanOrEqual(31_000);
  });
});

describe('flush', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    Object.defineProperty(navigator, 'onLine', { value: true, writable: true, configurable: true });
  });

  it('returns immediately when offline', async () => {
    Object.defineProperty(navigator, 'onLine', { value: false, writable: true, configurable: true });
    const { flush } = await import('./flusher');
    const applyMutation = vi.fn();
    await flush(applyMutation);
    expect(applyMutation).not.toHaveBeenCalled();
  });

  it('returns immediately when no pending items', async () => {
    const { db } = await import('./db');
    vi.mocked(db.outbox.where).mockReturnValue({
      equals: vi.fn().mockReturnValue({
        filter: vi.fn().mockReturnValue({ first: vi.fn().mockResolvedValue(null) }),
      }),
    } as unknown as ReturnType<typeof db.outbox.where>);
    const { flush } = await import('./flusher');
    const applyMutation = vi.fn();
    await flush(applyMutation);
    expect(applyMutation).not.toHaveBeenCalled();
  });
});

describe('MAX_ATTEMPTS', () => {
  it('is 5', () => {
    expect(MAX_ATTEMPTS).toBe(5);
  });
});
