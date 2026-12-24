/**
 * Issue #712 (ADR-0071) - when does the provider's report that money went back
 * put a mark on an order? Pure rules, no database:
 *
 *   - `domain/midtrans-money-back.ts`: what a Midtrans body says about it;
 *   - `domain/payment-cancellation.ts`: whether a canceled transaction is the
 *     payment that is on record here;
 *   - `domain/provider-answer.ts`: which transaction that payment was;
 *   - `domain/money-back-notice.ts`: whether that is news, and what a review of
 *     the mark has to carry.
 */
import { describe, expect, test } from "bun:test";

import {
  readMidtransCancellation,
  readMidtransMoneyBack,
  readMidtransTransactionId
} from "../src/modules/commerce/domain/midtrans-money-back";
import {
  decideMoneyBackNotice,
  MONEY_BACK_OPEN_LIMIT,
  parseMoneyBackReview,
  type KnownMoneyBackNotice,
  type MoneyBackDecision,
  type MoneyBackReport,
  type MoneyBackReportedVia
} from "../src/modules/commerce/domain/money-back-notice";
import {
  cancelsRecordedPayment,
  overtookPayment,
  type PaymentCancellation
} from "../src/modules/commerce/domain/payment-cancellation";
import { readStoredAnswer } from "../src/modules/commerce/domain/provider-answer";

function body(fields: Record<string, unknown>): Record<string, unknown> {
  return { order_id: "BJK-1", gross_amount: "30000.00", ...fields };
}

describe("what a Midtrans body says about money that went back", () => {
  test("a payment, an open one and a failed one say nothing about it", () => {
    for (const status of [
      "capture",
      "settlement",
      "pending",
      "deny",
      "cancel",
      "expire",
      "failure"
    ]) {
      expect(
        readMidtransMoneyBack(body({ transaction_status: status }))
      ).toBeNull();
    }
    expect(readMidtransMoneyBack(null)).toBeNull();
    expect(readMidtransMoneyBack("refund")).toBeNull();
    expect(readMidtransMoneyBack({})).toBeNull();
  });

  test("a full refund covers the whole transaction, whatever amount it names", () => {
    expect(
      readMidtransMoneyBack(body({ transaction_status: "refund" }))
    ).toEqual({
      kind: "refund",
      reportedTotal: "30000.00",
      bankConfirmed: false
    });
    // The last of several refunds: the provider may name only that one.
    expect(
      readMidtransMoneyBack(
        body({ transaction_status: "refund", refund_amount: "18000.00" })
      )?.reportedTotal
    ).toBe("30000.00");
  });

  test("a partial refund reports everything that went back so far", () => {
    const refunds = [
      { refund_amount: "5000.00", refund_key: "a" },
      { refund_amount: "7000.00", refund_key: "b" }
    ];
    const read = (fields: Record<string, unknown>) =>
      readMidtransMoneyBack(
        body({ transaction_status: "partial_refund", ...fields })
      )?.reportedTotal;

    expect(read({ refund_amount: "12000.00", refunds })).toBe("12000.00");
    // The two figures may disagree; the larger one is the total so far.
    expect(read({ refund_amount: "7000.00", refunds })).toBe("12000.00");
    expect(read({ refund_amount: "12000.00", refunds: [refunds[1]] })).toBe(
      "12000.00"
    );
    expect(read({ refunds })).toBe("12000.00");
    expect(read({ refund_amount: "5000" })).toBe("5000.00");
  });

  test("a partial refund that is larger than the payment names no amount", () => {
    const read = (fields: Record<string, unknown>) =>
      readMidtransMoneyBack(
        body({ transaction_status: "partial_refund", ...fields })
      )?.reportedTotal;

    expect(read({ refund_amount: "30000.00" })).toBe("30000.00");
    expect(read({ refund_amount: "30000.01" })).toBeNull();
    expect(
      read({
        refunds: Array.from({ length: 20 }, () => ({
          refund_amount: "999999999999.99"
        }))
      })
    ).toBeNull();
    // Without the amount of the payment there is nothing to hold it against.
    expect(
      read({ refund_amount: "5000.00", gross_amount: undefined })
    ).toBeNull();
  });

  test("an amount that is missing or unreadable is unknown, never zero", () => {
    for (const fields of [
      {},
      { refund_amount: "" },
      { refund_amount: "-5000.00" },
      { refund_amount: "0.00" },
      { refund_amount: "5e3" },
      { refund_amount: null, refunds: [] },
      { refund_amount: "abc", refunds: [{ refund_amount: "abc" }] },
      // One unreadable item makes the sum of the list worthless.
      { refunds: [{ refund_amount: "5000.00" }, { reason: "no amount" }] }
    ]) {
      expect(
        readMidtransMoneyBack(
          body({ transaction_status: "partial_refund", ...fields })
        )
      ).toEqual({
        kind: "partial_refund",
        reportedTotal: null,
        bankConfirmed: false
      });
    }
  });

  test("a chargeback is reported like a refund", () => {
    expect(
      readMidtransMoneyBack(body({ transaction_status: "chargeback" }))
    ).toEqual({
      kind: "chargeback",
      reportedTotal: "30000.00",
      bankConfirmed: false
    });
    expect(
      readMidtransMoneyBack(body({ transaction_status: "partial_chargeback" }))
    ).toEqual({
      kind: "partial_chargeback",
      reportedTotal: null,
      bankConfirmed: false
    });
  });

  test("capitals mean the same", () => {
    expect(
      readMidtransMoneyBack(body({ transaction_status: "REFUND" }))
    ).toEqual(readMidtransMoneyBack(body({ transaction_status: "refund" })));
  });

  test("the bank has confirmed it only when it confirmed every refund in the list", () => {
    const read = (refunds: unknown) =>
      readMidtransMoneyBack(
        body({ transaction_status: "partial_refund", refunds })
      )?.bankConfirmed;
    const confirmed = {
      refund_amount: "5000.00",
      bank_confirmed_at: "2026-12-23 02:30:20"
    };
    const open = { refund_amount: "7000.00" };

    expect(read([confirmed])).toBe(true);
    expect(read([confirmed, open])).toBe(false);
    expect(read([{ ...confirmed, bank_confirmed_at: "" }])).toBe(false);
    expect(read([])).toBe(false);
    expect(read(undefined)).toBe(false);
  });
});

