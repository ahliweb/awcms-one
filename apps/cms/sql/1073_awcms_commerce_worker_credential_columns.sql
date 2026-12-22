-- awcms_worker must not be able to read a commerce credential column.
--
-- Upstream's sql/304 (Issue #1078) took every credential column away from the
-- worker role. Five commerce tables still carried the shape it removed: a
-- TABLE-level SELECT, granted for a purge or a join, that also covered the hash
-- of a one-time code, a session token, a private document link, a gift-card
-- code or a webhook token. `bun run security:readiness` reports this as a
-- critical failure ("Worker and setup roles cannot read credential columns").
--
-- ## Why it matters
--
-- RLS trusts `app.current_tenant_id`, a session setting the caller chooses, so
-- whoever can run SQL as the worker could read these hashes for any tenant. No
-- worker job needs one: the grant is pure exposure.
--
-- ## The audit (what every worker job actually reads)
--
--   awcms_commerce_customer_otps        (id, tenant_id, expires_at)
--       commerce:customer-auth:purge deletes the codes past `expires_at`
--       (`customer-account-store.ts`, purgeCustomerAuthForTenant).
--       NOT granted: code_hash, email_normalized, phone_normalized,
--       registration, purpose, attempts, consumed_at, created_at.
--
--   awcms_commerce_customer_sessions    (id, tenant_id, expires_at, revoked_at)
--       the same purge (expired, or revoked more than seven days ago), and the
--       customer push jobs, which join the session of a device to learn whether
--       it still lives: the fan-out consumer (`customer-push-enqueue.ts`), the
--       dispatcher (`customer-push-dispatch.ts`) and the maintenance job
--       (`customer-push-maintenance.ts`).
--       NOT granted: token_hash, client_ip_hash, user_agent_summary,
--       account_id, issued_at, last_seen_at.
--
--   awcms_commerce_document_deliveries  (id, tenant_id, created_at)
--       data-lifecycle:archive-purge only (cursor column `created_at`).
--       NOT granted: link_token_hash and the rest of the row.
--
--   awcms_commerce_stored_value_accounts (id, tenant_id, kind, deleted_at)
--       data-lifecycle:archive-purge (cursor column `deleted_at`), and
--       reporting:projections:refresh, whose stored-value stream joins the
--       account for its `kind` (`operational-report-projection.ts`,
--       loadStoredValueDeltas).
--       NOT granted: code_hash, code_last4, customer_id, balance and the rest.
--
--   awcms_commerce_webhook_endpoints    (id, tenant_id, revoked_at)
--       data-lifecycle:archive-purge only (cursor column `revoked_at`). The
--       token lookup of the public webhook route runs through the SECURITY
--       DEFINER function of sql/926, as its own owner role, and is unchanged.
--       NOT granted: token_hash, provider, label, created_by, created_at.
--
-- `DELETE` is unchanged on all five, and so is every privilege of `awcms_app`.
-- A worker statement that names another column of these tables fails with 42501
-- from here on: a new reader names its column in a new migration and in
-- `WORKER_COLUMN_GRANTS` (`scripts/security-readiness.ts`).
--
-- Idempotent: REVOKE and GRANT are repeatable. The file depends only on objects
-- and grants of sql/917, 918, 926, 965, 967, 985 and 988.

REVOKE SELECT ON awcms_commerce_customer_otps FROM awcms_worker;
GRANT SELECT (id, tenant_id, expires_at)
  ON awcms_commerce_customer_otps TO awcms_worker;

REVOKE SELECT ON awcms_commerce_customer_sessions FROM awcms_worker;
GRANT SELECT (id, tenant_id, expires_at, revoked_at)
  ON awcms_commerce_customer_sessions TO awcms_worker;

REVOKE SELECT ON awcms_commerce_document_deliveries FROM awcms_worker;
GRANT SELECT (id, tenant_id, created_at)
  ON awcms_commerce_document_deliveries TO awcms_worker;

REVOKE SELECT ON awcms_commerce_stored_value_accounts FROM awcms_worker;
GRANT SELECT (id, tenant_id, kind, deleted_at)
  ON awcms_commerce_stored_value_accounts TO awcms_worker;

REVOKE SELECT ON awcms_commerce_webhook_endpoints FROM awcms_worker;
GRANT SELECT (id, tenant_id, revoked_at)
  ON awcms_commerce_webhook_endpoints TO awcms_worker;
