---
title: Architecture overview
category: architecture
summary: How SpendWise is built: one client-only React app, a single data blob in localStorage, optional encrypted sync, deployed to GitHub Pages.
sources:
  - code scan of src/ at commit 76cf862 (2026-12-16)
related: []
updated: 2026-12-16
---

# Architecture overview

SpendWise is a static, client-only expense tracker. There is no backend of its own: all data lives in the browser, and an optional sync step stores an encrypted copy on a third-party text store.

## Stack and build

- Vite 8, React 19, TypeScript (strict, `noUnusedLocals`), Tailwind CSS 4 through `@tailwindcss/vite`, Framer Motion, lucide-react icons.
- `npm run build` runs `tsc -b && vite build`. `tsconfig.json` only includes `src/`.
- `vite.config.ts` sets `base` from `BASE_PATH`, defaulting to `/SpendWise/`.
- `.github/workflows/deploy.yml` builds on every push to `main` and deploys `dist/` to GitHub Pages.
- No test runner and no linter are set up yet. The type check in the build is the only automatic check.

## Layout of `src/`

| Path | Role |
|---|---|
| `main.tsx` | Entry. Installs the scroll guard, wraps `App` in `MotionConfig reducedMotion="user"`. |
| `App.tsx` | Shell: five tabs (Home, Activity, Stats, Budget, Settings), toasts, the shared transaction editor, bottom tab bar. Provides `UICtx`. |
| `lib/types.ts` | The data model. `AppData` is the whole saved state. |
| `lib/store.tsx` | `StoreProvider` / `useStore`: owns `AppData` in React state, saves it, posts repeating entries, runs sync, shows toasts. |
| `lib/sync.ts` | Sync code, key derivation, encrypt/compress, pull/push, per-item stamps and merge. |
| `lib/calc.ts` | Pure helpers: balances, totals, per-category slices, budget line spending, daily spend. |
| `lib/period.ts` | "Budget until payday" math: active period, balance-following budgets, per-day allowance. |
| `lib/recurring.ts` | Weekly/monthly schedule math for repeating entries. |
| `lib/dates.ts`, `lib/format.ts` | Local-date ISO strings (`YYYY-MM-DD`), month keys, money and number formatting, `uid()`. |
| `lib/io.ts` | `validate()` for imports and stored data, JSON download, CSV export. |
| `lib/defaults.ts` | Default categories, accounts, monthly plan, `emptyData()`. |
| `lib/ui-context.tsx` | `UICtx`: `openEditor`, `go(tab)`, `focusMonth`. |
| `components/ui.tsx` | Shared UI: `Tile`, `Press`, `Segmented`, `Sheet` (pop-up), `Ring`, `Bar`, `Background`, scroll lock and guard. |
| `components/*` | `TxEditor`, `TxRow`, `DaySheet`, `CalendarViews`, `MonthSwitch`, `SyncTile`, `charts`. |
| `views/*` | One file per tab. |
| `index.css` | Tailwind import limited to `src/` with `source("../src")`, so markdown elsewhere is never scanned for class names, theme tokens, glass styles, keyframes such as `.sheet-in` and `.page-in`. |

## Data model

`AppData` (version 1) holds `accounts`, `categories` (with optional `parentId`), `transactions`, `recurring`, `periodBudgets`, `plan` (monthly A/B plan) and `currency`.

- Transaction types: `expense`, `income`, `transfer` (between own accounts, never counted as spending) and `adjustment` (matches an account to its real balance, kept out of stats; may be negative).
- Dates are local `YYYY-MM-DD` strings and are compared as strings.

## State and persistence

- The whole `AppData` is one JSON blob in `localStorage` under `spendwise:v1`. It is loaded through `validate()`; corrupt storage falls back to `emptyData()`.
- Every change to `data` saves the blob again (one `useEffect` in `store.tsx`).
- Other keys: `spendwise:sync` (sync code, stamps, deletion marks) and `spendwise.activityView` (the Activity tab's view choice).
- Personal data never belongs in this repository. Backups are JSON files on the device, and `.gitignore` blocks `spendwise-data*.json` and `*backup*.json`.

## Repeating entries

`postRecurring()` in `store.tsx` runs on open and whenever the tab becomes visible. Posted entries get the id `r-<recurringId>-<date>`, so two synced devices never post the same bill twice.

## Sync

- A 16-character Crockford base32 code is the only secret. PBKDF2-SHA256 derives both the storage id and an AES-GCM key from it.
- Data is gzipped (when the browser supports `CompressionStream`) and encrypted in the browser, then stored at textdb.dev. The service only sees ciphertext.
- `stampChanges()` records a last-edit time per item (`collection:id`) and deletion marks. `merge()` keeps the newer edit of each item; a deletion wins when it is newer. Deletion marks older than 90 days are dropped.
- `runSync()` pulls, merges, pushes when the remote copy differs, and retries up to three rounds if you edited during a fetch. It runs on open, on becoming visible or online, every 45 s while visible, and 1.2 s after a local edit.

## Budgets

- `activePeriod()` picks the period covering today, else the next upcoming one, else the last one.
- A period follows the live balance unless `fixedTotal` is set: total = everything owned now + already spent in the period - buffer (default 500). Fixed bills and lines marked `keep` stay as set; the other lines share the rest in proportion to their set amounts.
- Today's allowance is fixed at the start of the day, so spending today doesn't change it.

## Pop-ups and scrolling

- `Sheet` renders through a portal on `document.body`. The slide-in is the CSS keyframe `.sheet-in`; Framer Motion only handles drag and the fade-out.
- Sheets can stack. A module-level `sheetStack` lets Escape close only the top one and counts open sheets for the page scroll lock.
- `installScrollGuard()` frees page scrolling on touch, wheel, focus or a 1.5 s tick if no sheet is open.

## Things to keep in mind when changing code

- Change the stored shape only together with `validate()` in `io.ts`, because it is also the migration path for old data and imports.
- Any new id-bearing collection has to be added to `COLLECTIONS` in `sync.ts` (today: accounts, categories, transactions, recurring, periodBudgets), or it won't sync.
- Keep repeating-entry ids deterministic, or synced devices will post duplicates.
- Don't move the sheet slide-in back to Framer Motion springs, and don't restore body `overflow` per sheet: the comments in `ui.tsx` explain both choices.
- Touch screens get lighter effects (no backdrop blur or 3D tilt under `pointer: coarse`) for performance.
