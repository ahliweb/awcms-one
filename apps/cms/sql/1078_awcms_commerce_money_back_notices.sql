-- Issue #712 (ADR-0071) - the mark a payment provider's report of returned
-- money puts on an order, and what a person decided about it.
--
-- ## Why this table exists
--
-- A refund made in the provider's own dashboard, a chargeback, or a payment that
-- was canceled after it was recorded here, moves money without this system. The
-- provider reports it, and the report moves nothing here: the order, its
-- payments, its points and its commissions stay as they are, and a person
-- decides (owner decisions of 23 and 24 December 2026). This table is the "a
-- person has to look" of those decisions, and afterwards the record of who
-- looked, when and why the mark was closed.
--
-- `awcms_commerce_payment_events` cannot hold it: a row there is one delivery
-- (the same refund is delivered again, delivered once more when the bank
-- confirms it, and found by a status check that delivers nothing), it is
-- append-only, and its payload is never read.
--
-- ## Shape
--
-- One row per thing a person has to know, decided by
-- `src/modules/commerce/domain/money-back-notice.ts`:
--   - `kind`: a `refund` or `chargeback` covers the whole payment, the
--     `partial_` kinds a part of it. A `cancellation` is a payment the provider
--     canceled or denied after it was recorded here.
--   - `reported_total`: everything that went back so far according to the
--     provider, so a second partial refund is a row of its own with a larger
--     total. NULL when the provider named no amount.
--   - `reported_via`: `webhook` (a verified notice) or `status_check` (this
--     system asked).
--   - `reviewed_at`, `reviewed_by_tenant_user_id`, `review_note`: written once
--     and together. The note is the person's own text and stays here; the audit
--     event names the person and the order only. The staff id is a plain stamp,
--     not a foreign key: the record outlives the account (`sql/931`'s reasoning).
--
-- The provider's free-text `reason` is not stored: it may name the shopper.
--
-- ## What may change
--
-- An open row accepts two writes: an amount where there was none, and the
-- review. A reviewed row is final. An open row is never deleted by anyone;
-- `awcms_app` deletes none, and the retention worker only a reviewed one, once
-- its `reviewed_at` is past the retention window.

CREATE TABLE IF NOT EXISTS awcms_commerce_money_back_notices (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  tenant_id uuid NOT NULL REFERENCES awcms_tenants (id),
  order_id uuid NOT NULL,
  provider text NOT NULL,
  provider_ref text NOT NULL,
  kind text NOT NULL,
  reported_total numeric(14, 2),
  reported_via text NOT NULL,
  reported_at timestamptz NOT NULL DEFAULT now(),
  reviewed_at timestamptz,
  reviewed_by_tenant_user_id uuid,
  review_note text,
  CONSTRAINT awcms_commerce_money_back_notices_order_fk
    FOREIGN KEY (tenant_id, order_id)
    REFERENCES awcms_commerce_orders (tenant_id, id),
  CONSTRAINT awcms_commerce_money_back_notices_provider_check
    CHECK (provider IN ('midtrans', 'log')),
  CONSTRAINT awcms_commerce_money_back_notices_kind_check
    CHECK (kind IN ('refund', 'partial_refund', 'chargeback', 'partial_chargeback', 'cancellation')),
  CONSTRAINT awcms_commerce_money_back_notices_total_check
    CHECK (reported_total IS NULL OR reported_total > 0),
  CONSTRAINT awcms_commerce_money_back_notices_via_check
    CHECK (reported_via IN ('webhook', 'status_check')),
  -- A review is a person, a moment and a reason, or nothing.
  CONSTRAINT awcms_commerce_money_back_notices_review_check
    CHECK (
      (reviewed_at IS NULL) = (reviewed_by_tenant_user_id IS NULL)
      AND (reviewed_at IS NULL) = (review_note IS NULL)
    ),
  CONSTRAINT awcms_commerce_money_back_notices_note_check
    CHECK (review_note IS NULL
           OR (char_length(review_note) <= 500 AND char_length(btrim(review_note)) > 0)),
  -- The floor under the rule "one report, one row". Two rows without an amount
  -- would be the same report as well, hence NULLS NOT DISTINCT.
  CONSTRAINT awcms_commerce_money_back_notices_report_key
    UNIQUE NULLS NOT DISTINCT (tenant_id, provider, provider_ref, kind, reported_total)
);

-- The order screen, the order list's own count per order, and the foreign key.
CREATE INDEX IF NOT EXISTS awcms_commerce_money_back_notices_order_idx
  ON awcms_commerce_money_back_notices (tenant_id, order_id);

-- "How many orders wait for a person" (reviewed_at IS NULL) and the retention
-- purge (reviewed_at older than the window).
CREATE INDEX IF NOT EXISTS awcms_commerce_money_back_notices_reviewed_idx
  ON awcms_commerce_money_back_notices (tenant_id, reviewed_at);

ALTER TABLE awcms_commerce_money_back_notices ENABLE ROW LEVEL SECURITY;
ALTER TABLE awcms_commerce_money_back_notices FORCE ROW LEVEL SECURITY;
CREATE POLICY awcms_commerce_money_back_notices_tenant_isolation
  ON awcms_commerce_money_back_notices
  USING (tenant_id = current_setting('app.current_tenant_id')::uuid);

CREATE OR REPLACE FUNCTION awcms_commerce_money_back_notices_guard()
RETURNS trigger
LANGUAGE plpgsql
SET search_path = pg_catalog, public, pg_temp
AS $awcms_commerce_money_back_notices_guard$
BEGIN
  IF TG_OP = 'DELETE' THEN
    IF OLD.reviewed_at IS NULL THEN
      RAISE EXCEPTION
        'awcms_commerce_money_back_notices: a mark nobody has reviewed is never deleted (Issue #712)'
        USING ERRCODE = 'restrict_violation';
    END IF;
    RETURN OLD;
  END IF;

  IF OLD.reviewed_at IS NOT NULL THEN
    RAISE EXCEPTION
      'awcms_commerce_money_back_notices: a reviewed mark is final (Issue #712)'
      USING ERRCODE = 'restrict_violation';
  END IF;

  IF NEW.id IS DISTINCT FROM OLD.id
     OR NEW.tenant_id IS DISTINCT FROM OLD.tenant_id
     OR NEW.order_id IS DISTINCT FROM OLD.order_id
     OR NEW.provider IS DISTINCT FROM OLD.provider
     OR NEW.provider_ref IS DISTINCT FROM OLD.provider_ref
     OR NEW.kind IS DISTINCT FROM OLD.kind
     OR NEW.reported_via IS DISTINCT FROM OLD.reported_via
     OR NEW.reported_at IS DISTINCT FROM OLD.reported_at
     OR (OLD.reported_total IS NOT NULL
         AND NEW.reported_total IS DISTINCT FROM OLD.reported_total) THEN
    RAISE EXCEPTION
      'awcms_commerce_money_back_notices: what the provider reported never changes (Issue #712)'
      USING ERRCODE = 'restrict_violation';
  END IF;

  RETURN NEW;
END;
$awcms_commerce_money_back_notices_guard$;

DROP TRIGGER IF EXISTS awcms_commerce_money_back_notices_guard
  ON awcms_commerce_money_back_notices;
CREATE TRIGGER awcms_commerce_money_back_notices_guard
  BEFORE UPDATE OR DELETE ON awcms_commerce_money_back_notices
  FOR EACH ROW EXECUTE FUNCTION awcms_commerce_money_back_notices_guard();

COMMENT ON TABLE awcms_commerce_money_back_notices IS
  'Issue #712 (ADR-0071) - money a payment provider reports as returned, waiting for a person to decide, and the closed marks. Moves no money and no order status.';
COMMENT ON COLUMN awcms_commerce_money_back_notices.reported_total IS
  'Everything that went back so far according to the provider; NULL when it named no amount.';

REVOKE DELETE, TRUNCATE ON awcms_commerce_money_back_notices FROM awcms_app;

-- `awcms_worker` runs the retention purge and its dry run. The marks are written
-- by the webhook route and by `commerce:payments:reconcile`, which both run as
-- `awcms_app` (ADR-0067).
GRANT SELECT, DELETE ON awcms_commerce_money_back_notices TO awcms_worker;
