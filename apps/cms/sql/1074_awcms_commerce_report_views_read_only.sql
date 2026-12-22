-- The six commerce report source views are read-only for awcms_app (issue #685).
--
-- sql/998, sql/1020 and sql/1047 created the `awcms_commerce_report_src_*` views
-- and granted SELECT to `awcms_worker`, which refreshes the projections from
-- them. None of the three names `awcms_app`, but the default privileges of
-- sql/019 give that role SELECT, INSERT, UPDATE and DELETE on every new relation,
-- a view included, and PostgreSQL lets a view over one table be written to.
--
-- No row was exposed by it: the views are `security_invoker`, so a write through
-- one also needs the privilege on the table behind it, under that table's row
-- level security. The three verbs are still privileges nobody granted on purpose,
-- and `bun run security:readiness` reports them as a critical failure.
--
-- SELECT stays: `POST /api/v1/reports/projections/{key}/reconcile` compares a
-- projection with its source as `awcms_app`. It is granted by name here, because
-- default privileges only cover relations made by the role that ran sql/019.
-- `REVIEWED_VIEW_GRANTS` (`scripts/lib/view-rls-bypass-readiness.ts`) pins what
-- both roles hold.
--
-- Idempotent. The file depends only on the views of sql/998, 1020 and 1047.

REVOKE INSERT, UPDATE, DELETE ON
  awcms_commerce_report_src_allocations,
  awcms_commerce_report_src_booking_legs,
  awcms_commerce_report_src_close_decisions,
  awcms_commerce_report_src_expenses_posted,
  awcms_commerce_report_src_expenses_reversed,
  awcms_commerce_report_src_retention_reversals
FROM awcms_app;

GRANT SELECT ON
  awcms_commerce_report_src_allocations,
  awcms_commerce_report_src_booking_legs,
  awcms_commerce_report_src_close_decisions,
  awcms_commerce_report_src_expenses_posted,
  awcms_commerce_report_src_expenses_reversed,
  awcms_commerce_report_src_retention_reversals
TO awcms_app;
