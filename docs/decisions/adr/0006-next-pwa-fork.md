# 0006 — `@ducanh2912/next-pwa` for PWA on Next.js 15

**Status:** Accepted
**Date:** 2026-05-22

## Context

The original `next-pwa` package by Shadow Walker has not kept pace with Next.js App Router and Next.js 15. Trying to use it produces build warnings, broken caching strategies, and intermittent service-worker registration failures.

Alternatives:

- `@ducanh2912/next-pwa` — maintained community fork explicitly targeting Next.js 13+ App Router.
- `serwist` — newer service-worker toolkit; also viable, slightly different API surface.
- `@vite-pwa` and similar — non-starters under Next.js.

## Decision

We use **`@ducanh2912/next-pwa`** for v1.

PWA is disabled in `dev` (configured via `disable: process.env.NODE_ENV === 'development'`) and enabled in `build`.

If we encounter blocking issues, we will evaluate `serwist` in a future ADR.

## Consequences

**Good:**
- Closest API to what the team brief specified ("next-pwa").
- Active maintenance.
- App Router-aware caching.

**Bad:**
- Fork dependency means the maintainer is a single point of failure. Mitigation: PWA functionality is non-critical; if the package goes unmaintained we can rip it out and fall back to a hand-written service worker.
