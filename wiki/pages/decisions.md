---
title: Decisions
category: decisions
summary: Index of the decision records in docs/adr/ with one line each on what was decided.
sources:
  - docs/adr/ (2026-12-16)
related:
  - architecture-overview
  - sync
  - known-bugs
updated: 2026-12-16
---

# Decisions

The full records are in `docs/adr/`. Add a new numbered file there for a decision that would surprise someone later, then add a line here.

| Record | Decision |
|---|---|
| [0001](../../docs/adr/0001-client-only-localstorage.md) | No server: all data in the browser's localStorage, hosted on GitHub Pages. |
| [0002](../../docs/adr/0002-code-based-encrypted-sync.md) | Sync with a 16-character code instead of accounts; encrypted in the browser, merged per item. |
| [0003](../../docs/adr/0003-textdb-as-sync-store.md) | textdb.dev stores the encrypted copy, behind the `SyncStore` interface so it can be swapped. |
| [0004](../../docs/adr/0004-dark-only-theme.md) | One dark theme for the glass look. |
| [0005](../../docs/adr/0005-repeating-entries-on-each-device.md) | Each device adds repeating entries itself, with the same ids, so sync keeps one copy. |
| [0006](../../docs/adr/0006-ui-rules-for-small-screens.md) | Every screen follows the UI rules: one daily amount, 44 px taps, 12 px text, errors beside the button. |
| [0007](../../docs/adr/0007-invest-tab-and-settings-gear.md) | Invest takes a dock tab; Settings moves to a gear at the top right; the Invest view loads on demand. |