describe("what a Midtrans body says about a transaction that was canceled", () => {
  test("a canceled and a denied one name their number and the whole payment", () => {
    for (const status of ["cancel", "deny"]) {
      expect(
        readMidtransCancellation(
          body({ transaction_status: status, transaction_id: "t-1" })
        )
      ).toEqual(canceled("t-1"));
    }
  });

  test("capitals mean the same", () => {
    expect(
      readMidtransCancellation(body({ transaction_status: "DENY" }))
    ).toEqual(readMidtransCancellation(body({ transaction_status: "deny" })));
  });

  test("nothing else is one, a payment page that expired included", () => {
    for (const status of [
      "capture",
      "settlement",
      "pending",
      "expire",
      "failure",
      "refund",
      "partial_refund",
      "chargeback",
      "partial_chargeback",
      undefined
    ]) {
      expect(
        readMidtransCancellation(
          body({ transaction_status: status, transaction_id: "t-1" })
        )
      ).toBeNull();
    }
    expect(readMidtransCancellation(null)).toBeNull();
    expect(readMidtransCancellation("cancel")).toBeNull();
  });

  test("a number or an amount that is missing is unknown", () => {
    for (const id of [undefined, null, "", 17, {}]) {
      expect(
        readMidtransTransactionId(body({ transaction_id: id }))
      ).toBeNull();
      expect(
        readMidtransCancellation(
          body({ transaction_status: "cancel", transaction_id: id })
        )
      ).toEqual(canceled(null));
    }
    expect(readMidtransTransactionId(null)).toBeNull();
    expect(
      readMidtransCancellation(
        body({ transaction_status: "cancel", gross_amount: undefined })
      )?.report.reportedTotal
    ).toBeNull();
  });

  test("a number that no key in the database could hold is unknown too", () => {
    const uuid = "57d5293c-e65f-4a29-95e4-5959c3fa335b";
    expect(readMidtransTransactionId(body({ transaction_id: uuid }))).toBe(
      uuid
    );
    for (const id of ["t\u00001", "t 1", "t\n1", "t-\u00e9", "1".repeat(101)]) {
      expect(
        readMidtransTransactionId(body({ transaction_id: id }))
      ).toBeNull();
    }
  });
});

describe("the provider's answer that a session row keeps", () => {
  test("reads the same from a JSON document and from the text of one", () => {
    const answer = body({ transaction_id: "t-1" });
    for (const stored of [answer, JSON.stringify(answer)]) {
      expect(readStoredAnswer(stored)).toEqual(answer);
    }
  });

  test("names no transaction when it is no JSON, or nothing was kept", () => {
    for (const stored of ["Internal error", "", null]) {
      expect(readMidtransTransactionId(readStoredAnswer(stored))).toBeNull();
    }
  });
});

