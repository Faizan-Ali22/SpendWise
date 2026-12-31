# SpendWise wiki index

Catalog of every page in `wiki/pages/`, grouped by category, one line each. Read this first, then open only the pages you need. `/wiki-ingest` and `/wiki-query` keep it current, and `npm run check:wiki` checks it. Terms are defined in [GLOSSARY.md](../GLOSSARY.md).

Categories: Architecture, Systems, Key files, Known bugs, Decisions.

## Architecture

- [Architecture overview](pages/architecture-overview.md): stack, `src/` layout, data model, storage, sync, budgets, pop-ups, and rules to keep when changing code.
- [UI rules](pages/ui-rules.md): one daily amount, 44 px taps, 12 px text, errors beside the button, one alert at a time, glass depths and ambient light, keyboard support.

## Systems

- [Sync](pages/sync.md): sync code, encryption, stamps and deletion marks, merge rules, where the code is.
- [Budgets](pages/budgets.md): period budgets, lines, balance-following totals, daily allowance, monthly A/B plan.
- [Invest](pages/invest.md): the Invest tab's guide content, the calculator that reads entries on the device, and how to refresh the dated figures.
- [Repeating entries](pages/repeating-entries.md): weekly and monthly schedules, month-end days, how each device adds them safely.

## Key files

_None yet._

## Known bugs

- [Known bugs and limits](pages/known-bugs.md): open problems and limits by design, with their issues.

## Decisions

- [Decisions](pages/decisions.md): one line per decision record in `docs/adr/` (no server, code-based sync, textdb.dev, dark theme, repeating entries, UI rules, Invest tab and Settings gear).
