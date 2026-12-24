/**
 * Issue #712 (ADR-0071) - a notice that money went back must not look like a
 * repeat of the payment notice.
 *
 * Midtrans answers `status_code` 200 for a settled payment and for a refund of
 * it (docs.midtrans.com, "Refund Transaction", section "Notification"). The
 * replay guard of `awcms_commerce_payment_events` compares event keys, so a key
 * made of the order id and that code alone drops the refund notice unread.
 *
 * Pure: the adapter signs and maps, no network and no database.
 */
import { createHash } from "node:crypto";

import { describe, expect, test } from "bun:test";

import { parseMidtransWebhookBody } from "../src/modules/commerce/domain/payment-webhook-request";
import { createMidtransProvider } from "../src/modules/commerce/infrastructure/midtrans-provider";

const SERVER_KEY = "test-server-key";
const ORDER_ID = "BJK-20261223-ABCD-1";
const GROSS = "30000.00";

/** One signed HTTP notification, as the provider sends it. */
function notice(fields: Record<string, unknown>): Record<string, unknown> {
  const statusCode = String(fields.status_code ?? "200");
  const signature = createHash("sha512")
    .update(`${ORDER_ID}${statusCode}${GROSS}${SERVER_KEY}`)
    .digest("hex");
  return {
    order_id: ORDER_ID,
    status_code: statusCode,
    gross_amount: GROSS,
    signature_key: signature,
    ...fields
  };
}

async function verify(fields: Record<string, unknown>) {
  const provider = createMidtransProvider({
    serverKey: SERVER_KEY,
    isProduction: false
  });
  const input = parseMidtransWebhookBody(notice(fields));
  const result = await provider.verifyWebhook(input!);
  expect(result.ok).toBe(true);
  return result;
}

const eventKeyOf = async (fields: Record<string, unknown>): Promise<string> =>
  (await verify(fields)).eventKey;

const SETTLED = { transaction_status: "settlement" };
const FIRST_REFUND = {
  refund_chargeback_id: 1,
  refund_amount: "5000.00",
  created_at: "2026-12-22 10:00:00",
  refund_key: "reference1"
};
const SECOND_REFUND = {
  refund_chargeback_id: 2,
  refund_amount: "7000.00",
  created_at: "2026-12-23 09:30:00",
  refund_key: "reference2"
};

describe("the event key of a Midtrans notice (Issue #712)", () => {
  test("a payment notice keeps the key it always had", async () => {
    expect(await eventKeyOf(SETTLED)).toBe(`${ORDER_ID}:200`);
    expect(
      await eventKeyOf({ transaction_status: "pending", status_code: "201" })
    ).toBe(`${ORDER_ID}:201`);
  });

  test("no notice about an unpaid attempt uses up the key of the payment", async () => {
    // Midtrans's own sample of an open DANA or ShopeePay payment carries 200.
    const unpaid = {
      PENDING: "201",
      cancel: "202",
      deny: "202",
      expire: "202"
    };
    for (const [status, statusCode] of Object.entries(unpaid)) {
      const withPaymentCode = await eventKeyOf({ transaction_status: status });
      expect(withPaymentCode).not.toBe(await eventKeyOf(SETTLED));
      expect(withPaymentCode).toBe(
        await eventKeyOf({
          transaction_status: status,
          status_code: statusCode
        })
      );
    }
  });

  test("a full refund is not a repeat of the payment", async () => {
    expect(await eventKeyOf({ transaction_status: "refund" })).not.toBe(
      await eventKeyOf(SETTLED)
    );
  });

  test("a second partial refund is not a repeat of the first", async () => {
    const first = await eventKeyOf({
      transaction_status: "partial_refund",
      refund_amount: "5000.00",
      refunds: [FIRST_REFUND]
    });
    const second = await eventKeyOf({
      transaction_status: "partial_refund",
      refund_amount: "12000.00",
      refunds: [FIRST_REFUND, SECOND_REFUND]
    });
    expect(first).not.toBe(await eventKeyOf(SETTLED));
    expect(second).not.toBe(first);
  });

  test("the same refund notice sent twice has one key", async () => {
    const fields = {
      transaction_status: "partial_refund",
      refund_amount: "5000.00",
      refunds: [FIRST_REFUND]
    };
    expect(await eventKeyOf(fields)).toBe(await eventKeyOf(fields));
  });

  test("a cancellation keeps the key it always had, and carries another one for a payment that is on record", async () => {
    // An earlier attempt of the same payment page may have used up the first.
    for (const status of ["cancel", "deny"]) {
      const result = await verify({
        transaction_status: status,
        status_code: "202",
        transaction_id: "t-1"
      });
      expect(result.eventKey).toBe(`${ORDER_ID}:202`);
      expect(result.moneyBack).toBeUndefined();
      expect(result.cancellation).toEqual({
        transactionId: "t-1",
        report: {
          kind: "cancellation",
          reportedTotal: GROSS,
          bankConfirmed: false
        },
        eventKey: `${ORDER_ID}:202:cancellation:${GROSS}`
      });
    }
    const expired = await verify({
      transaction_status: "expire",
      status_code: "202"
    });
    expect(expired.eventKey).toBe(`${ORDER_ID}:202`);
    expect(expired.cancellation).toBeUndefined();
  });

  test("the notice that the bank has confirmed a refund is one of its own", async () => {
    const reported = {
      transaction_status: "partial_refund",
      refund_amount: "5000.00",
      refunds: [FIRST_REFUND]
    };
    const confirmed = {
      ...reported,
      refunds: [{ ...FIRST_REFUND, bank_confirmed_at: "2026-12-23 02:30:20" }]
    };
    expect(await eventKeyOf(confirmed)).not.toBe(await eventKeyOf(reported));
  });
});