describe("whether the canceled transaction is the payment on record", () => {
  test("it is when both have the same number", () => {
    for (const status of ["paid", "refunded"]) {
      expect(
        cancelsRecordedPayment(canceled("t-1"), {
          status,
          transactionId: "t-1"
        })
      ).toBe(true);
    }
  });

  test("another attempt under the same reference is not", () => {
    expect(
      cancelsRecordedPayment(canceled("t-1"), {
        status: "paid",
        transactionId: "t-2"
      })
    ).toBe(false);
  });

  test("a number missing on either side counts as the same: a mark too many costs a look", () => {
    expect(
      cancelsRecordedPayment(canceled(null), {
        status: "paid",
        transactionId: "t-1"
      })
    ).toBe(true);
    expect(
      cancelsRecordedPayment(canceled("t-1"), {
        status: "paid",
        transactionId: null
      })
    ).toBe(true);
  });

  test("nothing went back when no payment is on record", () => {
    for (const status of ["created", "pending", "expired", "failed"]) {
      expect(
        cancelsRecordedPayment(canceled("t-1"), {
          status,
          transactionId: "t-1"
        })
      ).toBe(false);
    }
  });

  test("a cancellation that arrived before the payment counts only with an equal number", () => {
    expect(overtookPayment(canceled("t-1"), "t-1")).toBe(true);
    // A card that was denied before another one paid is an ordinary sale.
    expect(overtookPayment(canceled("t-1"), "t-2")).toBe(false);
    expect(overtookPayment(canceled(null), null)).toBe(false);
    expect(overtookPayment(canceled("t-1"), null)).toBe(false);
  });
});

function canceled(transactionId: string | null): PaymentCancellation {
  return { transactionId, report: report("cancellation", "30000.00") };
}

function report(
  kind: MoneyBackReport["kind"],
  reportedTotal: string | null
): MoneyBackReport {
  return { kind, reportedTotal, bankConfirmed: false };
}

function known(
  kind: MoneyBackReport["kind"],
  reportedTotal: string | null,
  reviewed: boolean,
  id = "n1"
): KnownMoneyBackNotice {
  return { id, kind, reportedTotal, reviewed };
}

const decide = (
  reported: MoneyBackReport,
  recordedHere: string,
  marks: readonly KnownMoneyBackNotice[],
  via: MoneyBackReportedVia = "webhook"
) => decideMoneyBackNotice(reported, recordedHere, marks, via);

const OPEN: MoneyBackDecision = { action: "open" };
const RECORDED_HERE: MoneyBackDecision = {
  action: "none",
  reason: "recorded_here"
};
const ALREADY_REPORTED: MoneyBackDecision = {
  action: "none",
  reason: "already_reported"
};

