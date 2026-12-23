---
bump: patch
type: fix
impact: internal
---

# A browser leg tests its own site, not the one of another run

The three `local-ci/e2e-*` legs used two fixed ports. When a second run started on the same host, its servers could not start, but the harness only asked whether anything answered at the address. The other run's servers did, so the leg tested a site it had not built, and failed when that run ended.

- The runner gives each leg two free ports.
- The harness waits until its own stub and its own preview server say that they are listening. When one of them exits first, the leg stops before the tests and shows the reason, for example `EADDRINUSE`.
- `bun run test:e2e` outside the runner still uses ports 4310 and 4321, or `E2E_STUB_PORT` and `E2E_PREVIEW_PORT`.

The runner's part takes effect after the merge, because the CI host reads `tools/ci/` from the default branch.
