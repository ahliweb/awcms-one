-- Issue #727 (ADR-0027): a catalog import may refresh PostgreSQL's statistics
-- about the products and attribute values it has just written.
--
-- ## The defect
--
-- An import looks a product up by its id several times per row. PostgreSQL
-- picks the index for that from its statistics. When they are missing, an index
-- on the tenant alone looks as good as the exact one; when they say "empty",
-- reading the whole table looks cheapest. Either plan then reads every product
-- of the shop, for every imported row. Autovacuum cannot help: an import is one
-- transaction, and nobody else sees its rows before the commit. PostgreSQL's
-- own advice after a bulk load is to run ANALYZE.
--
-- ## Why a function
--
-- ANALYZE needs the MAINTAIN privilege, which also allows LOCK TABLE, REINDEX,
-- CLUSTER and VACUUM. The web role does not get it. It may call one function
-- without arguments that analyzes two named tables, with the safeguards of
-- `sql/048`: a dedicated NOLOGIN owner role without members, which holds
-- MAINTAIN on these two tables and nothing else, a pinned `search_path`, and
-- EXECUTE revoked from PUBLIC.
--
-- ANALYZE reads a sample of the rows of every tenant, as autovacuum does.
-- Row-level security keeps hiding the statistics themselves from the web role.
--
-- ## A table that is taken
--
-- ANALYZE keeps its lock on the table until the transaction ends. The lock does
-- not stop readers or writers, but only one transaction can hold it. A second
-- import at the same moment, or one that meets autovacuum, does not wait. The
-- function leaves such a table out and returns its name, so that the import can
-- say in the log why it may be slow. ANALYZE's own SKIP_LOCKED would only send
-- the client a warning.
--
-- Additive and idempotent. Rolling the application back to the release before
-- this one is safe: that code never calls the function.

BEGIN;

DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM pg_roles WHERE rolname = 'awcms_commerce_catalog_analyzer'
  ) THEN
    CREATE ROLE awcms_commerce_catalog_analyzer
      NOLOGIN NOSUPERUSER NOBYPASSRLS NOCREATEDB NOCREATEROLE;
  END IF;
END
$$;

GRANT USAGE ON SCHEMA public TO awcms_commerce_catalog_analyzer;
GRANT MAINTAIN
  ON awcms_commerce_products, awcms_commerce_product_attribute_values
  TO awcms_commerce_catalog_analyzer;

CREATE OR REPLACE FUNCTION awcms_commerce_analyze_catalog()
RETURNS text[]
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public, pg_temp
AS $function$
DECLARE
  skipped text[] := '{}';
BEGIN
  BEGIN
    LOCK TABLE awcms_commerce_products IN SHARE UPDATE EXCLUSIVE MODE NOWAIT;
    ANALYZE awcms_commerce_products;
  EXCEPTION WHEN lock_not_available THEN
    skipped := array_append(skipped, 'awcms_commerce_products');
  END;
  BEGIN
    LOCK TABLE awcms_commerce_product_attribute_values
      IN SHARE UPDATE EXCLUSIVE MODE NOWAIT;
    ANALYZE awcms_commerce_product_attribute_values;
  EXCEPTION WHEN lock_not_available THEN
    skipped := array_append(skipped, 'awcms_commerce_product_attribute_values');
  END;
  RETURN skipped;
END;
$function$;

COMMENT ON FUNCTION awcms_commerce_analyze_catalog() IS
  'Issue #727. Refreshes PostgreSQL''s statistics about the products and their attribute values in the middle of a large catalog import, whose rows autovacuum cannot see yet. Leaves out a table that another transaction is analyzing or vacuuming, and returns the names of the tables it left out. Narrow SECURITY DEFINER with the sql/048 safeguards and a dedicated NOLOGIN memberless owner (awcms_commerce_catalog_analyzer) that holds MAINTAIN on these two tables only. EXECUTE restricted to awcms_app.';

REVOKE ALL ON FUNCTION awcms_commerce_analyze_catalog() FROM PUBLIC;
GRANT EXECUTE ON FUNCTION awcms_commerce_analyze_catalog() TO awcms_app;

ALTER FUNCTION awcms_commerce_analyze_catalog()
  OWNER TO awcms_commerce_catalog_analyzer;

COMMIT;
