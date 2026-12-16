---
description: Health-check wiki/pages/ against the real codebase for stale claims, contradictions, broken links and orphan pages
argument-hint: "[optional: one page to check]"
---

# Lint the wiki

Scope: $ARGUMENTS (all pages when empty)

Audit the wiki against the current code. This is read-only for application code: only `wiki/` files may change, and only after the user agrees.

## Checks

1. **Stale claims:** for every file path, function, type, constant, command or behavior a page names, check that it still exists and still works as described (`rg`, read the file). Note the page, the claim and what the code says now.
2. **Contradictions:** claims that disagree between two pages, or between a page and `CLAUDE.md`.
3. **Broken links:** relative links in `wiki/index.md` and `wiki/pages/` that point to a missing file, and `related:` entries that don't exist.
4. **Orphans:** pages not listed in `wiki/index.md`, and index lines whose page is missing. Pages that no other page links to.
5. **Gaps:** important modules or recurring bugs (from `wiki/log.md` and recent `git log`) with no page; a concept mentioned on several pages with no page of its own.
6. **Format:** missing frontmatter fields, an `updated:` date older than the last commit touching the files the page describes (`git log -1 --format=%cs -- <path>`).
7. **Privacy:** anything that looks like personal finance data, balances, sync codes or secrets. The repository is public.

## Report

Give a table: check, page, problem, suggested fix. Put stale claims and privacy findings first.

Then ask whether to apply the fixes. On a yes: fix the pages, update `wiki/index.md`, and append to `wiki/log.md`:

```
## [YYYY-MM-DD] lint | <n> issues found, <m> fixed
- <one line per fix>
```

If everything passes, still append a `lint` entry saying so.
