# SpendWise

Client-only expense tracker: Vite, React 19, TypeScript, Tailwind CSS 4, Framer Motion. Data lives in the browser's localStorage, with optional encrypted sync. Deployed to GitHub Pages by `.github/workflows/deploy.yml` on every push to `main`. Start with `wiki/index.md` for how it fits together.

## Commands

- `npm ci` then `npm run dev` for the dev server.
- `npm test` runs the Vitest tests once (`npm run test:watch` keeps them running). Tests live next to the code as `*.test.ts`; shared made-up fixtures are in `src/test/`.
- `npm run build` runs the type check (`tsc -b`) and the production build.
- `npm run check:wiki` checks the wiki: every page in the index, frontmatter complete, links and named files exist.
- `.github/workflows/check.yml` runs the tests and the build on every pull request; the deploy workflow runs the tests too before it publishes. `.github/workflows/wiki.yml` runs the wiki check on pull requests and after every push to `main`.

## Rules

- This repository is public. Never commit personal finance data, backups, balances or sync codes, in code, tests, fixtures or the wiki.
- Do not add "Co-Authored-By: Claude" or any other Claude attribution to commits, pushes or pull requests.
- A push to `main` deploys the live site, so work on a branch and open a pull request.

## Workflow Routing

- **Context & Memory (`wiki/`):** Read `wiki/index.md` before major refactors, new features, or recurring bug fixes. After fixing a non-trivial bug or changing architecture, update the relevant page in `wiki/pages/` and append to `wiki/log.md`.
- **Deep Engineering & Hard Bugs (`pstack`):** Use `pstack` playbooks and verification loops for complex debugging, performance work, and multi-file features.
- **Focused Coding Workflows (`mattpocock-skills`):** Use for TDD, specs, planning, and structured refactoring.
- **Review, QA & Shipping (`gstack`):** Use for pre-merge code review, QA checks, and shipping branches.
- **Guardrail:** Never alter application logic without stating the plan first when a change touches core systems.

Core systems here: `src/lib/store.tsx`, `src/lib/sync-engine.ts`, `src/lib/sync.ts`, `src/lib/period.ts`, `src/lib/types.ts` and `src/lib/io.ts`.

Entry points, so each job has one owner:

| Job | Use |
|---|---|
| Hard bug, perf, multi-file feature | `/pstack:poteto-mode` |
| TDD | `/mattpocock-skills:tdd` (not `/pstack:tdd`) |
| Spec, tickets, planning | `/mattpocock-skills:to-spec`, `/mattpocock-skills:to-tickets`, `/mattpocock-skills:grill-with-docs` |
| Structured refactor | `/mattpocock-skills:improve-codebase-architecture` |
| Code review before merge | gstack `/review` (not `/mattpocock-skills:code-review`) |
| QA and shipping a branch | gstack `/qa`, then `/gstack-ship` |
| Wiki | `/wiki-ingest`, `/wiki-query`, `/wiki-lint` |

pstack and mattpocock-skills both ship `tdd` and `teach`. Claude Code keeps them apart by plugin prefix, so nothing is installed twice; use the mattpocock version for TDD as above.

gstack's slash commands are compiled per computer into `~/.claude/skills/gstack`. `.claude/hooks/install-gstack.sh` runs when a Claude Code session starts: if gstack isn't installed, it clones and builds it in the background (log in `~/.claude/skills/.gstack-install.log`), and otherwise does nothing. Restart Claude Code once it finishes. If it fails, run `/gstack:gstack-setup`.

## Wiki

Follows Karpathy's LLM wiki pattern. This section is its schema.

- `wiki/raw/`: immutable source docs (specs, external docs, bug reports, notes). Add files, never edit them.
- `wiki/pages/`: LLM-maintained, cross-linked pages with frontmatter (`title`, `category`, `summary`, `sources`, `related`, `updated`). Categories: architecture, systems, key-files, known-bugs, decisions.
- `wiki/index.md`: catalog of every page by category, one line each. Read it first.
- `wiki/log.md`: append-only, `## [YYYY-MM-DD] action | title`, newest at the bottom.
- Run `npm run check:wiki` after editing the wiki; it fails on a page missing from the index, a missing frontmatter field, a broken link or a file path that no longer exists.
- The code is the source of truth. When a page and the code disagree, trust the code and fix the page.
- `wiki/`, `docs/` and `.claude/` are outside `src/`, so TypeScript and the deploy workflow never read them. `src/index.css` limits Tailwind to `src/` (`source("../src")`), so markdown elsewhere never adds CSS to the site. Keep that when editing the file.
- Decisions: `docs/adr/` holds the decision records (`NNNN-title.md`). `wiki/pages/decisions.md` lists each with one line and links it instead of repeating it.

## Agent skills

### Issue tracker

Issues live in GitHub Issues on Faizan-Ali22/SpendWise, used through the `gh` CLI. See `docs/agents/issue-tracker.md`.

### Triage labels

The five default labels: `needs-triage`, `needs-info`, `ready-for-agent`, `ready-for-human`, `wontfix`. See `docs/agents/triage-labels.md`.

### Domain docs

Single-context: `GLOSSARY.md` at the repo root and decision records in `docs/adr/`. Use the glossary's words in issues, tests and pull requests. See `docs/agents/domain.md`.
