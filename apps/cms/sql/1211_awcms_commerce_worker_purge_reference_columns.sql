-- SELECT for awcms_worker on the four commerce columns that the age purge reads
-- to learn whether a row is still referenced.
--
-- `data-lifecycle:archive-purge` runs as `awcms_worker`. Since upstream `awcms`
-- Issue #2434 a descriptor says which old rows may go, and commerce says that a
-- row waits while another row points at it (`WAITS_FOR` in
-- `commerce/domain/purgeable-rows.ts`). sql/1073 had narrowed the worker to the
-- key, tenant and cursor columns of the credential tables, so the references
-- that start on three of them were unreadable:
--
--   awcms_commerce_customer_sessions    account_id
--       a customer account waits while it has a session.
--   awcms_commerce_document_deliveries  resend_of_id
--       a delivery waits while a resend names it.
--   awcms_commerce_stored_value_accounts customer_id, program_id
--       a customer and a program wait while they have a stored-value account.
--
-- All four are references to other rows. No credential column (token_hash,
-- link_token_hash, code_hash) and no personal value is added. The column lists
-- are pinned in `WORKER_COLUMN_GRANTS` (`scripts/security-readiness.ts`).
-- Idempotent: GRANT is repeatable.

GRANT SELECT (account_id)
  ON awcms_commerce_customer_sessions TO awcms_worker;

GRANT SELECT (resend_of_id)
  ON awcms_commerce_document_deliveries TO awcms_worker;

GRANT SELECT (customer_id, program_id)
  ON awcms_commerce_stored_value_accounts TO awcms_worker;
