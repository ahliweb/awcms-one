-- awcms_worker holds only the columns it needs on four tables of the core
-- (Issue #725).
--
-- Four commerce migrations gave the job role a privilege on a whole table where
-- its job needs some columns: sql/948, sql/951, sql/1013 and sql/1031. The core
-- grants the worker by column where it can, and sql/1073, sql/1075 and sql/1077
-- did the same for commerce's own tables. This file does it for the rest.
--
-- ## What each job reads and writes
--
--   awcms_tenant_settings   SELECT (tenant_id, timezone)
--       the commission consumer derives the day of a sale from the tenant's time
--       zone (`commission-attribution.ts`, fetchTenantTimeZone).
--       NOT granted: feature_flags, created_at, updated_at.
--
--   awcms_module_settings   SELECT (tenant_id, module_key, schema_version,
--                                   settings, updated_at)
--       the feature flags of the store, through the core's own reader
--       (`module-settings.ts`, fetchSettingsRow), which names these columns.
--       A column list cannot name rows: the worker still sees the settings of
--       every module of the tenant it works for.
--       NOT granted: id, updated_by.
--
--   awcms_tax_snapshots     INSERT (every column that a reversal writes),
--                           UPDATE (id)
--       `commerce:orders:expire` takes the tax of an expired order back with a
--       reversal row (`tax-snapshot-directory.ts`, reverseSnapshot). UPDATE is
--       needed on one column for `SELECT ... FOR UPDATE` on the original sale,
--       which the application and awcms_tax_snapshots_guard both run; the
--       primary key is the narrowest one, as in sql/1031.
--       NOT granted: INSERT of id and created_at. The retention purge reads
--       created_at, so a job must not choose it.
--
--   awcms_email_templates   INSERT (the columns that the template seeder writes)
--       `commerce:campaigns:dispatch` creates the campaign template of a tenant
--       on its first use (`email-template-directory.ts`,
--       seedDefaultEmailTemplates).
--       NOT granted: html_body_template, is_active and the stamps.
--
-- The core's own grants on these tables stay as they are: SELECT and DELETE on
-- awcms_tax_snapshots (sql/172), SELECT on awcms_email_templates (sql/022). So
-- does every privilege of `awcms_app`.
--
-- A worker statement that names another column of these tables fails with 42501
-- from here on: it needs its column in a new migration and in
-- `WORKER_COLUMN_GRANTS` (`scripts/security-readiness.ts`).
--
-- Idempotent: REVOKE and GRANT are repeatable. The file depends only on the
-- grants of sql/948, 951, 1013 and 1031.

REVOKE SELECT ON awcms_tenant_settings FROM awcms_worker;
GRANT SELECT (tenant_id, timezone) ON awcms_tenant_settings TO awcms_worker;

REVOKE SELECT ON awcms_module_settings FROM awcms_worker;
GRANT SELECT (tenant_id, module_key, schema_version, settings, updated_at)
  ON awcms_module_settings TO awcms_worker;

REVOKE INSERT, UPDATE ON awcms_tax_snapshots FROM awcms_worker;
GRANT INSERT (
    tenant_id, kind, document_type, document_id, original_snapshot_id,
    rule_version_id, profile_code, version_no, tax_date, currency_code,
    pricing_mode, rounding_mode, rounding_scale, rounding_level,
    rule_definition, lines, component_totals, treatment_totals, net_total,
    tax_total, gross_total, input_hash, reason, created_by
  ), UPDATE (id)
  ON awcms_tax_snapshots TO awcms_worker;

REVOKE INSERT ON awcms_email_templates FROM awcms_worker;
GRANT INSERT (
    tenant_id, template_key, name, subject_template, text_body_template,
    created_by, updated_by
  )
  ON awcms_email_templates TO awcms_worker;
