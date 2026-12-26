-- Tenant-scoped references of `commerce`, step 1 of 4 (Issue #722): the unique
-- indexes that the keys of sql/1080 refer to, and six indexes for their lookups.
--
-- A foreign key on `id` alone proves that a row exists, not that it belongs to
-- the same tenant. 49 keys of this module are of that kind. sql/1080 adds a key
-- with `tenant_id` for each, sql/1081 checks the rows that were there before,
-- and sql/1082 drops the three old keys that are fully replaced. The other 46
-- old keys stay for one release as the fallback (rule 8 of
-- docs/awcms/database-migrations.md).
--
-- ## Parents
--
-- A key with `tenant_id` needs a unique index on exactly the columns it refers
-- to. Orders, customers, products, customer accounts, media objects and tenant
-- users have one; the seven tables below do not. Variants get a second one that
-- includes the product, for the three tables that name a variant together with
-- its product. `id` is the primary key, so no existing row can violate these.
--
-- ## Children
--
-- When a parent is deleted, as the retention purge does, PostgreSQL looks for
-- rows that still refer to it. 43 of the 49 columns have an index for that. The
-- other six have only an index of live rows (`WHERE deleted_at IS NULL`), which
-- this lookup cannot use. Without an index every purged parent would cost two
-- full scans, one for each key, so the six get one that serves both keys.
--
-- ## Locks
--
-- CREATE INDEX takes a SHARE lock: reads go on, writes to the table wait until
-- this file's transaction ends. For a large store, build the indexes ahead with
-- CREATE [UNIQUE] INDEX CONCURRENTLY under the same names; this file then
-- changes nothing. Drop an index that such a build left INVALID and build it
-- again: this file would keep it.
--
-- ## Rollback
--
-- Forward-only by repo rule. The indexes are additions and harmless on their
-- own; to undo them by hand, drop the keys of sql/1080 first.

CREATE UNIQUE INDEX IF NOT EXISTS awcms_commerce_affiliates_tenant_id_id_key
  ON awcms_commerce_affiliates (tenant_id, id);

CREATE UNIQUE INDEX IF NOT EXISTS awcms_commerce_campaigns_tenant_id_id_key
  ON awcms_commerce_campaigns (tenant_id, id);

CREATE UNIQUE INDEX IF NOT EXISTS awcms_commerce_categories_tenant_id_id_key
  ON awcms_commerce_categories (tenant_id, id);

CREATE UNIQUE INDEX IF NOT EXISTS awcms_commerce_conversations_tenant_id_id_key
  ON awcms_commerce_conversations (tenant_id, id);

CREATE UNIQUE INDEX IF NOT EXISTS awcms_commerce_flash_sales_tenant_id_id_key
  ON awcms_commerce_flash_sales (tenant_id, id);

CREATE UNIQUE INDEX IF NOT EXISTS awcms_commerce_product_variants_tenant_id_id_key
  ON awcms_commerce_product_variants (tenant_id, id);

CREATE UNIQUE INDEX IF NOT EXISTS awcms_commerce_whatsapp_messages_tenant_id_id_key
  ON awcms_commerce_whatsapp_messages (tenant_id, id);

CREATE UNIQUE INDEX IF NOT EXISTS awcms_commerce_product_variants_tenant_id_id_product_key
  ON awcms_commerce_product_variants (tenant_id, id, product_id);

CREATE INDEX IF NOT EXISTS awcms_commerce_customer_addresses_customer_id_idx
  ON awcms_commerce_customer_addresses (customer_id);

CREATE INDEX IF NOT EXISTS awcms_commerce_flash_sale_products_flash_sale_id_idx
  ON awcms_commerce_flash_sale_products (flash_sale_id);

CREATE INDEX IF NOT EXISTS awcms_commerce_payment_confirmations_order_id_idx
  ON awcms_commerce_payment_confirmations (order_id);

CREATE INDEX IF NOT EXISTS awcms_commerce_reviews_customer_id_idx
  ON awcms_commerce_reviews (customer_id);

CREATE INDEX IF NOT EXISTS awcms_commerce_reviews_product_id_idx
  ON awcms_commerce_reviews (product_id);

CREATE INDEX IF NOT EXISTS awcms_commerce_wishlists_customer_id_idx
  ON awcms_commerce_wishlists (customer_id);
