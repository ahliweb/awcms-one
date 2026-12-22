---
bump: patch
type: fix
impact: internal
---

# Job-routing loop tests get a 30 s budget

Part of issue #663. The two `tests/compose-produksi.test.mjs` tests that spawn `ops/run-job-compose.sh` once per crontab target (40+) took longer than bun's 5 s default on a loaded CI host; they now get 30 s. The `apps/cms` subtree also gains upstream awcms #2087 (push half-open probe waits for arrival; consumer-contract and transaction-swallow scans get 30 s). Test-only.
