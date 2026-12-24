/**
 * `PaymentGatewayProvider` port (Issue #110, contract #106's D3) — modelled
 * exactly on `ShippingRateProvider` (`shipping-rate-provider.ts`): a plain
 * interface with no I/O of its own, implemented by
 * `infrastructure/midtrans-provider.ts` (the real adapter) and
 * `infrastructure/log-payment-gateway-provider.ts` (the deterministic
 * dev/CI adapter), and never called from inside an open DB transaction
 * (ADR-0006/0010, ADR-0017 D1) — `application/payment-gateway-directory.ts`
 * is the one place that calls it.
 *
 * `verifyWebhook` is part of the D3 contract but has no caller in this
 * issue — the webhook INTAKE route is #113's own scope. It is implemented by
 * both adapters here so the port stays whole for that later issue to build
 * against, exactly as `#106`'s contract already documents it.
 */

import type { MoneyBackReport } from "./money-back-notice";
import type { PaymentCancellation } from "./payment-cancellation";

export type PaymentGatewayStatus =
  "pending" | "paid" | "expired" | "failed" | "refunded";

export type PaymentGatewayCreateSessionInput = {
  /** The order's own human-facing code (`awcms_commerce_orders.order_code`). */
  orderCode: string;
  /**
   * Which attempt this is for the order (1 for the first session, 2 for a
   * second after the first expired, …) — folded into the provider-facing
   * `order_id` (`${orderCode}-${attempt}`) so a provider `order_id` is
   * unique per ATTEMPT, never reused even for the same order.
   */
  attempt: number;
  /** Decimal string, e.g. `"150000.00"` — the order's own `total`. */
  grossAmount: string;
  customerName: string;
  customerPhone: string;
  customerEmail: string | null;
};

export type PaymentGatewaySessionResult = {
  /** What this deployment stores as `awcms_commerce_payment_gateway_sessions.provider_ref` — unique per (provider, providerRef). */
  providerRef: string;
  redirectUrl: string;
  expiresAt: Date;
};

/**
 * Issue #569 — what `fetchStatus` may answer, a SUPERSET of the
 * session/webhook vocabulary above.
 *
 * `unknown_reference` means the provider has no transaction under that
 * reference AT ALL — not that it is unpaid, and not that the provider could
 * not be reached (that is still a thrown
 * `PaymentGatewayProviderCallFailedError`). Before this issue the three were
 * indistinguishable: the Midtrans adapter mapped an absent
 * `transaction_status` through `mapMidtransStatus`'s `default`, so a reference
 * the provider had never seen reported `pending`, exactly like one it was
 * holding unpaid — and on the other wire shape it threw and counted a circuit-
 * breaker failure, so five ordinary checkouts would have opened the breaker.
 *
 * It is deliberately NOT a member of `PaymentGatewayStatus`: that union is the
 * gateway SESSION's own vocabulary (`sql/926`'s status CHECK) and the webhook's,
 * and "the provider never heard of this" is not a state a session row can hold.
 * Widening only the FETCH result is also what makes the compiler useful here —
 * every site that funnels a fetched status into a session or order decision has
 * to say what it does with the new value, while the dozens of places that merely
 * CONSTRUCT a `{ status, raw }` pair keep compiling unchanged.
 */
export type PaymentGatewayFetchedStatus =
  PaymentGatewayStatus | "unknown_reference";

export type PaymentGatewayStatusResult = {
  status: PaymentGatewayFetchedStatus;
  /** Issue #712 — present when the provider says money of this payment went back. */
  moneyBack?: MoneyBackReport;
  /** Issue #712 — present when the provider canceled or denied the transaction. */
  cancellation?: PaymentCancellation;
  /** The provider's own raw response — stored as `raw_status` for operator debugging. Of the stored copy only the number and the cancellation of the transaction are ever read back (Issue #712). */
  raw: unknown;
};

export type PaymentGatewayWebhookInput = {
  orderId: string;
  statusCode: string;
  grossAmount: string;
  transactionStatus: string;
  fraudStatus: string | null;
  signatureKey: string;
  /** Issue #712 — present when the notice says money of this payment went back. */
  moneyBack?: MoneyBackReport;
  /** Issue #712 — present when the notice says the transaction was canceled or denied. */
  cancellation?: PaymentCancellation;
};

