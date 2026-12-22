---
bump: patch
type: fix
impact: public
---

# A paid order gives download access again when the jobs use the worker role

On a deployment whose scheduled jobs log in as `awcms_worker`, a customer who paid never received access to a protected download (issue #683). The job that grants access was not allowed to write the row, so every delivery failed and ended as a dead letter.

- Migration `1075` lets that role add an active entitlement. It cannot change or revoke one.
- Access is also granted when the order has moved on to processing, shipped or completed before the job reaches it. Such an order was skipped without a message before, on every deployment. An order whose whole payment was returned gets no access.
- **Action needed once:** a new command, `bun run commerce:entitlements:backfill`, repairs orders paid before the upgrade. It counts them first and adds the missing access with `--commit`; `docs/deployment.md` has the steps under "Scheduled jobs".
- A new test compares what the commerce worker commands and event consumers need with what the worker role may do. It found two more gaps: payment reconciliation, repaired in the same release (issue #683), and the booking consumers together with customer segments that use booking data, which stay open (issue #684).
