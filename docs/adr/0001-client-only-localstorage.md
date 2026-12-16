# 0001: Client-only app with data in localStorage

- Status: accepted
- Date: 2026-12-14

## Context

SpendWise is a personal expense tracker for one person, hosted for free on GitHub Pages, which only serves static files. The repository is public.

## Decision

SpendWise has no server of its own. The whole data set (`AppData`) is one JSON blob in the browser's `localStorage` under `spendwise:v1`, loaded through `validate()` in `src/lib/io.ts`. Personal data reaches a device through an import file or sync, never through the repository.

## Consequences

- Free to host and nothing to run; the app works offline (service worker since December 2026).
- Data lives on each device. Safari may clear it after 7 days without a visit, so SpendWise asks for persistent storage and reminds you to back up when sync is off.
- `localStorage` holds about 5 MB, plenty for years of entries but not for attachments such as receipt photos.
- Every change to the stored shape must go through `validate()`, which is also the migration path for old data and imports.