describe("whether a report is news for the order", () => {
  test("the first report opens a mark, also when it names no amount", () => {
    expect(decide(report("refund", "30000.00"), "0.00", [])).toEqual(OPEN);
    expect(decide(report("partial_refund", null), "0.00", [])).toEqual(OPEN);
  });

  test("a refund that is recorded here already needs nobody", () => {
    expect(decide(report("partial_refund", "5000.00"), "5000.00", [])).toEqual(
      RECORDED_HERE
    );
    expect(decide(report("partial_refund", "5000.00"), "8000.00", [])).toEqual(
      RECORDED_HERE
    );
    // Without an amount the report says no more than "a part went back".
    expect(decide(report("partial_refund", null), "5000.00", [])).toEqual(
      RECORDED_HERE
    );
  });

  test("a report of more than what is recorded here opens a mark", () => {
    expect(decide(report("partial_refund", "12000.00"), "5000.00", [])).toEqual(
      OPEN
    );
    expect(decide(report("refund", "30000.00"), "29999.99", [])).toEqual(OPEN);
  });

  test("a chargeback always needs a person: it is money lost on top of any refund", () => {
    expect(decide(report("chargeback", "30000.00"), "30000.00", [])).toEqual(
      OPEN
    );
    expect(decide(report("partial_chargeback", null), "5000.00", [])).toEqual(
      OPEN
    );
  });

  test("a repeated report adds no mark and reopens none", () => {
    for (const reviewed of [false, true]) {
      expect(
        decide(report("partial_refund", "5000.00"), "0.00", [
          known("partial_refund", "5000.00", reviewed)
        ])
      ).toEqual(ALREADY_REPORTED);
      // Late, with an older total.
      expect(
        decide(report("partial_refund", "5000.00"), "0.00", [
          known("partial_refund", "12000.00", reviewed)
        ])
      ).toEqual(ALREADY_REPORTED);
      expect(
        decide(report("partial_refund", null), "0.00", [
          known("partial_refund", "5000.00", reviewed)
        ])
      ).toEqual(ALREADY_REPORTED);
    }
  });

  test("a further refund opens a mark of its own", () => {
    for (const reviewed of [false, true]) {
      expect(
        decide(report("partial_refund", "12000.00"), "0.00", [
          known("partial_refund", "5000.00", reviewed)
        ])
      ).toEqual(OPEN);
      expect(
        decide(report("refund", "30000.00"), "0.00", [
          known("partial_refund", "12000.00", reviewed)
        ])
      ).toEqual(OPEN);
    }
  });

  test("a chargeback after a refund is not a repeat of the refund, nor the other way round", () => {
    expect(
      decide(report("chargeback", "30000.00"), "0.00", [
        known("refund", "30000.00", true)
      ])
    ).toEqual(OPEN);
    expect(
      decide(report("refund", "30000.00"), "0.00", [
        known("chargeback", "30000.00", false)
      ])
    ).toEqual(OPEN);
  });

  test("a cancellation is one of the refunds: recorded or reported before, it needs nobody", () => {
    const cancellation = report("cancellation", "30000.00");
    expect(decide(cancellation, "0.00", [])).toEqual(OPEN);
    expect(decide(cancellation, "30000.00", [])).toEqual(RECORDED_HERE);
    for (const kind of ["cancellation", "refund"] as const) {
      expect(
        decide(cancellation, "0.00", [known(kind, "30000.00", true)])
      ).toEqual(ALREADY_REPORTED);
    }
    expect(
      decide(cancellation, "0.00", [known("chargeback", "30000.00", true)])
    ).toEqual(OPEN);
  });

  test("an amount that arrives later completes the open mark that had none", () => {
    expect(
      decide(report("partial_refund", "5000.00"), "0.00", [
        known("partial_refund", null, false, "without-amount")
      ])
    ).toEqual({ action: "complete", noticeId: "without-amount" });
  });

  test("a full refund never completes the open mark of a partial one", () => {
    expect(
      decide(report("refund", "30000.00"), "0.00", [
        known("partial_refund", null, false)
      ])
    ).toEqual(OPEN);
  });

  test("an amount that arrives after the review is news: nobody knew it then", () => {
    expect(
      decide(report("partial_refund", "5000.00"), "0.00", [
        known("partial_refund", null, true)
      ])
    ).toEqual(OPEN);
  });

  test("notices alone fill an order with no more than a limited number of open marks", () => {
    const marks = (count: number, reviewed = false) =>
      Array.from({ length: count }, (_, index) =>
        known("partial_refund", `${index + 1}.00`, reviewed, `n${index}`)
      );
    const next = report("partial_refund", "5000.00");
    const full = marks(MONEY_BACK_OPEN_LIMIT);

    expect(decide(next, "0.00", marks(MONEY_BACK_OPEN_LIMIT - 1))).toEqual(
      OPEN
    );
    expect(decide(next, "0.00", full)).toEqual({
      action: "none",
      reason: "enough_open"
    });
    // Closed marks take no place, and neither do marks of the other sort.
    expect(decide(next, "0.00", marks(MONEY_BACK_OPEN_LIMIT, true))).toEqual(
      OPEN
    );
    expect(decide(report("chargeback", "5000.00"), "0.00", full)).toEqual(OPEN);
    // The provider's own answer is no claim, so it is never held back.
    expect(decide(next, "0.00", full, "status_check")).toEqual(OPEN);
  });
});

describe("closing a mark", () => {
  test("needs a reason", () => {
    for (const body of [
      null,
      [],
      "done",
      {},
      { note: "" },
      { note: "   \n" },
      { note: 7 },
      { note: null }
    ]) {
      expect(parseMoneyBackReview(body).valid).toBe(false);
    }
  });

  test("keeps the reason without the spaces around it", () => {
    expect(parseMoneyBackReview({ note: "  Refund recorded.\n" })).toEqual({
      valid: true,
      value: { note: "Refund recorded." }
    });
  });

  test("refuses a character the database cannot store", () => {
    expect(parseMoneyBackReview({ note: "Refund\u0000recorded." }).valid).toBe(
      false
    );
  });

  test("refuses a reason over 500 characters and a key it does not know", () => {
    expect(parseMoneyBackReview({ note: "x".repeat(500) }).valid).toBe(true);
    expect(parseMoneyBackReview({ note: "x".repeat(501) }).valid).toBe(false);
    expect(
      parseMoneyBackReview({ note: "ok", reviewedBy: "someone" }).valid
    ).toBe(false);
  });
});
