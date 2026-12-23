/**
 * Issue #567 — what a gateway session past its own `expires_at` deserves,
 * decided from one last look at the provider.
 *
 * The reconcile job used to expire such a session, and the order with it,
 * without asking the provider at all. Issue #113 said so in as many words
 * ("expire sessions whose expires_at has passed regardless of fetchStatus
 * result"), and that rule loses money in exactly the case the job exists for:
 * the shopper paid in the last minute and the webhook that would have settled
 * it was the one that got lost. Expiry DESTROYS state — the session row, and
 * the order through `expireOrderBySystem` — and nothing looks at that session
 * again, because `listExpiredGatewaySessions` only ever matches
 * `created`/`pending`. So the provider is asked first.
 *
 * ADR-0059 D2, row "Payment status and refund", is the rule, verbatim:
 *
 * > An unknown outcome is settled by reconciliation (`fetchStatus`, a verified
 * > webhook) or by a human, never by sending the same money to a different
 * > provider. No automatic retry on another provider, ever.
 *
 * and the same decision's row "Inbound webhooks", also verbatim:
 *
 * > A missing webhook is made up by the reconcile job, not by trusting an
 * > unsigned callback or another provider.
 *
 * The consequence for a probe that got no usable answer — a timeout, a non-2xx,
 * an unreadable body — is that the outcome is UNKNOWN, and unknown is not
 * `expired`. Owner decision of 1 December 2026: the SESSION is still expired,
 * because a hosted-checkout page past its own expiry is dead and leaving it
 * `pending` would keep the order's one live-session slot occupied for ever,
 * but the ORDER is left `pending_payment` — the money claim is not destroyed
 * on the strength of a question nobody answered. The order can obtain a new
 * session, its own expiry job (`listExpirableOrderIds`) still reaches it on
 * its own `expires_at`, and if the provider does turn out to have captured the
 * money, issue #568's forward-only rule still admits `expired -> paid`, so a
 * late webhook or a later poll lands on the ledger.
 *
 * A probe that was never SENT, because the adapter's circuit breaker is open, is
 * a different case (Issue #683, awcms-one ADR-0067 D4). The rule above is about a
 * provider that had its turn and stayed silent; here nobody asked. During an
 * outage the breaker opens after a few failed calls, and every other session of
 * the run would be given up unasked. So nothing is decided: the next run asks.
 *
 * Pure: no I/O. `application/payment-reconcile.ts` performs the probe (with no
 * transaction open, ADR-0006/0010/ADR-0017 D1) and carries out what this
 * decides.
 */
import type { PaymentGatewayFetchedStatus } from "./payment-gateway-provider";

/** What one last `fetchStatus` call before expiry came back with. */
export type ExpiryProbe =
  | { kind: "answered"; status: PaymentGatewayFetchedStatus }
  /** The question was sent and got no usable answer: timeout, non-2xx, unreadable body. The outcome is UNKNOWN. */
  | { kind: "unreachable" }
  /** The question was never sent, because the circuit breaker is open (Issue #683). */
  | { kind: "not_sent" };

export type ExpiryDecision =
  /**
   * The provider reports a terminal fact of its own. It goes through the SAME
   * path a webhook or a step-2 poll would take (`applyFetchedStatus`), so the
   * ledger and the order see one status-mapped outcome however it was learned.
   */
  | { kind: "apply"; status: "paid" | "failed" | "refunded" }
  /**
   * The provider agrees nothing was paid (`pending` at the moment it expired,
   * or `expired` at the provider too). This is the pre-#567 behaviour, and the
   * only case in which the ORDER is expired as well.
   */
  | { kind: "expire_session_and_order" }
  /** Unknown. The dead payment page is retired; the money claim is not. */
  | { kind: "expire_session_only" }
  /** Nobody asked yet. Session and order stay as they are, and the next run asks. */
  | { kind: "defer" };

export function decideExpiry(probe: ExpiryProbe): ExpiryDecision {
  if (probe.kind === "not_sent") return { kind: "defer" };
  if (probe.kind === "unreachable") return { kind: "expire_session_only" };

  switch (probe.status) {
    case "paid":
    case "failed":
    case "refunded":
      return { kind: "apply", status: probe.status };
    case "pending":
    case "expired":
      return { kind: "expire_session_and_order" };
    case "unknown_reference":
      // Issue #569. This is a CONFIRMATION, not an unknown: the provider
      // answered, and what it said is that it has no transaction under this
      // reference at all. Nobody can have paid a transaction the provider
      // never held, so there is no money claim to protect and the order is
      // expired along with the session, exactly as for a provider-confirmed
      // `pending`. (A reference lost between create and acknowledgement is the
      // other half of this story: it never reached a session row, so it never
      // reaches this function - `payment-gateway-directory.ts`'s probe loop.)
      return { kind: "expire_session_and_order" };
  }
}
