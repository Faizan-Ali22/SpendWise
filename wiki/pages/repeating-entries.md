---
title: Repeating entries
category: systems
summary: How weekly and monthly entries are scheduled and added on each device, including month-end days and sync safety.
sources:
  - src/lib/recurring.ts, src/lib/posting.ts (2026-12-16)
  - docs/adr/0005
related:
  - sync
  - architecture-overview
  - known-bugs
updated: 2026-12-16
---

# Repeating entries

A repeating entry (`Recurring`) is a rule: amount, category, account, weekly on a weekday or monthly on a day, a start date and an optional end date. Why each device adds them itself: [ADR 0005](../../docs/adr/0005-repeating-entries-on-each-device.md).

## Scheduling (`src/lib/recurring.ts`)

- `nextOn(rule, from)`: the next date on or after `from`. Monthly days run 1 to 31; a month without that day uses its last day, so day 31 means "last day of the month" and a bill for the 30th lands on 28 or 29 February.
- `dueDates(rule, upTo)`: every date after `lastPosted` up to `upTo`, at most 120. A monthly rule never gets a second date in a month it was already added in. Older versions added bills for the 29th to 31st on the 28th; this stops them coming back a second time that month.
- `upcoming()` and `scheduledIn()` give the next few dates and what is still to come in a budget period, with the same once-a-month rule.
- `monthlyLabel()` is the text Settings shows ("Monthly on the last day").

## Adding them (`src/lib/posting.ts`)

`postRecurring()` in `lib/posting.ts` runs on open and whenever the tab becomes visible. With sync on it runs only after that sync has pulled, so a device that was closed for a while doesn't post a bill with an amount another device changed, or bring back one it deleted. Posted entries get the id `r-<recurringId>-<date>` and `createdAt` = midnight of their date, so two synced devices post the very same entry. Their sync stamp is also midnight of their date (`autoStamp`), lower than any real edit, so an edit or deletion on another device always wins. Entries with a deletion mark are never posted again.

## Rules to keep

- Keep posted ids `r-<ruleId>-<date>`; any other scheme makes synced devices add duplicates.
- A rule's `lastPosted` changes on every device as bills are added, so it is not an edit for sync, and `merge()` keeps the later one.
- Editing a rule's start date clears `lastPosted`; already-added entries stay as they are.
- Tests: `src/lib/recurring.test.ts` and the repeating-entry cases in `src/lib/sync.test.ts`.
