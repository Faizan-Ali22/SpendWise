---
title: Sync
category: systems
summary: How devices share data: a code, encryption in the browser, per-item stamps, merge rules and what can go wrong.
sources:
  - src/lib/sync.ts, src/lib/sync-store.ts, src/lib/sync-engine.ts (2026-12-16)
  - docs/adr/0002 and 0003
related:
  - architecture-overview
  - repeating-entries
  - known-bugs
  - decisions
updated: 2026-12-16
---

# Sync

Sync is optional. Without a code, everything stays on the device. Why it works this way: [ADR 0002](../../docs/adr/0002-code-based-encrypted-sync.md) and [ADR 0003](../../docs/adr/0003-textdb-as-sync-store.md).

## How it works

- A 16-character Crockford base32 code is the only secret. PBKDF2-SHA256 derives both the storage id and an AES-GCM key from it.
- Data is gzipped (when the browser supports `CompressionStream`) and encrypted in the browser, then stored through `lib/sync-store.ts`. `SyncStore` is a two-method interface (read and write text by id); `textdb.dev` is the one in use (`syncStore`), so moving to another service means adding one implementation. The service only sees ciphertext.
- `stampChanges()` records a last-edit time per item (`collection:id`) and deletion marks. A repeating rule's `lastPosted` is not an edit. `merge()` keeps the newer edit of each item; a deletion wins when it is newer; equal stamps are settled the same way on every device; a repeating rule keeps the later `lastPosted` of the two copies. Deletion marks older than 90 days are dropped; so a device that was away longer than that doesn't send deleted items back, `merge()` drops a local item the synced copy no longer has when this device already had it at its last sync, it has no deletion mark and it hasn't been touched in 90 days.
- Importing a backup (Settings) offers "Add missing entries" (`mergeBackup()` in `io.ts`: adds only what's missing, skips anything with a deletion mark, removes nothing) or "Replace everything", which with sync on also deletes or undoes newer entries on every device, and says so.
- `runSync()` pulls, merges, pushes when the remote copy differs, and retries up to three rounds if you edited during a fetch. It runs on open, on becoming visible or online, every 45 s while visible, and 1.2 s after a local edit.
- Sync state on the device is `spendwise:sync` (`SyncMeta`: code, stamps, deletion marks, `lastSync`). It is never part of a backup file.

## Where the code is

| File | What it does |
|---|---|
| `src/lib/sync.ts` | Code format, key derivation (PBKDF2-SHA256, 150,000 rounds), encrypt and compress, `pull`/`push`, `stampChanges`, `merge`. Pure apart from crypto and the store. |
| `src/lib/sync-store.ts` | `SyncStore` interface, the `textdb` implementation and `memoryStore()` for tests. |
| `src/lib/sync-engine.ts` | `useSyncedData()`: when to sync, stamping each save, the retry loop, starting and stopping sync, erasing a device. |
| `src/components/SyncTile.tsx` | The Settings tile: start, join, show code, sync now, turn off. |

## Rules to keep

- The synced copy must only ever hold ciphertext. Don't add plain fields to the envelope.
- Every id-bearing collection must be in `COLLECTIONS` and every single value in `SINGLES` in `sync.ts`, or it won't sync.
- Data that arrives from the synced copy must not get new stamps (`fromRemote` in `sync-engine.ts`); otherwise it would look like a fresh edit and overwrite newer edits elsewhere.
- Tests in `src/lib/sync.test.ts` and `src/lib/sync-store.test.ts` cover merges, deletions, long-offline devices and the encrypted round trip. Add a test for any change to `merge()`.
