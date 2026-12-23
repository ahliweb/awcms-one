---
bump: patch
type: fix
impact: public
---

# A scheduled store job goes on with the other tenants when one fails

A scheduled job of the store serves all tenants in one run. Eleven of the twelve stopped at the first tenant whose work failed, so the tenants after it got no expired orders, no messages, no payment check and no clean-up until that tenant worked again (issue #715).

- The run now goes on with the next tenant, prints which one failed and why, and ends with exit code 1. The next run takes up what was missed. This follows what upstream `awcms` did for the jobs of the core.
- `commerce:customer-push:dispatch` already went on, but since the update to AWCMS v11 it ended as a success when a tenant had failed. It now ends with exit code 1 too.
- The summary of each job has a new number, `failedTenants`.
- **For an operator:** exit code 1 no longer means that the whole run stopped. `docs/deployment.md`, "Scheduled jobs", says how to read it.
- The commands that an operator starts by hand still stop at the first error.
