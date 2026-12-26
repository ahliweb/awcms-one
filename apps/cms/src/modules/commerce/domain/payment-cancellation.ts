/**
 * A transaction that the payment provider canceled or denied (Issue #712,
 * ADR-0071). Pure - no I/O.
 *
 * Usually it means that nothing was paid: the session ends, and the order
 * expires or waits for another attempt. It means that money went back when the
 * canceled transaction is the payment that is on record here. One payment page
 * takes several attempts under one reference, each with a number of its own at
 * the provider, so the number decides: a card that was denied before another one
 * paid must not touch the payment.
 */
import type { MoneyBackReport } from "./money-back-notice";

export type PaymentCancellation = {
  /** The provider's number of the canceled transaction; `null` when it named none. */
  transactionId: string | null;
  /** What it says about the money if that transaction is the payment on record. */
  report: MoneyBackReport;
};

/** The payment of a session is on record here. Money can only go back after it came in. */
export function paymentIsRecorded(sessionStatus: string): boolean {
  return sessionStatus === "paid" || sessionStatus === "refunded";
}

/**
 * A number that is missing on either side counts as the same one: a mark too
 * many costs somebody a look, a missing one is never noticed.
 */
export function cancelsRecordedPayment(
  cancellation: PaymentCancellation,
  recorded: { status: string; transactionId: string | null }
): boolean {
  return (
    paymentIsRecorded(recorded.status) &&
    (cancellation.transactionId === null ||
      recorded.transactionId === null ||
      cancellation.transactionId === recorded.transactionId)
  );
}

/**
 * The other order of arrival: the cancellation came first, and now the older
 * notice of the payment it canceled. A missing number proves nothing here: a
 * denied attempt before a successful one is an ordinary sale.
 */
export function overtookPayment(
  earlier: PaymentCancellation,
  paidTransactionId: string | null
): boolean {
  return (
    earlier.transactionId !== null &&
    earlier.transactionId === paidTransactionId
  );
}
