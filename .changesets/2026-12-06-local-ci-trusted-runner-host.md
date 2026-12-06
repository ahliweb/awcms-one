---
bump: patch
type: docs
impact: internal
---

# The twelve local-ci legs run on the trusted CI server

`AGENTS.md` and `docs/alur-kerja-pengembangan.md` (with their Indonesian mirrors) used to say the `local-ci/*` legs run "on a contributor's own machine, or on AhliWeb's own trusted CI server", as if either host were equally fine. They now name the trusted CI server's runner as the expected host (issue #613), and state three consequences:

- a work machine runs only the cheap gates (typecheck, the contract gates, the root audits, prettier, single unit-test files), and a full `ci:pr` there is a maintainer-recorded exception;
- the runner takes `tools/ci/**` from the default branch, so a PR that changes a leg's runner does not exercise that change in its own run;
- runs are serialised and the runner is shared, so PRs that are ready together go through one integration branch.

No code, gate or branch-protection change.
