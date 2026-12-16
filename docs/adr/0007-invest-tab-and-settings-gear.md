# 0007: Invest gets a dock tab, Settings moves to a gear

- Status: accepted
- Date: 2026-12-16

## Context

SpendWise added an Invest tab: a guide to growing money in Pakistan, with official sources, and a small calculator that reads the entries on the device. The dock already held Home, Activity, the add button, Stats, Budget and Settings. Six tabs plus the add button don't fit a 320 to 360 px phone with 44 px taps and a label under each icon (decision 0006).

## Decision

- The dock holds Home, Activity, add, Stats, Budget and Invest (a sprout icon).
- Settings moves to a 44 px gear button at the top right of the header, on every screen size. It is marked as the current page when Settings is open.
- The Invest view loads on demand (`React.lazy`), so its text doesn't grow the first download. The offline worker still stores its file, so it opens offline.

## Consequences

- People who opened Settings from the dock now find it at the top right. Home's links into Settings still work.
- The dock keeps five tabs and the add button, so the 44 px taps and labels from 0006 stay.
- The guide's figures go out of date. The tab shows the date they were read and a warning after 90 days, and `wiki/pages/invest.md` says how to refresh them.
