-- Issue #568 (ADR-0059 D2, row "Payment status and refund") - a gateway
-- session's status only ever moves forward.
--
-- `applyVerifiedWebhookEvent` wrote the provider's reported status onto the
-- session row unconditionally (`application/payment-webhook-intake.ts`), so a
-- `pending` callback that overtook the `paid` one on the way - a provider
-- retry, a reordered delivery - demoted a settled session back to `pending`.
-- No money moved, because the payment-allocation ledger is idempotent on
-- `source_key`; what broke is what the row CLAIMS. A `pending` row is LIVE:
-- `fetchLiveSession` then refused the next balance session of a down-payment
-- order with `session_in_progress`, the reconcile job re-polled a payment the
-- provider had already settled, and the next tick past `expires_at` would have
-- written `expired` over `paid`.
--
-- The rule, as a rank over this table's own status CHECK (`sql/926`):
--
--   created (0) -> pending (1) -> expired | failed (2) -> paid (3) -> refunded (4)
--
-- A write to the SAME status is allowed: the webhook replay guard is keyed on
-- `(tenant_id, provider, event_key)`, not on the status, so a redelivery under
-- a new event key legitimately re-writes `paid` over `paid`, and so does a
-- `last_checked_at` refresh. Anything else must reach a STRICTLY HIGHER rank.
-- That also refuses the lateral `expired` <-> `failed` rewrite: both are facts
-- already recorded, and swapping one for the other only loses which happened.
--
-- `expired -> paid` and `failed -> paid` are deliberately ALLOWED. The provider
-- captured the money after this deployment had given up; the ledger records it
-- as a late leg (`application/payment-allocation-directory.ts`'s `:late` key)
-- and the session row must say `paid` for whoever reconciles it.
-- `paid -> refunded` is the one exit from `paid`.
--
-- ## Why a SECOND trigger function, not a re-issue of sql/1025's
--
-- `awcms_commerce_payment_gateway_sessions_guard()` (sql/1025) freezes the
-- session identity and the deposit columns, and `sql/1040` later pinned its
-- `search_path` with `ALTER FUNCTION`. A `CREATE OR REPLACE` of that function
-- here would replace the WHOLE definition, `SET` clauses included. On a FRESH
-- database sql/1040 runs after this file and re-applies the pin; on a database
-- already migrated past sql/1070 this file runs LAST and the pin would be
-- dropped for good - and neither gate would see it, because
-- `db:function-search-path:check` folds the files in migration order (see that
-- script's own "cumulative trap" note) and
-- `tests/integration/function-search-path.integration.test.ts` reads
-- `pg_proc.proconfig` on a database migrated from `001`. A separate function
-- with its own pin cannot lose sql/1025's rule or sql/1040's pin, and two
-- BEFORE UPDATE triggers on one table each simply RETURN NEW.
--
-- ## Ordering (ADR-0037 D2)
--
-- `1026` is a gap number inside the continuation band, so it may depend only on
-- objects created by LOWER-numbered files. It touches
-- `awcms_commerce_payment_gateway_sessions` (sql/926) and nothing else; it
-- neither reads nor writes the deposit columns of sql/1025. No migration from
-- `1027` upward writes a session status, so a fresh database - which applies
-- this file in its lexical place, before them - is unaffected by the order.
--
-- The application refuses the same transitions first, without raising
-- (`domain/payment-session-status.ts`, turned into the predicate of
-- `updateGatewaySessionStatus`'s own UPDATE). This trigger is the floor under
-- it: a future writer, a bug, or an operator at a query console cannot demote a
-- settled session.

CREATE OR REPLACE FUNCTION awcms_commerce_payment_gateway_sessions_status_guard()
RETURNS trigger
LANGUAGE plpgsql
SET search_path = pg_catalog, public, pg_temp
AS $awcms_commerce_payment_gateway_sessions_status_guard$
DECLARE
  old_rank integer;
  new_rank integer;
BEGIN
  IF NEW.status IS NOT DISTINCT FROM OLD.status THEN
    RETURN NEW;
  END IF;

  old_rank := CASE OLD.status
    WHEN 'created' THEN 0
    WHEN 'pending' THEN 1
    WHEN 'expired' THEN 2
    WHEN 'failed' THEN 2
    WHEN 'paid' THEN 3
    WHEN 'refunded' THEN 4
  END;

  new_rank := CASE NEW.status
    WHEN 'created' THEN 0
    WHEN 'pending' THEN 1
    WHEN 'expired' THEN 2
    WHEN 'failed' THEN 2
    WHEN 'paid' THEN 3
    WHEN 'refunded' THEN 4
  END;

  -- A status outside sql/926's CHECK cannot normally reach here (the CHECK
  -- fires first), so an unranked value means that CHECK was widened without
  -- widening this guard: refuse, rather than let it through unjudged. The
  -- equal-rank case is already past the early return above, so `<=` is what
  -- refuses both a move backwards and the lateral expired <-> failed rewrite.
  IF old_rank IS NULL OR new_rank IS NULL OR new_rank <= old_rank THEN
    RAISE EXCEPTION
      'awcms_commerce_payment_gateway_sessions row % cannot move from status % to %: a session status only moves forward (created -> pending -> expired|failed -> paid -> refunded)',
      OLD.id, OLD.status, NEW.status
      USING ERRCODE = 'restrict_violation';
  END IF;

  RETURN NEW;
END;
$awcms_commerce_payment_gateway_sessions_status_guard$;

COMMENT ON FUNCTION awcms_commerce_payment_gateway_sessions_status_guard() IS
  'Issue #568 - refuses any UPDATE that moves awcms_commerce_payment_gateway_sessions.status to a rank that is not strictly higher than the one it holds (the same status is allowed). created < pending < expired|failed < paid < refunded, with expired and failed sharing a rank so neither is rewritten as the other. The database floor under domain/payment-session-status.ts.';

DROP TRIGGER IF EXISTS awcms_commerce_payment_gateway_sessions_status_forward
  ON awcms_commerce_payment_gateway_sessions;
CREATE TRIGGER awcms_commerce_payment_gateway_sessions_status_forward
  BEFORE UPDATE ON awcms_commerce_payment_gateway_sessions
  FOR EACH ROW
  EXECUTE FUNCTION awcms_commerce_payment_gateway_sessions_status_guard();
