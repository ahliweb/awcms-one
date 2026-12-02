---
bump: minor
type: structure
impact: internal
---

# New gate `audit:instruksi-agen` stops formatter padding from reaching agent instruction files

Closes the gate half of issue #626. From 2026-11-30 every Opus 5.5 and Sonnet 5.5 request in this repository was refused before the model answered ("safeguards flagged this message", `[reasoning_extraction]`). The cause was formatter padding: one cell of a two-column table in `AGENTS.md` grew to about 10,600 characters, the Markdown formatter padded every row of that table to the same width, and the file that every request carries held runs of about 12,100 spaces and hyphens. The tables were turned into lists in the preceding commit; this change keeps the pattern from coming back.

- **`bun run audit:instruksi-agen`** (`packages/gerbang/check-agent-instructions.mjs`, checks in `packages/gerbang/lib/instruksi-agen.mjs`) fails when a git-tracked agent-instruction file — `AGENTS*.md` and `CLAUDE*.md` outside `apps/cms/`, and root `.claude/**` markdown — holds a run of 500 or more identical filler characters (space, `-`, `=`, `_`, `.`) or a Markdown table cell longer than 300 characters (split on pipes that are not escaped). It reports `path:line`, the kind and the length, and never prints the run or the cell. `apps/cms/**` is skipped on purpose: it is the upstream subtree and is tracked there.
- **Wiring:** a step of the `local-ci/check-toko` leg beside the other `audit:*` scripts (`tools/ci/runners/check.ts`). The trusted CI server runs `tools/ci` from `main`, so the step applies to PRs after this change is merged.
- **Rule:** `AGENTS.md` (and its mirror) now states that long text does not go in a table cell, and lists the gate under "The gates" and in the Definition of Done. The prose that counted the root `audit:*` scripts is corrected to six.
- `tests/check-agent-instructions.test.mjs` builds its padded and oversized inputs at run time in temporary git trees it removes afterwards, so no padded fixture is committed: a padded table fails, an over-long cell fails, an escaped pipe does not split a cell, a long list passes, the scope is pinned in both directions, and the current tree passes. `tests/standar-skrip.test.mjs` now covers the new gate's use of the shared reporter.
