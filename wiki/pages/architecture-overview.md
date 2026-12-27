---
title: Architecture overview
category: architecture
summary: How SpendWise is built: one client-only React app, a single data blob in localStorage, optional encrypted sync, deployed to GitHub Pages.
sources:
  - code scan of src/ at commit 76cf862 (2026-12-16)
  - pull requests 20 to 25 (2026-12-16)
related:
  - sync
  - budgets
  - repeating-entries
  - known-bugs
  - decisions
  - invest
updated: 2026-12-24
---

# Architecture overview

SpendWise is a static, client-only expense tracker. There is no backend of its own: all data lives in the browser, and an optional sync step stores an encrypted copy on a third-party text store.

## Stack and build

- Vite 8, React 19, TypeScript (strict, `noUnusedLocals`), Tailwind CSS 4 through `@tailwindcss/vite`, Framer Motion, lucide-react icons.
- `npm run build` runs `tsc -b && vite build`. `tsconfig.json` only includes `src/`.
- `vite.config.ts` sets `base` from `BASE_PATH`, defaulting to `/SpendWise/`. Its `serviceWorker` plugin builds `dist/sw.js` from `sw/sw.js`, filling in the list of built and `public/` files so the app opens offline. Pages are network first, hashed files cache first, other sites (the sync server) are left alone, and a new version waits until every tab is closed or you tap Update. `lib/update.ts` registers it in production only, looks for a new version whenever the app comes back to the front, and shows the Update banner in `App.tsx`.
- `public/icons/` holds the PNG app icons (192, 512, maskable 512, Apple touch 180), made from `favicon.svg`.
- `.github/workflows/deploy.yml` builds on every push to `main` and deploys `dist/` to GitHub Pages.
- **Android app**: `.github/workflows/apk.yml`, run by hand from the Actions tab, builds a Capacitor app for personal use (a debug APK, not for the Play Store) that opens the live site. A push to `main` reaches it through the same Update banner, and it works offline through the same service worker after the first start with internet. A new APK is only needed when that file or the icon changes. Its data is separate from the browser's; sync or a backup file moves it. The `APK_KEY` secret (a base64 keystore) keeps the signature the same, so a new APK installs over the old one. The Capacitor config must stay JSON: its CLI can't read a `.ts` config with TypeScript 7.
- `lib/save-file.ts` hands over backups and CSVs: a download in the browser, the share sheet in the Android app, where downloads don't work.
- Vitest tests (`npm test`) sit next to the code as `*.test.ts`, with made-up fixtures in `src/test/`. `.github/workflows/check.yml` runs the tests and the build on every pull request, and the deploy workflow runs the tests before publishing. There is no linter.

## Layout of `src/`

| Path | Role |
|---|---|
| `main.tsx` | Entry. Installs the scroll guard, registers the service worker through `lib/update.ts`, wraps `App` in `LazyMotion` and `MotionConfig reducedMotion="user"`. |
| `App.tsx` | Shell: five dock tabs (Home, Activity, Stats, Budget, Invest), the Settings gear at the top right, toasts, the shared transaction editor, bottom tab bar. Invest loads on demand with `React.lazy`. Provides `UICtx`. |
| `lib/types.ts` | The data model. `AppData` is the whole saved state. |
| `lib/store.tsx` | `StoreProvider` and the hooks components use: `useData()` (the data), `useActions()` (every change, plus `toast`; stable), `useSync()` (sync status and controls). Each is its own context, so a sync check or a toast doesn't redraw every tab. |
| `lib/sync-engine.ts` | `useSyncedData()`: owns `AppData` in React state, saves it, stamps edits, runs sync, posts repeating entries. |
| `lib/storage.ts` | Loads and saves the `spendwise:v1` blob. |
| `lib/toasts.tsx` | Toast messages: `useToast()` to show one, `useToastList()` for the toast bar. |
| `lib/motion-features.ts` | Framer Motion features, loaded after the first paint through `LazyMotion` in `main.tsx`. Components import `m as motion`; plain `motion` throws (strict mode) because it would pull the whole library into the main bundle. |
| `lib/sync.ts` | Sync code, key derivation, encrypt/compress, pull/push, per-item stamps and merge. |
| `lib/calc.ts` | Pure helpers: balances, totals, per-category slices, budget line spending, daily spend. |
| `lib/period.ts` | "Budget until payday" math: active period, balance-following budgets, per-day allowance. |
| `lib/recurring.ts` | Weekly/monthly schedule math for repeating entries. Monthly days run 1-31; a month without that day uses its last day, so 31 means "last day of the month". A monthly entry is never added twice in one month (older rules for the 29th-31st were added on the 28th). |
| `lib/categories.ts` | Deleting a category: counts what uses it and moves entries, repeating entries, budget lines and subcategories to another category first. |
| `lib/dates.ts`, `lib/format.ts` | Local-date ISO strings (`YYYY-MM-DD`), month keys, money and number formatting, `uid()`. |
| `lib/invest.ts`, `lib/invest-guide.ts`, `lib/invest-tips.ts` | Invest tab: monthly pace from entries, growth and emergency-money math, and the dated guide content with sources. See [Invest](invest.md). |
| `lib/io.ts` | `validate()` for imports and stored data, JSON download, CSV export. |
| `lib/defaults.ts` | Default categories, accounts, monthly plan, `emptyData()`. |
| `lib/ui-context.tsx` | `UICtx`: `openEditor`, `go(tab)`, `focusMonth`. |
| `components/ui.tsx` | Shared UI: `Tile`, `Press`, `Segmented`, `Sheet` (pop-up), `Ring`, `Bar`, `Background`, scroll lock and guard. |
| `components/*` | `TxEditor`, `TxRow`, `DaySheet`, `CalendarViews`, `MonthSwitch`, `SyncTile`, `charts`. |
| `views/*` | One file per tab. Editing sheets live beside them: `views/budget/` (period budget and monthly plan editors, category picker), `views/settings/` (account, repeating entry and category sheets) and `views/invest/` (option sheet and badges). |
| `index.css` | Tailwind import limited to `src/` with `source("../src")`, so markdown elsewhere is never scanned for class names, theme tokens, glass styles, keyframes such as `.sheet-in` and `.page-in`. |

