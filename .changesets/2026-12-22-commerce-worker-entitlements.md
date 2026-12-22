---
bump: patch
type: fix
impact: public
---

# A paid order gives download access again when the jobs use the worker role

On a deployment whose scheduled jobs log in as `awcms_worker`, a customer who paid never received access to a protected download (issue #683). The job that grants access was not allowed to write the row, so every delivery failed and ended as a dead letter.

- Migration `1075` lets that role add an active entitlement, and nothing more: it still cannot change or revoke one.
- Access is also granted when the order has moved on to processing, shipped or completed before the job reaches it. Such an order was skipped without a message before.
- Orders paid before the upgrade need a replay of their dead letters; `docs/deployment.md` has the two steps under "Scheduled jobs".
- A new test compares what every scheduled commerce job and event consumer writes with what the worker role may write. It found two more gaps, which stay open: payment reconciliation (issue #683) and the booking consumers (issue #684).
