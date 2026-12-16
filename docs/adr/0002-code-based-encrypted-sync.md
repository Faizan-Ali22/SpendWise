# 0002: Sync with a shared code, encrypted on the device

- Status: accepted
- Date: 2026-12-14

## Context

Faizan wanted the same data on his phone and computer. Sign-in accounts would need a backend, a database and password handling. The app is client-only ([0001](0001-client-only-localstorage.md)).

## Decision

Devices sync through a 16-character code shown in Settings. PBKDF2 turns the code into a storage id and an AES-GCM key; the data is gzipped and encrypted in the browser before upload, so the storage service only sees ciphertext. Each item carries a last-edit stamp and deletions leave a mark for 90 days; `merge()` in `src/lib/sync.ts` keeps the newer version of each item, so edits on two devices combine instead of one overwriting the other.

## Consequences

- No accounts or passwords; unlimited devices.
- The code is the only key. Losing it means starting sync again from one device; anyone who has it can read and change the data.
- Conflicts resolve per item by time, so two edits to the same entry keep the later one.
- Moving to sign-in accounts later remains possible; [0003](0003-textdb-as-sync-store.md) keeps the storage service swappable.
