-- Issue #684 (ADR-0045, ADR-0052): what the booking consumers and the booking
-- segments need to run as `awcms_worker`.
--
-- ## The defect
--
-- `domain-events:dispatch` and `commerce:campaigns:dispatch` connect as
-- `awcms_worker`. Upstream gives that role no privilege on
-- `awcms_booking_reservations` (`sql/388` says why: the table carries the
-- customer reference and the note), so the booking consumers, a campaign aimed
-- at a booking segment and a loyalty program restricted to one all failed with
-- "permission denied". The consumers also lacked the writes on commerce's own
-- tables.
--
-- ## The read: one function, and the table stays closed
--
-- `awcms_commerce_booking_reservation_facts` returns the schedule, the state
-- and the opaque order reference of a reservation. It never returns the customer
-- reference, the note, the party size or a staff member: its owner cannot even
-- read those columns. The design is `sql/388`'s, with the safeguards of
-- `sql/048`:
--
--   1. a dedicated NOLOGIN owner role (`awcms_commerce_booking_reader`) without
--      members, which holds SELECT on the columns below and nothing else;
--   2. no new policy: the owner is subject to the tables' own tenant policy. A
--      tenant argument that is not the session's tenant raises, because an empty
--      answer would read as "no such reservation";
--   3. `SET search_path = public, pg_temp`;
--   4. EXECUTE revoked from PUBLIC. `awcms_worker` and `awcms_app` hold it, so
--      both roles run one and the same statement.
--
-- `p_reservation_ids` names the reservations. NULL means every reservation that
-- an active, live commerce link points to, which is what a segment over all
-- customers reads. By id, the reservation must name a commerce order or have a
-- commerce link: the replacement of a reschedule names its order before the link
-- exists, and a restored reservation can have lost that name but not its link.
-- A reservation that Booking's staff made for no order is absent either way,
-- just like an unknown id and another tenant's id.
--
-- ## The night count
--
-- `nights` is one derived number from a second Booking table: the sum of the
-- nights of the reservation's stay items, 0 for a time slot. The no-show
-- recorder needs it, because a `per_night` policy judges each night by its own
-- start; without it the retained amount would depend on who recorded the
-- no-show. It is a count, not a personal fact. It is computed only when
-- `p_with_nights` is true and is NULL otherwise, so a segment does not pay for
-- it.
--
-- ## The writes: columns, not tables
--
-- Exactly the columns that the consumers' statements write. The order, the
-- order line and the reservation of an existing link stay out of reach, and so
-- does the amount of a commission. A recorded decision cannot be changed.
--
-- Additive and idempotent. Rolling the application back to the release before
-- this one is safe: that code never calls the function.

BEGIN;

-- 1. The owner role.
DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM pg_roles WHERE rolname = 'awcms_commerce_booking_reader'
  ) THEN
    CREATE ROLE awcms_commerce_booking_reader
      NOLOGIN NOSUPERUSER NOBYPASSRLS NOCREATEDB NOCREATEROLE;
  END IF;
END
$$;

GRANT USAGE ON SCHEMA public TO awcms_commerce_booking_reader;

GRANT SELECT (
  id, tenant_id, reservation_no, status, starts_at, ends_at, hold_expires_at,
  external_ref_type, external_ref
) ON awcms_booking_reservations TO awcms_commerce_booking_reader;
GRANT SELECT (tenant_id, reservation_id, granularity, nights)
  ON awcms_booking_reservation_items TO awcms_commerce_booking_reader;
-- Which reservations "every linked one" means.
GRANT SELECT (tenant_id, reservation_id, status, deleted_at)
  ON awcms_commerce_booking_reservation_links TO awcms_commerce_booking_reader;

-- 2. The function.
CREATE OR REPLACE FUNCTION awcms_commerce_booking_reservation_facts(
  p_tenant_id uuid,
  p_reservation_ids uuid[],
  p_with_nights boolean DEFAULT false
)
RETURNS TABLE (
  reservation_id uuid,
  reservation_no text,
  status text,
  starts_at timestamptz,
  ends_at timestamptz,
  hold_expires_at timestamptz,
  external_ref_type text,
  external_ref text,
  nights integer
)
LANGUAGE plpgsql
STABLE
PARALLEL RESTRICTED
SECURITY DEFINER
SET search_path = public, pg_temp
AS $function$
DECLARE
  v_context text := nullif(current_setting('app.current_tenant_id', true), '');
