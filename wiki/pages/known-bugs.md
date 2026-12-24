---
title: Known bugs and limits
category: known-bugs
summary: Limits and open problems to know before changing or relying on SpendWise, with the issue to follow for each.
sources:
  - GitHub issues 4 to 19 (2026-12-16)
  - code review of December 2026
related:
  - sync
  - repeating-entries
  - decisions
updated: 2026-12-24
---

# Known bugs and limits

Fixed problems are listed in `wiki/log.md`; this page keeps what is still true. Add a line when you find a bug you won't fix right away, and remove it when it's fixed.

## Open

- **Sync depends on a free service** (issue #19). textdb.dev has no uptime promise. If it goes away, each device keeps its own data but stops syncing. Moving to a store in Faizan's name needs his account.
- **No tests for the screens.** Tests cover the money and sync logic in `src/lib/`; the React views are only checked by building. A change to a sheet or tab needs a manual check in the browser.
- **The sync code is the only key.** Anyone who has it can read and change the data, and there is no way to rotate it without starting sync again.

## Limits by design

- **Bills appear when the app opens**, not at midnight, because there is no server (ADR 0005).
- **A monthly entry is added at most once a month.** Moving a rule's day later in a month where it was already added waits until next month.
- **Dates follow the device's time zone.** "Today" is the device's local date, so traveling across time zones can shift which day an entry lands on.
- **A new version waits until you tap Update** or every SpendWise tab is closed. Tapping Update reloads the page, so an entry still being typed is lost.
- **Deletion marks are kept 90 days.** A device offline for longer drops items that were deleted elsewhere only if it hadn't touched them for 90 days; anything it edited while away comes back.
- **Dark theme only** (ADR 0004).
