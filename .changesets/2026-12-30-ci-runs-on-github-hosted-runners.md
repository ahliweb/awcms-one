---
bump: minor
type: structure
impact: internal
---

# CI runs on standard GitHub-hosted runners (ADR-0063)

This repository is public, and the internal cross-portfolio standard DL-170 requires every public repository to run its CI, required checks included, on standard GitHub-hosted runners. ADR-0063 (proposed) amends ADR-0021 accordingly. The local gate is not removed.

- `.github/workflows/ci.yml` runs the twelve legs of `tools/ci/legs.ts` as twelve parallel jobs on `ubuntu-24.04`, on every pull request, on every push to `main`, and on demand. The job name is the leg name without the `local-ci/` prefix, and each job calls the existing leg runner, so there is no second implementation and no commit status is posted.
- Every action is pinned to a full commit SHA, the token is `contents: read`, no job uses a secret or a cache, and no larger or self-hosted runner is allowed. `tests/github-actions-policy.test.mjs` replaces the zero-Actions gate test.
- The nine `yaml/github-actions/` SAST rules of the pinned `opengrep-rules` commit are vendored and locked in `tools/ci/sast/rules.lock`, because the security leg requires them when the tree has a workflow. No baseline entry and no scan exception was added.
- The `local-ci/*` statuses stay required until the owner changes branch protection to the job names.
- Derived repositories inherit `ci.yml`; `docs/template.md` says what a private one decides.
