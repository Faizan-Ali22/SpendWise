# SpendWise wiki log

Append-only record of wiki work, newest at the bottom. Never edit or delete earlier entries.
Each entry starts with `## [YYYY-MM-DD] action | title`, where action is `setup`, `ingest`, `query`, `lint` or `update`.
List of entries: `grep "^## \[" wiki/log.md`

## [2026-12-16] setup | Wiki created
- Added `raw/`, `pages/`, `index.md`, `log.md` and the `/wiki-ingest`, `/wiki-query`, `/wiki-lint` commands.

## [2026-12-16] ingest | Architecture overview
- Source: read-only scan of `src/` at commit 76cf862.
- Created [architecture-overview](pages/architecture-overview.md) and listed it under Architecture in `index.md`.

## [2026-12-16] update | Tailwind skips the wiki
- `src/index.css` now has `@source not` lines for `wiki/`, `.claude/` and `CLAUDE.md`; built CSS is byte-identical to before the wiki.
- Updated [architecture-overview](pages/architecture-overview.md).

## [2026-12-16] update | Matt Pocock skills setup
- Added `docs/agents/` (GitHub issue tracker, default triage labels, single-context domain docs) and the Agent skills section in `CLAUDE.md`.
- Tailwind now scans only `src/` (`source("../src")` in `src/index.css`) instead of excluding folders one by one; built CSS still byte-identical.
- Updated [architecture-overview](pages/architecture-overview.md).

## [2026-12-16] update | gstack auto-install
- Added `.claude/hooks/install-gstack.sh` as a SessionStart hook: installs gstack in the background on any computer that doesn't have it yet.

## [2026-12-16] update | Tests, repeating entries after sync, safe import
- Vitest tests and a pull-request check (`check.yml`) added.
- Repeating entries post after the first pull and get low sync stamps; `lastPosted` no longer counts as an edit; equal stamps merge the same way on every device.
- Import offers "Add missing entries" instead of always replacing.
- Updated [architecture-overview](pages/architecture-overview.md).

## [2026-12-16] update | Offline mode and storage protection
- Service worker built from `sw/sw.js` by a Vite plugin; PNG icons in `public/icons/`.
- Persistent storage request and backup reminder (`lib/device.ts`).
- Updated [architecture-overview](pages/architecture-overview.md).

## [2026-12-16] update | Sync storage interface and long-offline deletions
- `lib/sync-store.ts`: `SyncStore` interface, `textdb` in use, `memoryStore` for tests.
- `merge()` takes `lastSync` and drops items deleted elsewhere while a device was away for 90+ days.
- Updated [architecture-overview](pages/architecture-overview.md).

## [2026-12-16] update | Smaller view files, month-end bills, safer category delete
- Budget and Settings sheets moved to `views/budget/` and `views/settings/`.
- Monthly repeating entries can fall on the 29th-31st or "the last day"; never added twice in a month.
- Deleting a used category moves its entries, repeating entries and budget lines first (`lib/categories.ts`).
- Updated [architecture-overview](pages/architecture-overview.md).

## [2026-12-16] update | Smaller first download and fewer redraws
- Framer Motion features load separately via `LazyMotion` (main bundle about 510 kB to 413 kB).
- `store.tsx` split into `storage.ts`, `toasts.tsx`, `sync-engine.ts`; data, actions and sync status are separate contexts (`useData`, `useActions`, `useSync`).
- Updated [architecture-overview](pages/architecture-overview.md).

## [2026-12-16] ingest | Glossary, decision records, system pages and a wiki check
- Added `GLOSSARY.md` and decision records 0001 to 0005 in `docs/adr/`.
- New pages: [Sync](pages/sync.md), [Budgets](pages/budgets.md), [Repeating entries](pages/repeating-entries.md), [Known bugs and limits](pages/known-bugs.md), [Decisions](pages/decisions.md); the overview now links to them.
- `scripts/check-wiki.mjs` (`npm run check:wiki`) runs on pull requests and after every push to `main` (`.github/workflows/wiki.yml`).

## [2026-12-16] update | One daily amount on every screen
- Budget tab and budget editor now show `todayAllowance`, the same daily amount as Home. They showed `perDay`, which counts today's spending and gave a different number.
- Updated [Budgets](pages/budgets.md).

## [2026-12-16] ingest | UI rules from the December review
- New page [UI rules](pages/ui-rules.md) and decision record 0006 (`docs/adr/0006-ui-rules-for-small-screens.md`), from PRs #26 to #35.
- Updated [Decisions](pages/decisions.md) and the index.

## [2026-12-16] update | Home shows balance after emergency
- [ui-rules](pages/ui-rules.md): Home's big number is now everything owned minus the minimum emergency, with the total including it underneath; the account list is always open. The daily amount now lives on the Budget tab only.

## [2026-12-16] ingest | Invest tab
- New page [Invest](pages/invest.md) and decision record 0007 (`docs/adr/0007-invest-tab-and-settings-gear.md`): Invest takes a dock tab, Settings moves to a gear at the top right.
- Updated [Architecture overview](pages/architecture-overview.md), [UI rules](pages/ui-rules.md), [Decisions](pages/decisions.md) and the index.
- Added the tip of the day, past fund results and the SBP outlook section, on Faizan's ask.

## [2026-12-17] update | Entry sheet fits the screen
- [ui-rules](pages/ui-rules.md): the New entry keypad moved into the sheet footer with Add, spacing tightened so the whole sheet fits an 800px phone, keypad hidden while the note is typed.

## [2026-12-17] update | New category from the entry sheet
- [ui-rules](pages/ui-rules.md): New entry's category grid gets a "+ New" tile after the last category that makes and selects a new category.
- Same day: emoji suggestions from the category name added (`src/lib/emoji.ts`, about 490 words in 56 groups).

## [2026-12-20] update | Entries behind each category in Stats
- [ui-rules](pages/ui-rules.md): tapping a sub category, or a category with none, in Stats opens its entries by day with a running-total chart, on Faizan's ask.

## [2026-12-24] update | Android app and Update banner
- [architecture-overview](pages/architecture-overview.md): `.github/workflows/apk.yml` builds an Android app that opens the live site. A new version now shows an Update banner, in the app and in the browser.
- Backups and CSVs go through `src/lib/save-file.ts`, which opens the share sheet in the Android app. A closed share sheet no longer counts as a backup.

## [2026-12-27] update | Left in hand on the Budget tab
- [budgets](pages/budgets.md): new set-aside list and the sum money now - set aside = left in hand - emergency = free to spend, on Faizan's ask. The daily allowance now leaves out set-aside money and repeating expenses due before the budget ends.
- [ui-rules](pages/ui-rules.md): one visible sum on Budget. The budget tile shows days left, the daily amount and what was spent.
- `setAside` added to sync, backups and import; older data opens with an empty list.

## [2026-12-28] update | Left in hand moved into the monthly plan
- [budgets](pages/budgets.md), [ui-rules](pages/ui-rules.md): the monthly plan is now a sum ending in what's left in hand, with a tick on each expense. The card added at the top of the tab the day before is gone, on Faizan's correction; items already on its list still show until paid or removed.

## [2026-12-31] update | Layered glass and ambient light
- [ui-rules](pages/ui-rules.md): new "Glass and light" section, on Faizan's ask. Cards got a lit edge and a second pane under them, boxes inside cards use `.pane`, and each tab has its own light behind the glass. No blur was added on phones.
