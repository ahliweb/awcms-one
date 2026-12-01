---
bump: minor
type: fix
impact: public
---

# `compose.production.yaml` routes dedicated-role jobs to a role of their own

Closes issue #609. Upstream's `apps/cms/ops/run-job.sh` classifies some scheduled targets as **dedicated-role jobs**: they connect as a database role of their own, through their own DSN variable with no fallback, and that runner withholds `DATABASE_URL`, `WORKER_DATABASE_URL` and `SETUP_DATABASE_URL` from them. This repository's compose wrapper read only the app-client block, so all three such targets ran in the `jobs` service, which holds the worker DSN as `DATABASE_URL`.

- **New service `jobs-dedicated`** (profile `jobs-dedicated`, the same jobs image as `jobs` and `jobs-app`): it sets all three shared DSNs to the empty string, which is the compose equivalent of upstream's withholding — a compose service cannot remove a variable its `env_file` defines, and upstream's own `assertNoSharedLogins` trims before it compares, so a blank value is read as unset. Each job's own DSN arrives from the env file the service reads (the one an operator creates from `apps/cms/.env.example`), as it does under upstream's runner.
- **`ops/run-job-compose.sh`** now reads the `dedicated-role jobs` block as well and routes a listed target there, before the app-client check. Membership is derived at run time, never hand-copied, so a dedicated-role target a future subtree sync adds is routed correctly with no change to the wrapper. It fails closed on a missing or garbled block of either kind and on a target listed in both (upstream cannot both require and withhold `DATABASE_URL`).
- **Operators:** activating one of the three on the compose path is now correct. `payroll:catalog-boundary:job` would previously have exited 1 on every run once its DSN was set, because the worker login was in its environment; `social-publishing:dispatch` and `telegram-engagement:dispatch` would have run beside a broader credential than the role they were given. All three remain no-ops until switched on, so an unchanged deployment behaves exactly as before.
- **One scope limit, deliberately not closed here:** `jobs-dedicated` reads that whole env file, so all three dedicated DSNs are visible to each of the three jobs. That is weaker than upstream's per-job `ops/awcms-jobs.env-scoped` and stronger than the shared login it replaces. Per-job scoping on compose would need a service per role plus a hand-maintained target-to-service map, which is the hand-copied list this wrapper exists to avoid; it is a separate decision, not a follow-up this change implies.
- `tests/compose-produksi.test.mjs` pins the new service's shape, the routing of every generated-crontab target across all three classes, the **set** of dedicated-role scheduled targets (so a new one is reviewed deliberately), and each fail-closed path. `docs/deployment.md`, its mirror and `AGENTS.md` are updated in the same change.
