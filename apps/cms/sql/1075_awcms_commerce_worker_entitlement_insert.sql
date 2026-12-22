-- awcms_worker may add a download entitlement (Issue #683).
--
-- `domain-events:dispatch` connects as `awcms_worker` and runs the consumer
-- `commerce.order_paid_entitlement_grantor`, which adds one entitlement per
-- product of a paid order (`commerce-entitlement-directory.ts`,
-- grantEntitlementsForPaidOrder). sql/937 granted the worker SELECT and DELETE,
-- for the retention purge only, so on a deployment that uses the worker role
-- every delivery of that consumer failed with `permission denied`, was retried
-- and ended as a dead letter: the customer paid and never received access.
--
-- INSERT on the five columns that the consumer writes and nothing else.
-- `revoked_at` is not among them, and the table's CHECK ties it to the status,
-- so the worker can only add an active entitlement. `granted_at` keeps its
-- default, so it cannot back-date one. There is no UPDATE: revoking stays with
-- `awcms_app` (revokeEntitlementByAdmin).
--
-- Orders paid before this file keep their gap until an operator runs
-- `bun run commerce:entitlements:backfill` (docs/deployment.md).
--
-- Idempotent: GRANT is repeatable. The file depends only on sql/936.

GRANT INSERT (tenant_id, owner_customer_id, product_id, source_order_id, status)
  ON awcms_commerce_entitlements TO awcms_worker;
