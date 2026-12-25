/**
 * An id in the body of a quote, an order, a sale at the till or a review has the form of an id, or the refusal names its field
 * (Issue #755). The same through the real routes, for every id of the store:
 * `tests/integration/commerce-malformed-ids.integration.test.ts`.
 */
import { describe, expect, test } from "bun:test";

import type { ValidationError } from "../src/modules/commerce/domain/address-validation";
import { validateCreateOrderInput } from "../src/modules/commerce/domain/order-request-validation";
import { validateCreatePosOrderInput } from "../src/modules/commerce/domain/pos-order-validation";
import {
  validateCartQuoteRequest,
  validateCreateReviewInput
} from "../src/modules/commerce/domain/public-request-validation";

const PRODUCT = "11111111-1111-4111-8111-111111111111";
const VARIANT = "22222222-2222-4222-8222-222222222222";
const MALFORMED = ["not-a-uuid", PRODUCT.slice(1), `${PRODUCT}0`, 7];

type Result<Value> =
  { valid: true; value: Value } | { valid: false; errors: ValidationError[] };
type Line = { productId: string; variantId: string | null };

const requests: [string, (line: unknown) => Result<{ lines: Line[] }>][] = [
  ["a quote", (line) => validateCartQuoteRequest({ lines: [line] })],
  [
    "an order",
    (line) =>
      validateCreateOrderInput({
        idempotencyKey: PRODUCT,
        customer: { name: "Budi", phone: "081234567890" },
        lines: [line],
        shipping: { method: "self_pickup" },
        payment: { method: "manual_qris" }
      })
  ],
  [
    "a sale at the till",
    (line) =>
      validateCreatePosOrderInput(
        { lines: [line], payment: { method: "manual_qris" } },
        PRODUCT
      )
  ]
];

const errorsOf = (result: Result<unknown>) =>
  result.valid ? [] : result.errors;

describe.each(requests)("the ids in a line of %s", (_, validate) => {
  const line = { productId: PRODUCT, variantId: VARIANT, quantity: 1 };

  test("are kept, without the blanks around them", () => {
    for (const given of [
      line,
      { ...line, productId: ` ${PRODUCT} `, variantId: ` ${VARIANT} ` }
    ]) {
      const result = validate(given);
      if (!result.valid) throw new Error(JSON.stringify(result.errors));
      expect(result.value.lines[0]).toMatchObject({
        productId: PRODUCT,
        variantId: VARIANT
      });
    }
  });

  test("a product is required", () => {
    for (const productId of [undefined, null, "", "  "]) {
      expect(errorsOf(validate({ ...line, productId }))).toEqual([
        {
          field: "lines[0].productId",
          message: "lines[0].productId is required."
        }
      ]);
    }
  });

  test("a line without a variant is fine", () => {
    for (const variantId of [undefined, null]) {
      const result = validate({ ...line, variantId });
      if (!result.valid) throw new Error(JSON.stringify(result.errors));
      expect(result.value.lines[0]!.variantId).toBeNull();
    }
  });

  test("any other text is refused with the name of its field", () => {
    for (const id of MALFORMED) {
      expect(errorsOf(validate({ ...line, productId: id }))).toEqual([
        {
          field: "lines[0].productId",
          message: "lines[0].productId must be a valid uuid."
        }
      ]);
    }
    for (const id of [...MALFORMED, ""]) {
      expect(errorsOf(validate({ ...line, variantId: id }))).toEqual([
        {
          field: "lines[0].variantId",
          message: "lines[0].variantId must be a valid uuid, or null."
        }
      ]);
    }
  });
});

describe("the product of a review", () => {
  const review = {
    orderCode: "ORDER-1",
    phone: "081234567890",
    productId: PRODUCT,
    rating: 5,
    body: "Enak"
  };

  test("is kept, or refused with the name of its field", () => {
    const kept = validateCreateReviewInput({
      ...review,
      productId: ` ${PRODUCT} `
    });
    expect(kept.valid && kept.value.productId).toBe(PRODUCT);
    for (const productId of [undefined, null, "", "  "]) {
      expect(
        errorsOf(validateCreateReviewInput({ ...review, productId }))
      ).toEqual([{ field: "productId", message: "productId is required." }]);
    }
    for (const productId of MALFORMED) {
      expect(
        errorsOf(validateCreateReviewInput({ ...review, productId }))
      ).toEqual([
        { field: "productId", message: "productId must be a valid uuid." }
      ]);
    }
  });
});