## Data model

`AppData` (version 1) holds `accounts`, `categories` (with optional `parentId`), `transactions`, `recurring`, `periodBudgets`, `setAside` (expenses put aside but not paid), `plan` (monthly A/B plan) and `currency`.

- Transaction types: `expense`, `income`, `transfer` (between own accounts, never counted as spending) and `adjustment` (matches an account to its real balance, kept out of stats; may be negative).
- Dates are local `YYYY-MM-DD` strings and are compared as strings.

## State and persistence

- The whole `AppData` is one JSON blob in `localStorage` under `spendwise:v1`. It is loaded through `validate()`; corrupt storage falls back to `emptyData()`.
- Every change to `data` saves the blob again (one `useEffect` in `sync-engine.ts`).
- Other keys: `spendwise:sync` (sync code, stamps, deletion marks), `spendwise.activityView` (the Activity tab's view choice), `spendwise:backup` (time of the last backup download) and `spendwise:persist-asked`.
- `lib/device.ts` asks the browser for persistent storage once there are entries (Safari otherwise may clear site data after 7 days without a visit), and Settings shows whether it was granted. Home shows a backup reminder when sync is off and the last backup is over 14 days old.
- Personal data never belongs in this repository. Backups are JSON files on the device, and `.gitignore` blocks `spendwise-data*.json` and `*backup*.json`.

## Repeating entries

Added by each device when the app opens, with deterministic ids so synced devices add the same entry. Details: [Repeating entries](repeating-entries.md).

## Sync

Optional, by a shared code, encrypted in the browser, merged per item by last edit. Details: [Sync](sync.md).

## Budgets

Period budgets (a date range with lines, usually following the live balance) and a monthly A/B plan. Details: [Budgets](budgets.md).

## Pop-ups and scrolling

- `Sheet` renders through a portal on `document.body`. The slide-in is the CSS keyframe `.sheet-in`; Framer Motion only handles drag and the fade-out.
- Sheets can stack. A module-level `sheetStack` lets Escape close only the top one and counts open sheets for the page scroll lock.
- `installScrollGuard()` frees page scrolling on touch, wheel, focus or a 1.5 s tick if no sheet is open.

## Things to keep in mind when changing code

- Change the stored shape only together with `validate()` in `io.ts`, because it is also the migration path for old data and imports.
- Any new id-bearing collection has to be added to `COLLECTIONS` in `sync.ts` (today: accounts, categories, transactions, recurring, periodBudgets, setAside), or it won't sync, and to `MERGED` and `validate()` in `io.ts`, or backups lose it.
- Keep repeating-entry ids deterministic, or synced devices will post duplicates.
- Don't move the sheet slide-in back to Framer Motion springs, and don't restore body `overflow` per sheet: the comments in `ui.tsx` explain both choices.
- Touch screens get lighter effects (no backdrop blur or 3D tilt under `pointer: coarse`) for performance.
