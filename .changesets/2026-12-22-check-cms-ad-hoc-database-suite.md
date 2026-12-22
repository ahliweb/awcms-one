---
bump: patch
type: fix
impact: internal
---

# local-ci/check-cms runs upstream's second database suite

`apps/cms` has database-gated test files outside `tests/integration/`, directly under `apps/cms/tests/`. Upstream's CI runs them in a step of their own; `local-ci/check-cms` never did, so every one of them skipped there (issue #682). Two failed as soon as they got a database (issue #681).

- The leg runs them after `tests/integration/`, in a process of their own. The file names come from upstream's own list, which a test already holds to the files on disk.
- The leg fails when that list is empty, or when one of these tests skips although a database is there.
