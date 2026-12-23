/**
 * What the shopper reads when the store refuses an order request (issue #695).
 *
 * The API's own messages are English and written for a developer. Until the
 * CMS named the page's origin on these answers, none of them reached the page;
 * now that they do, each one needs a sentence of its own.
 */
import { describe, expect, test } from "bun:test";
import { cartOrderedText, orderRefusalText } from "../src/lib/order-refusals";
import { TokoApiError } from "../src/lib/toko-permintaan";

const refusal = (code: string, status = 409) => new TokoApiError("English text of the API", status, code);

describe("orderRefusalText", () => {
  test.each([
    ["ORDER_NOT_PAYABLE", /tidak lagi menunggu pembayaran/],
    ["ORDER_NOT_CANCELLABLE", /tidak dapat dibatalkan lagi/],
    ["BOOKING_ORDER_USE_ADAPTER", /halaman reservasi/],
    ["INVENTORY_UNAVAILABLE", /[Ss]tok/]
  ])("%s has a sentence for the shopper", (code, sentence) => {
    const text = orderRefusalText(refusal(code));
    expect(text).toMatch(sentence);
    expect(text).not.toContain("English");
  });

  test("leaves every other error to the page", () => {
    expect(orderRefusalText(refusal("VALIDATION_ERROR", 400))).toBeNull();
    expect(orderRefusalText(refusal("NETWORK_ERROR", 0))).toBeNull();
    expect(orderRefusalText(refusal("toString"))).toBeNull();
    expect(orderRefusalText(new Error("ORDER_NOT_PAYABLE"))).toBeNull();
    expect(orderRefusalText(undefined)).toBeNull();
  });
});

describe("cartOrderedText", () => {
  test("says that the first order of this cart exists", () => {
    expect(cartOrderedText(refusal("IDEMPOTENCY_CONFLICT"))).toMatch(/sudah pernah dipesan/);
    expect(cartOrderedText(refusal("CART_CHANGED"))).toBeNull();
  });
});
