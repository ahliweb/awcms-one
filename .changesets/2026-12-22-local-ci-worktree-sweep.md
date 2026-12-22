---
bump: patch
type: fix
impact: internal
---

# Local CI sweeps leftover disposable worktrees at startup

Closes issue #667. A killed run left its worktrees (about 520 MB each) in the temp directory, which is a RAM-backed tmpfs on the work machine. `ci:pr` and `ci:watch` now remove old, unused worktrees of this clone first and run `git worktree prune`; anything that cannot be verified is kept and logged.

- A worktree kept with `--keep` is removed by a later run once it is older than 6 hours.
