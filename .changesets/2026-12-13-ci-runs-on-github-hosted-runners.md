---
bump: minor
type: structure
impact: internal
---

# CI runs on standard GitHub-hosted runners (ADR-0063)

This repository is public, and the internal cross-portfolio standard DL-170 requires every public repository to run its CI, required checks included, on standard GitHub-hosted runners. ADR-0063 amends ADR-0021 accordingly. The local gate is not removed; it stops being the only merge gate.

- `.github/workflows/ci.yml` runs the twelve legs of `tools/ci/legs.ts` as twelve parallel jobs on `ubuntu-24.04`, on every pull request, on every push to `main`, and on demand. The job name is the leg name without the `local-ci/` prefix (`check-toko`, `security`, and so on), and each job calls `bun tools/ci/cli/ci.ts --leg local-ci/<leg>`, the existing leg runner, so there is no second implementation and no commit status is posted.
- Every action is pinned to a full commit SHA, the token is `contents: read`, no job uses a secret, and no larger or self-hosted runner is allowed. `tests/github-actions-policy.test.mjs` replaces the zero-Actions gate test and pins all of it, the Bun version and the leg table included.
- The nine `yaml/github-actions/` SAST rules of the pinned `opengrep-rules` commit are now vendored and locked in `tools/ci/sast/rules.lock`, because the security leg requires them whenever the tree has a workflow. No baseline entry and no exception was added.
- `bun run ci`, `bun run ci:pr` and the `local-ci/*` statuses are unchanged and stay required until the owner changes branch protection to the Actions job names; that change is the owner's and is not part of this one.
- Derived repositories inherit `ci.yml`; `docs/template.md` says what a private one decides.
