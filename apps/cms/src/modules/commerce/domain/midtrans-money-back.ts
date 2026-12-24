/**
 * What a Midtrans body says about money that went back (Issue #712, ADR-0071).
 * Pure - no I/O.
 *
 * The notification and the answer of the status call carry the same fields, so
 * both go through this one reading:
 *
 *   - `transaction_status`: `refund` and `chargeback` cover the whole
 *     transaction, `partial_refund` and `partial_chargeback` a part of it;
 *   - `gross_amount`: the amount of the original payment, also after a refund;
 *   - `refund_amount`: everything refunded so far, and not always there;
 *   - `refunds[]`: one item per refund, and not always there either. Its
 *     `bank_confirmed_at` arrives later, in a second notification;
 *   - `transaction_id`: Midtrans's own number of the one transaction, while
 *     `order_id` is shared by every attempt on one payment page.
 *
 * A canceled transaction is read apart from the refunds: whether money went back
 * depends on what is on record here (`payment-cancellation.ts`).
 *
 * Midtrans's signature covers none of these but `gross_amount`. A part is
 * therefore held against it, and a report opens a mark for a person instead of
 * moving money.
 */
import type { MoneyBackKind, MoneyBackReport } from "./money-back-notice";
import type { PaymentCancellation } from "./payment-cancellation";
import { fromCents, toCents } from "./price-calculation";

const KIND_BY_TRANSACTION_STATUS: Readonly<Record<string, MoneyBackKind>> = {
  refund: "refund",
  partial_refund: "partial_refund",
  chargeback: "chargeback",
  partial_chargeback: "partial_chargeback"
};

const AMOUNT_PATTERN = /^\d{1,12}(\.\d{1,2})?$/;

/** Midtrans sends a UUID. The number becomes part of an event key, so it has to be one that the database can hold. */
const TRANSACTION_ID_PATTERN = /^[\x21-\x7e]{1,100}$/;

/** A positive amount in cents, or `null` for anything else: a missing amount is unknown, not zero. */
function readCents(value: unknown): bigint | null {
  if (typeof value !== "string" || !AMOUNT_PATTERN.test(value)) return null;
  const cents = toCents(value);
  return cents > 0n ? cents : null;
}

function asRecord(value: unknown): Record<string, unknown> {
  return typeof value === "object" && value !== null
    ? (value as Record<string, unknown>)
    : {};
}

/** In lower case, as `mapMidtransStatus` reads it. */
function readTransactionStatus(record: Record<string, unknown>): string {
  const status = record.transaction_status;
  return typeof status === "string" ? status.toLowerCase() : "";
}

/** The sum of the listed refunds. One item without a readable amount makes the whole sum unknown. */
function sumRefunds(refunds: readonly unknown[]): bigint | null {
  let sum = 0n;
  for (const refund of refunds) {
    const cents = readCents(asRecord(refund).refund_amount);
    if (cents === null) return null;
    sum += cents;
  }
  return sum > 0n ? sum : null;
}

function larger(a: bigint | null, b: bigint | null): bigint | null {
  if (a === null || b === null) return a ?? b;
  return a > b ? a : b;
}

/** No more can go back than came in. A body that says otherwise contradicts itself, and its amount is unknown. */
function withinPayment(
  total: bigint | null,
  payment: bigint | null
): bigint | null {
  return total !== null && payment !== null && total <= payment ? total : null;
}

export function readMidtransMoneyBack(body: unknown): MoneyBackReport | null {
  const record = asRecord(body);
  const status = readTransactionStatus(record);
  const kind = Object.hasOwn(KIND_BY_TRANSACTION_STATUS, status)
    ? KIND_BY_TRANSACTION_STATUS[status]!
    : null;
  if (kind === null) return null;

  const refunds = Array.isArray(record.refunds) ? record.refunds : [];
  const payment = readCents(record.gross_amount);
  const coversWholePayment = kind === "refund" || kind === "chargeback";
  const total = coversWholePayment
    ? payment
    : withinPayment(
        larger(readCents(record.refund_amount), sumRefunds(refunds)),
        payment
      );

  return {
    kind,
    reportedTotal: total === null ? null : fromCents(total),
    bankConfirmed:
      refunds.length > 0 &&
      refunds.every((refund) => {
        const confirmedAt = asRecord(refund).bank_confirmed_at;
        return typeof confirmedAt === "string" && confirmedAt.length > 0;
      })
  };
}

export function readMidtransTransactionId(body: unknown): string | null {
  const id = asRecord(body).transaction_id;
  return typeof id === "string" && TRANSACTION_ID_PATTERN.test(id) ? id : null;
}

/**
 * `cancel`: a card payment that was taken back before its settlement, or a
 * payment page that was closed. `deny`: refused by the bank, for a few bank
 * transfers and Indomaret minutes after Midtrans had reported the settlement
 * (docs.midtrans.com, "Transaction Status Cycle").
 */
export function readMidtransCancellation(
  body: unknown
): PaymentCancellation | null {
  const record = asRecord(body);
  const status = readTransactionStatus(record);
  if (status !== "cancel" && status !== "deny") return null;

  const payment = readCents(record.gross_amount);
  return {
    transactionId: readMidtransTransactionId(record),
    report: {
      kind: "cancellation",
      reportedTotal: payment === null ? null : fromCents(payment),
      bankConfirmed: false
    }
  };
}
