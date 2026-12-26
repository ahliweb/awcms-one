/**
 * Money that went back at the payment provider (Issue #712, ADR-0071). Pure -
 * no I/O.
 *
 * A refund made in the provider's own dashboard, a chargeback, or a payment that
 * was canceled after it was recorded here, reaches this system as a report. The
 * report moves nothing here: the order, its payments, its points and its
 * commissions stay as they are, and a person decides what to do (owner decisions
 * of 23 and 24 December 2026). What the report does is put a mark on the order,
 * and this file decides when.
 *
 * One refund is reported several times: a provider sends the same notice again
 * when it got no answer, sends a second one when the bank confirms, and answers
 * the same thing whenever somebody asks. So a report is compared with what was
 * reported before and with what this system itself has given back, and only
 * something nobody here knows opens a mark.
 */
import type { ValidationError } from "./address-validation";
import { toCents } from "./price-calculation";

/** `awcms_commerce_money_back_notices.kind` (`sql/1078`). */
export const MONEY_BACK_KINDS = [
  "refund",
  "partial_refund",
  "chargeback",
  "partial_chargeback",
  /** The provider canceled or denied the payment that is on record here (`payment-cancellation.ts`). */
  "cancellation"
] as const;

export type MoneyBackKind = (typeof MONEY_BACK_KINDS)[number];

/** `awcms_commerce_money_back_notices.reported_via` (`sql/1078`): a notice is a claim, the answer to a status check is not. */
export type MoneyBackReportedVia = "webhook" | "status_check";

/**
 * How many marks of one sort notices may keep open on one payment. The
 * provider's signature does not cover the returned amount, so whoever holds the
 * notification address and one genuine notice could open a mark per amount. No
 * real payment is returned in this many parts before somebody looks.
 */
export const MONEY_BACK_OPEN_LIMIT = 20;

export type MoneyBackReport = {
  kind: MoneyBackKind;
  /** Everything that went back so far, as a decimal string. `null` when the provider named no amount; never zero. */
  reportedTotal: string | null;
  /** The bank confirmed every refund the report lists. */
  bankConfirmed: boolean;
};

/** A mark that is on record for the same payment. */
export type KnownMoneyBackNotice = {
  id: string;
  kind: MoneyBackKind;
  reportedTotal: string | null;
  reviewed: boolean;
};

export type MoneyBackDecision =
  | { action: "open" }
  /** The amount was missing when the mark was opened, and this report names it. */
  | { action: "complete"; noticeId: string }
  | {
      action: "none";
      reason: "recorded_here" | "already_reported" | "enough_open";
    };

/** The bank takes this money on top of any refund, so no refund recorded here covers it. */
export function isChargeback(kind: MoneyBackKind): boolean {
  return kind === "chargeback" || kind === "partial_chargeback";
}

/**
 * `recordedHere` is what this system gave back along the same payment
 * (`application/money-back-notices.ts`), as a decimal string.
 *
 * A chargeback is never "recorded here", see {@link isChargeback}.
 */
export function decideMoneyBackNotice(
  report: MoneyBackReport,
  recordedHere: string,
  known: readonly KnownMoneyBackNotice[],
  via: MoneyBackReportedVia
): MoneyBackDecision {
  const total =
    report.reportedTotal === null ? null : toCents(report.reportedTotal);

  if (!isChargeback(report.kind)) {
    const recorded = toCents(recordedHere);
    if (total === null ? recorded > 0n : recorded >= total) {
      return { action: "none", reason: "recorded_here" };
    }
  }

  const sameSort = known.filter(
    (notice) => isChargeback(notice.kind) === isChargeback(report.kind)
  );

  if (total === null) {
    return sameSort.length > 0
      ? { action: "none", reason: "already_reported" }
      : { action: "open" };
  }

  // A total only grows, so a smaller or equal one is an older report.
  if (
    sameSort.some(
      (notice) =>
        notice.reportedTotal !== null && toCents(notice.reportedTotal) >= total
    )
  ) {
    return { action: "none", reason: "already_reported" };
  }

  const withoutAmount = sameSort.find(
    (notice) =>
      notice.kind === report.kind &&
      notice.reportedTotal === null &&
      !notice.reviewed
  );
  if (withoutAmount) return { action: "complete", noticeId: withoutAmount.id };

  const open = sameSort.filter((notice) => !notice.reviewed).length;
  return via === "webhook" && open >= MONEY_BACK_OPEN_LIMIT
    ? { action: "none", reason: "enough_open" }
    : { action: "open" };
}

export const MONEY_BACK_REVIEW_NOTE_MAX_LENGTH = 500;

export type MoneyBackReviewValidation =
  | { valid: true; value: { note: string } }
  | { valid: false; errors: ValidationError[] };

/** Body of `POST /api/v1/commerce/orders/{id}/money-back-notices/{noticeId}/review`. */
export function parseMoneyBackReview(body: unknown): MoneyBackReviewValidation {
  const record =
    typeof body === "object" && body !== null && !Array.isArray(body)
      ? (body as Record<string, unknown>)
      : {};

  const errors: ValidationError[] = Object.keys(record)
    .filter((key) => key !== "note")
    .map((key) => ({ field: key, message: `${key} is not a known field.` }));

  const note = typeof record.note === "string" ? record.note.trim() : "";
  if (
    note.length === 0 ||
    note.length > MONEY_BACK_REVIEW_NOTE_MAX_LENGTH ||
    note.includes("\u0000")
  ) {
    errors.push({
      field: "note",
      message: `note is required, 1 to ${MONEY_BACK_REVIEW_NOTE_MAX_LENGTH} characters, without a NUL character.`
    });
  }

  return errors.length > 0
    ? { valid: false, errors }
    : { valid: true, value: { note } };
}
