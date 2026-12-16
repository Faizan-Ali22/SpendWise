---
description: Answer a question from the wiki (index.md first, then pages), with citations, and offer to save the answer as a page
argument-hint: "<question>"
---

# Ask the wiki

Question: $ARGUMENTS

## 1. Find the pages

- Read `wiki/index.md` first and pick the pages that bear on the question. Open only those in `wiki/pages/`.
- Follow links between pages when the first pages point elsewhere.
- If the wiki doesn't cover it, say so, then look in the code itself (read-only) and answer from that.

## 2. Answer

- Lead with the answer, then the supporting detail.
- Cite each claim with the page it came from, for example `(wiki: architecture-overview)`, or the file path when it came from the code.
- When a page disagrees with the code you read, trust the code, say the page looks stale, and suggest running `/wiki-lint`.

## 3. Offer to file it back

- If the answer is reusable (an explanation of a system, a comparison, a decision, a bug analysis), ask the user whether to save it as a page.
- On a yes: create or update the page in `wiki/pages/` with the frontmatter described in `.claude/commands/wiki-ingest.md`, link it to related pages, add its line to `wiki/index.md`, and append to `wiki/log.md`:

  ```
  ## [YYYY-MM-DD] query | <question in a few words>
  - Saved as: pages/<file>.md
  ```

- On a no, change nothing. Never edit application code from this command.