BEGIN
  IF p_tenant_id IS NULL
     OR v_context IS NULL
     OR p_tenant_id IS DISTINCT FROM v_context::uuid THEN
    RAISE EXCEPTION
      'awcms_commerce_booking_reservation_facts: the tenant argument must match the session tenant context'
      USING ERRCODE = '42501';
  END IF;

  -- Two statements, so that each has a plan of its own.
  IF p_reservation_ids IS NULL THEN
    RETURN QUERY
    SELECT r.id, r.reservation_no, r.status, r.starts_at, r.ends_at,
           r.hold_expires_at, r.external_ref_type, r.external_ref,
           CASE WHEN p_with_nights THEN (
             SELECT coalesce(sum(i.nights), 0)::integer
             FROM awcms_booking_reservation_items i
             WHERE i.tenant_id = r.tenant_id AND i.reservation_id = r.id
               AND i.granularity = 'stay'
           ) END
    FROM awcms_booking_reservations r
    WHERE r.tenant_id = p_tenant_id
      AND EXISTS (
        SELECT 1 FROM awcms_commerce_booking_reservation_links l
        WHERE l.tenant_id = r.tenant_id AND l.reservation_id = r.id
          AND l.status = 'active' AND l.deleted_at IS NULL
      );
  ELSE
    RETURN QUERY
    SELECT r.id, r.reservation_no, r.status, r.starts_at, r.ends_at,
           r.hold_expires_at, r.external_ref_type, r.external_ref,
           CASE WHEN p_with_nights THEN (
             SELECT coalesce(sum(i.nights), 0)::integer
             FROM awcms_booking_reservation_items i
             WHERE i.tenant_id = r.tenant_id AND i.reservation_id = r.id
               AND i.granularity = 'stay'
           ) END
    FROM awcms_booking_reservations r
    WHERE r.tenant_id = p_tenant_id AND r.id = ANY (p_reservation_ids)
      AND (
        r.external_ref_type = 'commerce_order'
        OR EXISTS (
          SELECT 1 FROM awcms_commerce_booking_reservation_links l
          WHERE l.tenant_id = r.tenant_id AND l.reservation_id = r.id
        )
      );
  END IF;
END;
$function$;

COMMENT ON FUNCTION awcms_commerce_booking_reservation_facts(uuid, uuid[], boolean) IS
  'Issue #684. The schedule, state and order reference of the session tenant''s Booking reservations that belong to a commerce order: by id, or (ids NULL) every one an active commerce link points to. nights is the sum of the stay items'' nights, computed only when p_with_nights is true. Never returns the customer reference, the note or another personal column. Narrow SECURITY DEFINER with the sql/048 safeguards and a dedicated NOLOGIN memberless owner (awcms_commerce_booking_reader) that holds column SELECT only. The tenant argument must equal the session tenant context. EXECUTE restricted to awcms_app and awcms_worker.';

REVOKE ALL ON FUNCTION awcms_commerce_booking_reservation_facts(uuid, uuid[], boolean)
  FROM PUBLIC;
GRANT EXECUTE ON FUNCTION awcms_commerce_booking_reservation_facts(uuid, uuid[], boolean)
  TO awcms_app, awcms_worker;

ALTER FUNCTION awcms_commerce_booking_reservation_facts(uuid, uuid[], boolean)
  OWNER TO awcms_commerce_booking_reader;

-- 3. The consumers' writes.
GRANT UPDATE (
  status, attention_reason, attention_at, attention_resolved_at, updated_at
) ON awcms_commerce_booking_reservation_links TO awcms_worker;
GRANT INSERT (
  tenant_id, order_id, order_item_id, reservation_id, offering_link_id,
  supersedes_link_id, client_key, request_hash
) ON awcms_commerce_booking_reservation_links TO awcms_worker;
GRANT INSERT (
  tenant_id, order_id, reservation_link_id, trigger_kind, actor_kind,
  actor_tenant_user_id, policy_id, policy_source, hours_before_start,
  refundable_percent, amount_paid, computed_refund, final_refund,
  retained_amount, source_key, client_key, request_hash
) ON awcms_commerce_booking_refund_decisions TO awcms_worker;
GRANT UPDATE (status, voided_at, updated_at)
  ON awcms_commerce_affiliate_commissions TO awcms_worker;

COMMIT;
