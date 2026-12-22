-- commerce -- tells the media registry purge (`sql/870`, ahliweb/awcms#1819) where
-- commerce points at a media object.
--
-- The purge hard-deletes a registry row 180 days after its soft delete when
-- `awcms_media_object_has_column_reference` answers false, and the bytes 30 days
-- later. `sql/870` names upstream's own tables only. Without this file:
--
--   * a row that a commerce foreign key points at makes the DELETE fail (23503),
--     so nothing is purged for that tenant and the job reports it as failed;
--   * a proof of payment (no foreign key, `sql/913`) and the images named inside
--     the store settings are purged while commerce still shows them.
--
-- commerce owns ONE function that names its ten places. The function of `sql/870`
-- is re-issued with its own body plus one line that asks it. The worker's DELETE
-- floor and the job both call that function, so they need no change, and a
-- referenced row never takes a slot of a purge batch.
--
-- The store settings are one row per tenant, so searching that document for the id
-- is cheap enough for the per-row floor.
--
-- `awcms_worker` and `awcms_app` already read all ten tables (`sql/903`, 908, 912,
-- 915, 939, 993). A later upstream re-issue of the function would drop the added
-- line; `tests/media-registry-reference-catalogue.test.ts` then fails.

-- The one reference column without an index.
CREATE INDEX IF NOT EXISTS awcms_commerce_payment_confirmations_proof_media_idx
  ON awcms_commerce_payment_confirmations (tenant_id, proof_media_object_id)
  WHERE proof_media_object_id IS NOT NULL;

CREATE OR REPLACE FUNCTION awcms_commerce_media_object_is_referenced(
  p_tenant_id uuid,
  p_media_object_id uuid
)
RETURNS boolean
LANGUAGE sql
STABLE
SET search_path = public, pg_temp
AS $function$
  SELECT EXISTS (
           SELECT 1 FROM awcms_commerce_products r
           WHERE r.tenant_id = p_tenant_id
             AND r.size_chart_media_id = p_media_object_id)
      OR EXISTS (
           SELECT 1 FROM awcms_commerce_product_images r
           WHERE r.tenant_id = p_tenant_id
             AND r.media_object_id = p_media_object_id)
      OR EXISTS (
           SELECT 1 FROM awcms_commerce_product_variants r
           WHERE r.tenant_id = p_tenant_id
             AND r.image_media_object_id = p_media_object_id)
      OR EXISTS (
           SELECT 1 FROM awcms_commerce_sliders r
           WHERE r.tenant_id = p_tenant_id
             AND r.media_object_id = p_media_object_id)
      OR EXISTS (
           SELECT 1 FROM awcms_commerce_testimonials r
           WHERE r.tenant_id = p_tenant_id
             AND r.avatar_media_object_id = p_media_object_id)
      OR EXISTS (
           SELECT 1 FROM awcms_commerce_popups r
           WHERE r.tenant_id = p_tenant_id
             AND r.media_object_id = p_media_object_id)
      OR EXISTS (
           SELECT 1 FROM awcms_commerce_protected_media_links r
           WHERE r.tenant_id = p_tenant_id
             AND r.media_object_id = p_media_object_id)
      OR EXISTS (
           SELECT 1 FROM awcms_commerce_expenses r
           WHERE r.tenant_id = p_tenant_id
             AND r.receipt_media_object_id = p_media_object_id)
      OR EXISTS (
           SELECT 1 FROM awcms_commerce_payment_confirmations r
           WHERE r.tenant_id = p_tenant_id
             AND r.proof_media_object_id = p_media_object_id)
      OR EXISTS (
           SELECT 1 FROM awcms_commerce_store_settings r
           WHERE r.tenant_id = p_tenant_id
             AND strpos(lower(r.settings::text), p_media_object_id::text) > 0)
$function$;

COMMENT ON FUNCTION awcms_commerce_media_object_is_referenced(uuid, uuid) IS
  'True when commerce of this tenant points at the media object: nine uuid columns and the store settings document. SECURITY INVOKER. Called by awcms_media_object_has_column_reference, so by the media registry purge and the awcms_worker DELETE floor. Pinned by security:readiness; a new commerce reference must be added here.';

REVOKE ALL ON FUNCTION awcms_commerce_media_object_is_referenced(uuid, uuid)
  FROM PUBLIC;
GRANT EXECUTE ON FUNCTION awcms_commerce_media_object_is_referenced(uuid, uuid)
  TO awcms_worker, awcms_app;

-- The body of `sql/870`, unchanged, plus its last line.
CREATE OR REPLACE FUNCTION awcms_media_object_has_column_reference(
  p_tenant_id uuid,
  p_media_object_id uuid
)
RETURNS boolean
LANGUAGE sql
STABLE
SET search_path = public, pg_temp
AS $function$
  SELECT EXISTS (
           SELECT 1 FROM awcms_news_portal_ad_placements r
           WHERE r.tenant_id = p_tenant_id
             AND r.media_object_id = p_media_object_id)
      OR EXISTS (
           SELECT 1 FROM awcms_blog_posts r
           WHERE r.tenant_id = p_tenant_id
             AND (r.featured_media_id = p_media_object_id
                  OR r.seo_image_media_id = p_media_object_id))
      OR EXISTS (
           SELECT 1 FROM awcms_blog_pages r
           WHERE r.tenant_id = p_tenant_id
             AND r.featured_media_id = p_media_object_id)
      OR EXISTS (
           SELECT 1 FROM awcms_blog_institutions r
           WHERE r.tenant_id = p_tenant_id
             AND r.logo_media_id = p_media_object_id)
      OR EXISTS (
           SELECT 1 FROM awcms_seo_tenant_settings r
           WHERE r.tenant_id = p_tenant_id
             AND (r.default_social_media_id = p_media_object_id
                  OR r.feed_logo_media_id = p_media_object_id
                  OR r.organization_logo_media_id = p_media_object_id))
      OR EXISTS (
           SELECT 1 FROM awcms_site_profile r
           WHERE r.tenant_id = p_tenant_id
             AND (r.logo_media_id = p_media_object_id
                  OR r.favicon_media_id = p_media_object_id))
      OR EXISTS (
           SELECT 1 FROM awcms_social_publications r
           WHERE r.tenant_id = p_tenant_id
             AND r.media_object_id = p_media_object_id)
      OR awcms_commerce_media_object_is_referenced(p_tenant_id, p_media_object_id)
$function$;