export type PaymentGatewayWebhookResult = {
  ok: boolean;
  /**
   * What makes a notice a repeat of an earlier one: the webhook intake drops a
   * notice whose key it has on record. Two notices that say something different
   * need two keys, also when the provider gives both the same code.
   */
  eventKey: string;
  providerRef: string;
  status: PaymentGatewayStatus;
  /** Issue #712 — present when the notice says money of this payment went back. */
  moneyBack?: MoneyBackReport;
  /**
   * Issue #712 — present when the notice says the transaction was canceled or
   * denied. The intake alone knows whether that transaction is the payment on
   * record here. If it is, this `eventKey` takes the place of the one above,
   * which an earlier attempt may have used up.
   */
  cancellation?: PaymentCancellation & { eventKey: string };
};

/**
 * Issue #287 (ADR-0033) - return money to the payer along the original
 * payment. `refundKey` is the idempotency key sent to the provider: the SAME
 * key for every attempt of one refund leg (the refund row's id), so a retry
 * after a timeout or a crash can never refund twice.
 */
export type PaymentGatewayRefundInput = {
  /** The provider-facing order id of the payment being refunded (`awcms_commerce_payment_allocations.provider_reference`). */
  providerRef: string;
  /** Decimal string, e.g. `"25000.00"`. */
  amount: string;
  refundKey: string;
  /** Short, non-personal reason text for the provider's own records. */
  reason: string;
};

export type PaymentGatewayRefundResult = {
  /**
   * `succeeded`: the provider confirms the money is going back (or already
   * went). `pending`: accepted, will settle later - the leg stays
   * `processing` and a retry asks again. `failed`: refused.
   */
  status: "succeeded" | "pending" | "failed";
  providerRefundId: string | null;
  /** A short machine code for `failed` (never a raw provider message). */
  failureCode: string | null;
  raw: unknown;
};

/**
 * Issue #683 — the adapter did not make the call, so NOTHING reached the
 * provider: its circuit breaker is open. This is the outcome `not_sent` of
 * `src/lib/integration/provider-outcome.ts`. Every other thrown error may have
 * been sent, and possibly answered, so a caller that is about to give something
 * up because the provider was silent has to tell the two apart: a question
 * nobody asked is not a question nobody answered.
 */
export class PaymentGatewayCallNotSentError extends Error {
  constructor(message: string) {
    super(message);
    this.name = "PaymentGatewayCallNotSentError";
  }
}

export interface PaymentGatewayProvider {
  createSession(
    input: PaymentGatewayCreateSessionInput
  ): Promise<PaymentGatewaySessionResult>;
  fetchStatus(providerRef: string): Promise<PaymentGatewayStatusResult>;
  /**
   * Issue #569 — the reference this adapter WOULD use for
   * `(orderCode, attempt)`, when that is decidable before the call. Pure: no
   * I/O, no side effect, and it never reserves anything at the provider.
   *
   * It exists because `createSession` returns nothing when it fails, so a
   * deployment that loses the acknowledgement of a successful create does not
   * learn which reference the provider is now holding. The attempt number is
   * derived from STORED session rows, so it does not advance either, and a
   * provider that refuses a repeated order id then refuses every retry for
   * ever — the order can never obtain a session again
   * (`application/payment-gateway-directory.ts`'s probe loop, test "A2c").
   * Knowing the reference in advance is what lets that loop ask `fetchStatus`
   * whether the provider already holds it, and step past the ones it does.
   *
   * OPTIONAL, and `null` is a first-class answer, because an adapter whose
   * reference is not a pure function of `(orderCode, attempt)` cannot
   * implement it — the `log` adapter folds the creation timestamp into its
   * own. That is not a gap: such an adapter mints a reference the provider has
   * never seen on every call, so its create can never be refused as a
   * duplicate and it never has the defect this method exists to fix. An
   * adapter that returns `null`, or omits the method, keeps exactly the
   * behaviour it had before this issue.
   */
  referenceFor?(orderCode: string, attempt: number): string | null;
  verifyWebhook(
    input: PaymentGatewayWebhookInput
  ): Promise<PaymentGatewayWebhookResult>;
  /**
   * Optional (Issue #287): an adapter that cannot refund simply omits it, and
   * the refund leg is settled through the offline path by an operator holding
   * `commerce.refunds_offline.approve`. Called ONLY with no database
   * transaction open (`application/refund-execution.ts`).
   */
  refund?(
    input: PaymentGatewayRefundInput
  ): Promise<PaymentGatewayRefundResult>;
}
