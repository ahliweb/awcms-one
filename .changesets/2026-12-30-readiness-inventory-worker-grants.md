---
bump: patch
type: fix
impact: internal
---

# `security:readiness` accepts the worker's reviewed inventory grants

The critical check of the inventory reconcile job failed on every deployment, because `sql/947` gives `awcms_worker` grants on the ledger and the balances (ADR-0038 D9) and the check allowed none (#790). It now compares each verb, on the table and on any column, with the worker's row of `WORKER_ROLE_GRANTS`; any other verb still fails, and the verdict table stays closed. No migration, no change of grants.
