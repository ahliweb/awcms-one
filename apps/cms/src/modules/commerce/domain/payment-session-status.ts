/**
 * Issue #568 (ADR-0059 D2, row "Payment status and refund") - a gateway
 * session's status only ever moves forward.
 *
 * `applyVerifiedWebhookEvent` wrote the provider's reported status onto the
 * session row unconditionally (`application/payment-webhook-intake.ts`), so a
 * `pending` callback that overtook the `paid` one on the way - a provider
 * retry, a reordered delivery - demoted a settled session back to `pending`.
 * No money moved, because the payment-allocation ledger is idempotent on
 * `source_key`; what broke is what the row CLAIMS. A `pending` row is LIVE:
 * `fetchLiveSession` then refused the next balance session of a down-payment
 * order with `session_in_progress`, the reconcile job re-polled a payment the
 * provider had already settled, and the next tick past `expires_at` would have
 * written `expired` over `paid`.
 *
 * The rule, as a rank over `sql/926`'s own status CHECK:
 *
 *   created (0) -> pending (1) -> expired | failed (2) -> paid (3) -> refunded (4)
 *
 * A write to the SAME status is always allowed: the webhook replay guard is
 * keyed on `(tenant_id, provider, event_key)`, not on the status, so a
 * redelivery under a new event key legitimately re-writes `paid` over `paid`,
 * and so does a `last_checked_at` refresh. Anything else must reach a STRICTLY
 * HIGHER rank. That also refuses the lateral `expired` <-> `failed` rewrite:
 * both are facts already recorded, and swapping one for the other only loses
 * which one happened.
 *
 * `expired -> paid` and `failed -> paid` are deliberately ALLOWED. The provider
 * captured the money after this deployment had given up; the ledger records it
 * as a late leg (`application/payment-allocation-directory.ts`'s `:late` key)
 * and the session row must say `paid` for whoever reconciles it.
 * `paid -> refunded` is the one exit from `paid`.
 *
 * Pure: no I/O, no database. `sql/1026` carries the same table as a BEFORE
 * UPDATE trigger - the floor under this - and
 * `application/payment-gateway-directory.ts`'s `updateGatewaySessionStatus`
 * turns `gatewaySessionStatusesThatMayMoveTo` into the predicate of its own
 * `UPDATE`, so a refused transition is a zero-row write rather than an error.
 */

/** Every value `sql/926`'s `..._status_check` admits, in rank order. */
export const GATEWAY_SESSION_STATUSES = [
  "created",
  "pending",
  "expired",
  "failed",
  "paid",
  "refunded"
] as const;

export type GatewaySessionStatus = (typeof GATEWAY_SESSION_STATUSES)[number];

/**
 * How much a row holding this status CLAIMS. `expired` and `failed` share a
 * rank on purpose: both are terminal non-payments, so neither may be rewritten
 * as the other.
 */
const RANK: Readonly<Record<GatewaySessionStatus, number>> = {
  created: 0,
  pending: 1,
  expired: 2,
  failed: 2,
  paid: 3,
  refunded: 4
};

export function isGatewaySessionStatus(
  value: string
): value is GatewaySessionStatus {
  return Object.hasOwn(RANK, value);
}

/**
 * Whether a session row holding `from` may be written to `to`. An unknown
 * status on either side is refused rather than guessed: `sql/926`'s CHECK is
 * the closed vocabulary, and a value outside it reaching here means that CHECK
 * was widened without widening this table.
 */
export function canMoveGatewaySessionStatus(from: string, to: string): boolean {
  if (!isGatewaySessionStatus(from) || !isGatewaySessionStatus(to)) {
    return false;
  }
  return to === from || RANK[to] > RANK[from];
}

/**
 * Every status a row may hold for a write to `to` to be allowed - the `WHERE
 * status = ANY (...)` predicate of `updateGatewaySessionStatus`. Evaluating the
 * rule as a predicate INSIDE the statement, rather than reading the status
 * first and then writing, is what makes a webhook racing the reconcile tick
 * safe: neither can read a stale status and then write over the winner's.
 */
export function gatewaySessionStatusesThatMayMoveTo(
  to: GatewaySessionStatus
): GatewaySessionStatus[] {
  return GATEWAY_SESSION_STATUSES.filter((from) =>
    canMoveGatewaySessionStatus(from, to)
  );
}
