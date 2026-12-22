-- Issue #394 (ADR-0065 D6) — commerce's own WhatsApp outbox and the per-tenant
-- mode are removed. Drops `awcms_commerce_whatsapp_messages`,
-- `awcms_commerce_whatsapp_delivery_attempts` (`sql/925`) and the two mode
-- columns of `awcms_commerce_store_settings` (`sql/1027`).
--
-- ## Restore class (ADR-0065 D6)
--
-- There is no `down` migration: the pre-migration backup is the restore path,
-- and the tables it would bring back are empty by the guard below. v0.23.x code
-- reads the mode column and both tables, so going back to it after this
-- migration means restoring that backup and losing every write made since.
--
-- ## Why this refuses instead of deleting
--
-- It deletes no row under any input. A deployment that still holds a legacy row
-- knows something this migration does not: a message nobody drained, or history
-- still inside its retention window. It is stopped, not quietly cleaned up; the
-- way out is the upgrade section of `docs/deployment.md`.
--
-- ## Why FORCE ROW LEVEL SECURITY is lifted first
--
-- Both tables are under FORCE, so a table owner that is not a superuser is
-- filtered by the tenant policy too: with a tenant set, the count sees that
-- tenant only. A silent zero is exactly the failure to prevent. Lifting FORCE
-- (the pattern of `sql/103` and `sql/244`) lets the owner read every tenant's
-- rows; a role that does not own the tables fails on that statement and drops
-- nothing. `ALTER TABLE` also takes ACCESS EXCLUSIVE, so no row can arrive
-- between the count and the drop.
--
-- ## Why the whole file is one block
--
-- A refusal must undo everything: FORCE comes back and nothing is dropped. The
-- runner's transaction does that, but `psql -f` commits each statement and goes
-- on after an error, so drops in statements of their own would still run after
-- the refusal. One `DO` block is one statement: all of it happens, or nothing.
--
-- ## Why it writes a setting before the drops
--
-- The mode was the only place where a tenant said "send commerce's WhatsApp
-- through the upstream channel", sign-in codes included. What replaces it for
-- sign-in is the `whatsappSignIn` commerce feature, OFF by default: a phone
-- number on a customer account was never verified (ADR-0016 D6), so an upgrade
-- must not open that way in for a tenant that did not choose it, and must not
-- close it for one that did. Every tenant in `upstream` mode therefore gets
-- `features.whatsappSignIn = true` in its `commerce` settings row; a tenant in
-- `legacy` mode is not touched. The row is created when it is missing, and every
-- other key of `settings` and `features` is kept. A `settings` or `features`
-- value that is not a JSON object holds no key to keep and becomes one.
-- `module_key` references `awcms_modules`, so a database that never synced the
-- `commerce` module gets no row instead of an error.
--
-- `awcms_commerce_store_settings` and `awcms_module_settings` are under FORCE
-- too, so it is lifted for the write, for the same reason as above, and put back
-- right after it.
--
-- Idempotent: once the tables are gone, `to_regclass` is NULL; once the mode
-- column is gone, nothing is carried over; everything else below is a no-op.

DO $$
DECLARE
  message_rows bigint := 0;
  message_detail text := 'none';
  attempt_rows bigint := 0;
BEGIN
  IF to_regclass('awcms_commerce_whatsapp_messages') IS NOT NULL THEN
    ALTER TABLE awcms_commerce_whatsapp_messages NO FORCE ROW LEVEL SECURITY;
    SELECT coalesce(sum(by_status.n), 0),
           coalesce(string_agg(by_status.status || '=' || by_status.n, ', '
                               ORDER BY by_status.status), 'none')
      INTO message_rows, message_detail
    FROM (
      SELECT status, count(*) AS n
      FROM awcms_commerce_whatsapp_messages
      GROUP BY status
    ) AS by_status;
  END IF;

  IF to_regclass('awcms_commerce_whatsapp_delivery_attempts') IS NOT NULL THEN
    ALTER TABLE awcms_commerce_whatsapp_delivery_attempts NO FORCE ROW LEVEL SECURITY;
    SELECT count(*) INTO attempt_rows
    FROM awcms_commerce_whatsapp_delivery_attempts;
  END IF;

  IF message_rows > 0 OR attempt_rows > 0 THEN
    RAISE EXCEPTION
      'The legacy commerce WhatsApp tables are not empty, so nothing was dropped: % message row(s) (by status: %), % delivery attempt row(s), all tenants counted. ADR-0065 drops them only when both are empty. Stay on the previous release and follow the upgrade section of docs/deployment.md before running this migration again.',
      message_rows, message_detail, attempt_rows;
  END IF;

  -- A drop ends the worker's grants by itself. They are revoked by name because
  -- the least-privilege check replays GRANT and REVOKE from these files.
  IF to_regclass('awcms_commerce_whatsapp_messages') IS NOT NULL THEN
    REVOKE SELECT, INSERT, UPDATE, DELETE ON awcms_commerce_whatsapp_messages FROM awcms_worker;
  END IF;
  IF to_regclass('awcms_commerce_whatsapp_delivery_attempts') IS NOT NULL THEN
    REVOKE SELECT, INSERT, DELETE ON awcms_commerce_whatsapp_delivery_attempts FROM awcms_worker;
  END IF;

  ALTER TABLE awcms_commerce_store_settings NO FORCE ROW LEVEL SECURITY;
  ALTER TABLE awcms_module_settings NO FORCE ROW LEVEL SECURITY;

  IF EXISTS (
    SELECT 1 FROM pg_attribute
    WHERE attrelid = 'awcms_commerce_store_settings'::regclass
      AND attname = 'whatsapp_mode'
      AND NOT attisdropped
  ) THEN
    INSERT INTO awcms_module_settings AS existing (tenant_id, module_key, settings)
    SELECT store.tenant_id, 'commerce', '{"features": {"whatsappSignIn": true}}'::jsonb
    FROM awcms_commerce_store_settings AS store
    WHERE store.whatsapp_mode = 'upstream'
      AND EXISTS (SELECT 1 FROM awcms_modules WHERE module_key = 'commerce')
    ON CONFLICT (tenant_id, module_key) DO UPDATE SET
      settings =
        CASE WHEN jsonb_typeof(existing.settings) = 'object'
          THEN existing.settings ELSE '{}'::jsonb END
        || jsonb_build_object(
          'features',
          CASE WHEN jsonb_typeof(existing.settings -> 'features') = 'object'
            THEN existing.settings -> 'features' ELSE '{}'::jsonb END
          || '{"whatsappSignIn": true}'::jsonb
        ),
      updated_at = now();
  END IF;

  ALTER TABLE awcms_module_settings FORCE ROW LEVEL SECURITY;
  ALTER TABLE awcms_commerce_store_settings FORCE ROW LEVEL SECURITY;

  DROP TABLE IF EXISTS awcms_commerce_whatsapp_delivery_attempts;
  DROP TABLE IF EXISTS awcms_commerce_whatsapp_messages;

  ALTER TABLE awcms_commerce_store_settings
    DROP COLUMN IF EXISTS whatsapp_mode,
    DROP COLUMN IF EXISTS whatsapp_mode_changed_at;
END $$;
