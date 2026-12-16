# SpendWise wiki log

Append-only record of wiki work, newest at the bottom. Never edit or delete earlier entries.
Each entry starts with `## [YYYY-MM-DD] action | title`, where action is `setup`, `ingest`, `query`, `lint` or `update`.
List of entries: `grep "^## \[" wiki/log.md`

## [2026-12-16] setup | Wiki created
- Added `raw/`, `pages/`, `index.md`, `log.md` and the `/wiki-ingest`, `/wiki-query`, `/wiki-lint` commands.

## [2026-12-16] ingest | Architecture overview
- Source: read-only scan of `src/` at commit 76cf862.
- Created [architecture-overview](pages/architecture-overview.md) and listed it under Architecture in `index.md`.
