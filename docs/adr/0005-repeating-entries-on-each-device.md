# 0005: Each device adds repeating entries itself, with the same ids

- Status: accepted
- Date: 2026-12-16

## Context

With no server, nothing adds a monthly bill at midnight. Whichever device opens first has to add it, and two synced devices must not add it twice.

## Decision

`postRecurring()` in `src/lib/posting.ts` adds due entries when the app opens or comes back into view, after the first sync pull when sync is on. Each auto-posted entry gets the id `r-<ruleId>-<date>`, so two devices create the same entry and sync keeps one. Its stamp is midnight of its date, lower than any real edit, so an edit or deletion on another device wins. Entries with a deletion mark are never added again, and a monthly entry is added at most once a month.

## Consequences

- Bills appear the next time you open the app, not at the exact time.
- Changing how ids are made would make synced devices add duplicates, so ids must stay deterministic.
- A device that was offline for a long time still catches up on everything due (up to 120 dates per rule).
