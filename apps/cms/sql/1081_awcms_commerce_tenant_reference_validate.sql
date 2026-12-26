-- Tenant-scoped references of `commerce`, step 3 of 4 (Issue #722): check the
-- rows that were there before sql/1080.
--
-- VALIDATE takes SHARE UPDATE EXCLUSIVE on the child and ROW SHARE on the
-- parent, so reads and writes go on during the scan. It is a separate file
-- because the locks of sql/1080 are stronger and last until that file ends.
--
-- ## When it fails
--
-- The error names the constraint and the reference. This file is rolled back
-- and the keys of sql/1080 stay NOT VALID: they go on checking new rows. The row
-- refers to a parent of ANOTHER tenant. The application can have written one in
-- five columns, because it did not check them before Issue #722:
--
--   awcms_commerce_popups.media_object_id
--   awcms_commerce_testimonials.avatar_media_object_id
--   awcms_commerce_products.size_chart_media_id
--   awcms_commerce_product_variants.image_media_object_id
--   awcms_commerce_protected_media_links.product_id
--
-- In every other column it looks the parent up inside the tenant, so a row there
-- was probably made by hand.
--
-- docs/deployment.md of ahliweb/awcms-one has one query that finds the rows of
-- every key, and what to do with each. Decide per row, then rerun
-- `bun run db:migrate`. Never drop the key to get past it.
--
-- Run it as the role that runs every migration of this repository (a superuser
-- or a role with BYPASSRLS): the policies of these tables refuse a scan that
-- names no tenant.
--
-- ## Rollback
--
-- VALIDATE has no inverse and needs none (see sql/1080).

ALTER TABLE awcms_commerce_affiliate_commissions
  VALIDATE CONSTRAINT awcms_commerce_affiliate_commissions_affiliate_tenant_fk,
  VALIDATE CONSTRAINT awcms_commerce_affiliate_commissions_order_tenant_fk;

ALTER TABLE awcms_commerce_affiliates
  VALIDATE CONSTRAINT awcms_commerce_affiliates_customer_tenant_fk;

ALTER TABLE awcms_commerce_bundle_components
  VALIDATE CONSTRAINT awcms_commerce_bundle_components_variant_tenant_fk;

ALTER TABLE awcms_commerce_campaign_recipients
  VALIDATE CONSTRAINT awcms_commerce_campaign_recipients_campaign_tenant_fk,
  VALIDATE CONSTRAINT awcms_commerce_campaign_recipients_customer_tenant_fk;

ALTER TABLE awcms_commerce_categories
  VALIDATE CONSTRAINT awcms_commerce_categories_parent_tenant_fk;

ALTER TABLE awcms_commerce_conversations
  VALIDATE CONSTRAINT awcms_commerce_conversations_account_tenant_fk;

ALTER TABLE awcms_commerce_customer_accounts
  VALIDATE CONSTRAINT awcms_commerce_customer_accounts_customer_tenant_fk;

ALTER TABLE awcms_commerce_customer_addresses
  VALIDATE CONSTRAINT awcms_commerce_customer_addresses_customer_tenant_fk;

ALTER TABLE awcms_commerce_customer_sessions
  VALIDATE CONSTRAINT awcms_commerce_customer_sessions_account_tenant_fk;

ALTER TABLE awcms_commerce_entitlements
  VALIDATE CONSTRAINT awcms_commerce_entitlements_owner_customer_tenant_fk,
  VALIDATE CONSTRAINT awcms_commerce_entitlements_product_tenant_fk,
  VALIDATE CONSTRAINT awcms_commerce_entitlements_source_order_tenant_fk;

ALTER TABLE awcms_commerce_expenses
  VALIDATE CONSTRAINT awcms_commerce_expenses_receipt_media_object_tenant_fk;

ALTER TABLE awcms_commerce_flash_sale_products
  VALIDATE CONSTRAINT awcms_commerce_flash_sale_products_flash_sale_tenant_fk,
  VALIDATE CONSTRAINT awcms_commerce_flash_sale_products_product_tenant_fk,
  VALIDATE CONSTRAINT awcms_commerce_flash_sale_products_variant_tenant_fk;

ALTER TABLE awcms_commerce_messages
  VALIDATE CONSTRAINT awcms_commerce_messages_conversation_tenant_fk;

ALTER TABLE awcms_commerce_order_events
  VALIDATE CONSTRAINT awcms_commerce_order_events_order_tenant_fk;

ALTER TABLE awcms_commerce_order_item_components
  VALIDATE CONSTRAINT awcms_commerce_order_item_components_variant_tenant_fk;

ALTER TABLE awcms_commerce_order_items
  VALIDATE CONSTRAINT awcms_commerce_order_items_flash_sale_tenant_fk,
  VALIDATE CONSTRAINT awcms_commerce_order_items_order_tenant_fk,
  VALIDATE CONSTRAINT awcms_commerce_order_items_product_tenant_fk,
  VALIDATE CONSTRAINT awcms_commerce_order_items_variant_tenant_fk;

ALTER TABLE awcms_commerce_orders
  VALIDATE CONSTRAINT awcms_commerce_orders_affiliate_tenant_fk,
  VALIDATE CONSTRAINT awcms_commerce_orders_customer_tenant_fk;

ALTER TABLE awcms_commerce_payment_confirmations
  VALIDATE CONSTRAINT awcms_commerce_payment_confirmations_order_tenant_fk;

ALTER TABLE awcms_commerce_payment_events
  VALIDATE CONSTRAINT awcms_commerce_payment_events_order_tenant_fk;

ALTER TABLE awcms_commerce_payment_gateway_sessions
  VALIDATE CONSTRAINT awcms_commerce_payment_gateway_sessions_order_tenant_fk;

ALTER TABLE awcms_commerce_popups
  VALIDATE CONSTRAINT awcms_commerce_popups_media_object_tenant_fk;

ALTER TABLE awcms_commerce_product_attribute_values
  VALIDATE CONSTRAINT awcms_commerce_product_attribute_values_variant_tenant_fk;

ALTER TABLE awcms_commerce_product_images
  VALIDATE CONSTRAINT awcms_commerce_product_images_media_object_tenant_fk,
  VALIDATE CONSTRAINT awcms_commerce_product_images_product_tenant_fk;

ALTER TABLE awcms_commerce_product_variants
  VALIDATE CONSTRAINT awcms_commerce_product_variants_image_media_object_tenant_fk,
  VALIDATE CONSTRAINT awcms_commerce_product_variants_product_tenant_fk;

ALTER TABLE awcms_commerce_products
  VALIDATE CONSTRAINT awcms_commerce_products_category_tenant_fk,
  VALIDATE CONSTRAINT awcms_commerce_products_size_chart_media_tenant_fk;

ALTER TABLE awcms_commerce_protected_media_links
  VALIDATE CONSTRAINT awcms_commerce_protected_media_links_media_object_tenant_fk,
  VALIDATE CONSTRAINT awcms_commerce_protected_media_links_product_tenant_fk;

ALTER TABLE awcms_commerce_reviews
  VALIDATE CONSTRAINT awcms_commerce_reviews_customer_tenant_fk,
  VALIDATE CONSTRAINT awcms_commerce_reviews_order_tenant_fk,
  VALIDATE CONSTRAINT awcms_commerce_reviews_product_tenant_fk;

ALTER TABLE awcms_commerce_sliders
  VALIDATE CONSTRAINT awcms_commerce_sliders_media_object_tenant_fk;

ALTER TABLE awcms_commerce_testimonials
  VALIDATE CONSTRAINT awcms_commerce_testimonials_avatar_media_object_tenant_fk;

ALTER TABLE awcms_commerce_webhook_endpoints
  VALIDATE CONSTRAINT awcms_commerce_webhook_endpoints_created_by_tenant_fk;

ALTER TABLE awcms_commerce_whatsapp_delivery_attempts
  VALIDATE CONSTRAINT awcms_commerce_whatsapp_delivery_attempts_message_tenant_fk;

ALTER TABLE awcms_commerce_wishlists
  VALIDATE CONSTRAINT awcms_commerce_wishlists_customer_tenant_fk,
  VALIDATE CONSTRAINT awcms_commerce_wishlists_product_tenant_fk;
