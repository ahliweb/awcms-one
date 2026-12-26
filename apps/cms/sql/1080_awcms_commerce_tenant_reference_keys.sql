-- Tenant-scoped references of `commerce`, step 2 of 4 (Issue #722): the 49 keys.
-- Step 1 is sql/1079.
--
-- Each key names `tenant_id` beside the column, so PostgreSQL itself refuses a
-- row that refers to another tenant's parent, also where the application did
-- not check. Each does the same on a delete as the key it stands beside. A NULL
-- reference is not checked (MATCH SIMPLE) and still means "none".
--
-- Three tables name a variant together with its product. Their key goes on
-- proving that the variant is one of that product, and now also the tenant.
--
-- ## Locks
--
-- NOT VALID means no scan: from here every new or changed row is checked, and
-- sql/1081 checks the older ones. Each statement takes SHARE ROW EXCLUSIVE on
-- the child and its parents for a catalog change, held until the file ends.
-- Reads go on; writes to the store's tables wait for that moment. Run it in a
-- quiet window: when a long writer holds a table, the runner's `lock_timeout`
-- (5s) or PostgreSQL's deadlock check rolls the whole file back, and a rerun is
-- safe.
--
-- ## Rollback
--
-- Forward-only by repo rule. To undo this step by hand, drop the constraints
-- named below; until sql/1082 every old key is still in place.

ALTER TABLE awcms_commerce_affiliate_commissions
  ADD CONSTRAINT awcms_commerce_affiliate_commissions_affiliate_tenant_fk
    FOREIGN KEY (tenant_id, affiliate_id)
    REFERENCES awcms_commerce_affiliates (tenant_id, id)
    NOT VALID,
  ADD CONSTRAINT awcms_commerce_affiliate_commissions_order_tenant_fk
    FOREIGN KEY (tenant_id, order_id)
    REFERENCES awcms_commerce_orders (tenant_id, id)
    NOT VALID;

ALTER TABLE awcms_commerce_affiliates
  ADD CONSTRAINT awcms_commerce_affiliates_customer_tenant_fk
    FOREIGN KEY (tenant_id, customer_id)
    REFERENCES awcms_commerce_customers (tenant_id, id)
    NOT VALID;

ALTER TABLE awcms_commerce_bundle_components
  ADD CONSTRAINT awcms_commerce_bundle_components_variant_tenant_fk
    FOREIGN KEY (tenant_id, component_variant_id, component_product_id)
    REFERENCES awcms_commerce_product_variants (tenant_id, id, product_id)
    NOT VALID;

ALTER TABLE awcms_commerce_campaign_recipients
  ADD CONSTRAINT awcms_commerce_campaign_recipients_campaign_tenant_fk
    FOREIGN KEY (tenant_id, campaign_id)
    REFERENCES awcms_commerce_campaigns (tenant_id, id)
    NOT VALID,
  ADD CONSTRAINT awcms_commerce_campaign_recipients_customer_tenant_fk
    FOREIGN KEY (tenant_id, customer_id)
    REFERENCES awcms_commerce_customers (tenant_id, id)
    NOT VALID;

ALTER TABLE awcms_commerce_categories
  ADD CONSTRAINT awcms_commerce_categories_parent_tenant_fk
    FOREIGN KEY (tenant_id, parent_id)
    REFERENCES awcms_commerce_categories (tenant_id, id)
    NOT VALID;

ALTER TABLE awcms_commerce_conversations
  ADD CONSTRAINT awcms_commerce_conversations_account_tenant_fk
    FOREIGN KEY (tenant_id, account_id)
    REFERENCES awcms_commerce_customer_accounts (tenant_id, id)
    NOT VALID;

ALTER TABLE awcms_commerce_customer_accounts
  ADD CONSTRAINT awcms_commerce_customer_accounts_customer_tenant_fk
    FOREIGN KEY (tenant_id, customer_id)
    REFERENCES awcms_commerce_customers (tenant_id, id)
    NOT VALID;

ALTER TABLE awcms_commerce_customer_addresses
  ADD CONSTRAINT awcms_commerce_customer_addresses_customer_tenant_fk
    FOREIGN KEY (tenant_id, customer_id)
    REFERENCES awcms_commerce_customers (tenant_id, id)
    NOT VALID;

ALTER TABLE awcms_commerce_customer_sessions
  ADD CONSTRAINT awcms_commerce_customer_sessions_account_tenant_fk
    FOREIGN KEY (tenant_id, account_id)
    REFERENCES awcms_commerce_customer_accounts (tenant_id, id)
    NOT VALID;

ALTER TABLE awcms_commerce_entitlements
  ADD CONSTRAINT awcms_commerce_entitlements_owner_customer_tenant_fk
    FOREIGN KEY (tenant_id, owner_customer_id)
    REFERENCES awcms_commerce_customers (tenant_id, id)
    NOT VALID,
  ADD CONSTRAINT awcms_commerce_entitlements_product_tenant_fk
    FOREIGN KEY (tenant_id, product_id)
    REFERENCES awcms_commerce_products (tenant_id, id)
    NOT VALID,
  ADD CONSTRAINT awcms_commerce_entitlements_source_order_tenant_fk
    FOREIGN KEY (tenant_id, source_order_id)
    REFERENCES awcms_commerce_orders (tenant_id, id)
    NOT VALID;

ALTER TABLE awcms_commerce_expenses
  ADD CONSTRAINT awcms_commerce_expenses_receipt_media_object_tenant_fk
    FOREIGN KEY (tenant_id, receipt_media_object_id)
    REFERENCES awcms_news_media_objects (tenant_id, id)
    NOT VALID;

ALTER TABLE awcms_commerce_flash_sale_products
  ADD CONSTRAINT awcms_commerce_flash_sale_products_flash_sale_tenant_fk
    FOREIGN KEY (tenant_id, flash_sale_id)
    REFERENCES awcms_commerce_flash_sales (tenant_id, id)
    NOT VALID,
  ADD CONSTRAINT awcms_commerce_flash_sale_products_product_tenant_fk
    FOREIGN KEY (tenant_id, product_id)
    REFERENCES awcms_commerce_products (tenant_id, id)
    NOT VALID,
  ADD CONSTRAINT awcms_commerce_flash_sale_products_variant_tenant_fk
    FOREIGN KEY (tenant_id, variant_id)
    REFERENCES awcms_commerce_product_variants (tenant_id, id)
    NOT VALID;

ALTER TABLE awcms_commerce_messages
  ADD CONSTRAINT awcms_commerce_messages_conversation_tenant_fk
    FOREIGN KEY (tenant_id, conversation_id)
    REFERENCES awcms_commerce_conversations (tenant_id, id)
    NOT VALID;

ALTER TABLE awcms_commerce_order_events
  ADD CONSTRAINT awcms_commerce_order_events_order_tenant_fk
    FOREIGN KEY (tenant_id, order_id)
    REFERENCES awcms_commerce_orders (tenant_id, id)
    NOT VALID;

ALTER TABLE awcms_commerce_order_item_components
  ADD CONSTRAINT awcms_commerce_order_item_components_variant_tenant_fk
    FOREIGN KEY (tenant_id, component_variant_id, component_product_id)
    REFERENCES awcms_commerce_product_variants (tenant_id, id, product_id)
    NOT VALID;

ALTER TABLE awcms_commerce_order_items
  ADD CONSTRAINT awcms_commerce_order_items_flash_sale_tenant_fk
    FOREIGN KEY (tenant_id, flash_sale_id)
    REFERENCES awcms_commerce_flash_sales (tenant_id, id)
    NOT VALID,
  ADD CONSTRAINT awcms_commerce_order_items_order_tenant_fk
    FOREIGN KEY (tenant_id, order_id)
    REFERENCES awcms_commerce_orders (tenant_id, id)
    NOT VALID,
  ADD CONSTRAINT awcms_commerce_order_items_product_tenant_fk
    FOREIGN KEY (tenant_id, product_id)
    REFERENCES awcms_commerce_products (tenant_id, id)
    NOT VALID,
  ADD CONSTRAINT awcms_commerce_order_items_variant_tenant_fk
    FOREIGN KEY (tenant_id, variant_id)
    REFERENCES awcms_commerce_product_variants (tenant_id, id)
    NOT VALID;

ALTER TABLE awcms_commerce_orders
  ADD CONSTRAINT awcms_commerce_orders_affiliate_tenant_fk
    FOREIGN KEY (tenant_id, affiliate_id)
    REFERENCES awcms_commerce_affiliates (tenant_id, id)
    NOT VALID,
  ADD CONSTRAINT awcms_commerce_orders_customer_tenant_fk
    FOREIGN KEY (tenant_id, customer_id)
    REFERENCES awcms_commerce_customers (tenant_id, id)
    NOT VALID;

ALTER TABLE awcms_commerce_payment_confirmations
  ADD CONSTRAINT awcms_commerce_payment_confirmations_order_tenant_fk
    FOREIGN KEY (tenant_id, order_id)
    REFERENCES awcms_commerce_orders (tenant_id, id)
    NOT VALID;

ALTER TABLE awcms_commerce_payment_events
  ADD CONSTRAINT awcms_commerce_payment_events_order_tenant_fk
    FOREIGN KEY (tenant_id, order_id)
    REFERENCES awcms_commerce_orders (tenant_id, id)
    NOT VALID;

ALTER TABLE awcms_commerce_payment_gateway_sessions
  ADD CONSTRAINT awcms_commerce_payment_gateway_sessions_order_tenant_fk
    FOREIGN KEY (tenant_id, order_id)
    REFERENCES awcms_commerce_orders (tenant_id, id)
    NOT VALID;

ALTER TABLE awcms_commerce_popups
  ADD CONSTRAINT awcms_commerce_popups_media_object_tenant_fk
    FOREIGN KEY (tenant_id, media_object_id)
    REFERENCES awcms_news_media_objects (tenant_id, id)
    NOT VALID;

ALTER TABLE awcms_commerce_product_attribute_values
  ADD CONSTRAINT awcms_commerce_product_attribute_values_variant_tenant_fk
    FOREIGN KEY (tenant_id, variant_id, product_id)
    REFERENCES awcms_commerce_product_variants (tenant_id, id, product_id)
    ON DELETE CASCADE
    NOT VALID;

ALTER TABLE awcms_commerce_product_images
  ADD CONSTRAINT awcms_commerce_product_images_media_object_tenant_fk
    FOREIGN KEY (tenant_id, media_object_id)
    REFERENCES awcms_news_media_objects (tenant_id, id)
    NOT VALID,
  ADD CONSTRAINT awcms_commerce_product_images_product_tenant_fk
    FOREIGN KEY (tenant_id, product_id)
    REFERENCES awcms_commerce_products (tenant_id, id)
    NOT VALID;

ALTER TABLE awcms_commerce_product_variants
  ADD CONSTRAINT awcms_commerce_product_variants_image_media_object_tenant_fk
    FOREIGN KEY (tenant_id, image_media_object_id)
    REFERENCES awcms_news_media_objects (tenant_id, id)
    NOT VALID,
  ADD CONSTRAINT awcms_commerce_product_variants_product_tenant_fk
    FOREIGN KEY (tenant_id, product_id)
    REFERENCES awcms_commerce_products (tenant_id, id)
    NOT VALID;

ALTER TABLE awcms_commerce_products
  ADD CONSTRAINT awcms_commerce_products_category_tenant_fk
    FOREIGN KEY (tenant_id, category_id)
    REFERENCES awcms_commerce_categories (tenant_id, id)
    NOT VALID,
  ADD CONSTRAINT awcms_commerce_products_size_chart_media_tenant_fk
    FOREIGN KEY (tenant_id, size_chart_media_id)
    REFERENCES awcms_news_media_objects (tenant_id, id)
    NOT VALID;

ALTER TABLE awcms_commerce_protected_media_links
  ADD CONSTRAINT awcms_commerce_protected_media_links_media_object_tenant_fk
    FOREIGN KEY (tenant_id, media_object_id)
    REFERENCES awcms_news_media_objects (tenant_id, id)
    NOT VALID,
  ADD CONSTRAINT awcms_commerce_protected_media_links_product_tenant_fk
    FOREIGN KEY (tenant_id, product_id)
    REFERENCES awcms_commerce_products (tenant_id, id)
    NOT VALID;

ALTER TABLE awcms_commerce_reviews
  ADD CONSTRAINT awcms_commerce_reviews_customer_tenant_fk
    FOREIGN KEY (tenant_id, customer_id)
    REFERENCES awcms_commerce_customers (tenant_id, id)
    NOT VALID,
  ADD CONSTRAINT awcms_commerce_reviews_order_tenant_fk
    FOREIGN KEY (tenant_id, order_id)
    REFERENCES awcms_commerce_orders (tenant_id, id)
    NOT VALID,
  ADD CONSTRAINT awcms_commerce_reviews_product_tenant_fk
    FOREIGN KEY (tenant_id, product_id)
    REFERENCES awcms_commerce_products (tenant_id, id)
    NOT VALID;

ALTER TABLE awcms_commerce_sliders
  ADD CONSTRAINT awcms_commerce_sliders_media_object_tenant_fk
    FOREIGN KEY (tenant_id, media_object_id)
    REFERENCES awcms_news_media_objects (tenant_id, id)
    NOT VALID;

ALTER TABLE awcms_commerce_testimonials
  ADD CONSTRAINT awcms_commerce_testimonials_avatar_media_object_tenant_fk
    FOREIGN KEY (tenant_id, avatar_media_object_id)
    REFERENCES awcms_news_media_objects (tenant_id, id)
    NOT VALID;

ALTER TABLE awcms_commerce_webhook_endpoints
  ADD CONSTRAINT awcms_commerce_webhook_endpoints_created_by_tenant_fk
    FOREIGN KEY (tenant_id, created_by)
    REFERENCES awcms_tenant_users (tenant_id, id)
    NOT VALID;

ALTER TABLE awcms_commerce_whatsapp_delivery_attempts
  ADD CONSTRAINT awcms_commerce_whatsapp_delivery_attempts_message_tenant_fk
    FOREIGN KEY (tenant_id, message_id)
    REFERENCES awcms_commerce_whatsapp_messages (tenant_id, id)
    NOT VALID;

ALTER TABLE awcms_commerce_wishlists
  ADD CONSTRAINT awcms_commerce_wishlists_customer_tenant_fk
    FOREIGN KEY (tenant_id, customer_id)
    REFERENCES awcms_commerce_customers (tenant_id, id)
    NOT VALID,
  ADD CONSTRAINT awcms_commerce_wishlists_product_tenant_fk
    FOREIGN KEY (tenant_id, product_id)
    REFERENCES awcms_commerce_products (tenant_id, id)
    NOT VALID;
