-- Tenant-scoped references of `commerce`, step 4 of 4 (Issue #722): drop the
-- three keys that sql/1080 replaces, and the index that only they used.
--
-- They named a variant and its product without the tenant. The new keys name the
-- same two columns and the tenant, so every row they refused is still refused.
-- They go in the same release, unlike the 46 keys of one column, because the
-- core's check accepts a second key as protection only for a key of one column.
--
-- ## Locks
--
-- ACCESS EXCLUSIVE on the three child tables and on
-- awcms_commerce_product_variants, for a catalog change.
--
-- ## Rollback
--
-- Forward-only by repo rule. By hand: create the unique index on (id,
-- product_id) again, then the three keys as sql/953, sql/954 and sql/960 have
-- them.

ALTER TABLE awcms_commerce_bundle_components
  DROP CONSTRAINT IF EXISTS awcms_commerce_bundle_components_variant_fk;

ALTER TABLE awcms_commerce_order_item_components
  DROP CONSTRAINT IF EXISTS awcms_commerce_order_item_components_variant_fk;

ALTER TABLE awcms_commerce_product_attribute_values
  DROP CONSTRAINT IF EXISTS awcms_commerce_product_attribute_values_variant_fkey;

DROP INDEX IF EXISTS awcms_commerce_product_variants_id_product_key;
