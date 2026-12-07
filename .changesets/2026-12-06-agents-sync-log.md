---
bump: patch
type: docs
impact: internal
---

# The per-sync history moves out of AGENTS.md (issue #627)

`AGENTS.md` and its Indonesian mirror are loaded into every agent request, and most of their size (about 168 KB and 178 KB) was one paragraph per `git subtree pull` sync. That history now lives in `docs/subtree-sync-log.md` (with its mirror), moved verbatim and newest first, so the working contract carries rules and not history.

- `AGENTS.md` keeps every rule and divergence entry, the current sync as one line, a short rule for `client-asset-budget.ts` and a new "Lessons every sync applies" list that points into the log.
- `docs/README.md` and its mirror index the new document; mirrors re-stamped with `bun run docs:i18n:stamp`.
- No rule's meaning changes; no code, lockfile or `apps/cms` change.
