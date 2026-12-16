# 0003: textdb.dev as the sync storage, behind an interface

- Status: accepted (to be revisited, see issue #19)
- Date: 2026-12-14, interface added 2026-12-16

## Context

Code-based sync ([0002](0002-code-based-encrypted-sync.md)) needs somewhere to keep one encrypted text blob per code, reachable from a browser without an account or a server of our own.

## Decision

Use textdb.dev, a free service that stores text by id with no sign-up. Since December 2026 the app talks to it only through the `SyncStore` interface in `src/lib/sync-store.ts` (read and write text by id), so another service is one new implementation.

## Consequences

- Nothing to pay for or sign up to.
- No uptime promise and no control over how long data is kept. Backups and each device's own copy are the safety net.
- Moving to a store that belongs to Faizan (for example a free database he signs up for) needs his account, so it is tracked as a separate issue for him (#19).
