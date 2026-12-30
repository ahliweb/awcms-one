/**
 * The public store routes refuse an unknown field of the request body
 * (Issue #760): the shared check, each validator, and the bundled contract.
 */
import { readFileSync } from "node:fs";
import { describe, expect, test } from "bun:test";

import {
  validateAccountAddressInput,
  validateAddressInput
} from "../src/modules/commerce/domain/address-validation";
import { validateBookingReservationRequest } from "../src/modules/commerce/domain/booking-hold-to-order";
import {
  validateConversationMessageInput,
  validateCustomerMessageInput,
  validateOpenConversationInput
} from "../src/modules/commerce/domain/conversation-validation";
import { validateCreateOrderInput } from "../src/modules/commerce/domain/order-request-validation";
import {
  validateCancelOrderInput,
  validateCartQuoteRequest,
  validateCreateReviewInput,
  validatePaymentConfirmationInput
} from "../src/modules/commerce/domain/public-request-validation";
import {
  STOREFRONT_BODY_FIELDS,
  UNKNOWN_FIELD_NAME_MAX_LENGTH,
  unknownFieldError
} from "../src/modules/commerce/domain/unknown-field";

const ID = "11111111-1111-4111-8111-111111111111";

const ADDRESS = {
  recipientName: "Contoh Pelanggan",
  phone: "081234567890",
  provinceCode: "61",
  provinceName: "Kalimantan Barat",
  cityCode: "61.71",
  cityName: "Kota Pontianak",
  districtCode: "61.71.01",
  districtName: "Pontianak Selatan",
  postalCode: "78121",
  street: "Jalan Contoh 1"
};

const LINE = { productId: ID, variantId: null, quantity: 1 };

type Validate = (body: unknown) => {
  valid: boolean;
  errors?: { field: string; message: string }[];
};

/** Each validator with a body that it accepts. */
const VALIDATORS: [string, Validate, Record<string, unknown>][] = [
  [
    "account address",
    validateAccountAddressInput,
    { ...ADDRESS, label: "Rumah" }
  ],
  [
    "conversation",
    validateOpenConversationInput,
    { subject: "Halo", body: "Halo" }
  ],
  ["customer message", validateCustomerMessageInput, { body: "Halo" }],
  [
    "booking reservation",
    validateBookingReservationRequest,
    {
      offeringId: ID,
      resourceId: ID,
      stay: { checkInDate: "2031-03-01", checkOutDate: "2031-03-02" },
      partySize: 2,
      payment: { method: "manual_bank" },
      notes: null
    }
  ],
  ["cart quote", validateCartQuoteRequest, { lines: [LINE] }],
  [
    "order",
    validateCreateOrderInput,
    {
      idempotencyKey: "cart-1",
      customer: { name: "Contoh", phone: "081234567890", email: null },
      address: ADDRESS,
      lines: [LINE],
      shipping: { method: "self_pickup" },
      payment: { method: "manual_qris" }
    }
  ],
  [
    "order cancel",
    validateCancelOrderInput,
    { phone: "081234567890", reason: null }
  ],
  [
    "payment confirmation",
    validatePaymentConfirmationInput,
    { phone: "081234567890", method: "manual_qris", amount: "1000.00" }
  ],
  [
    "review",
    validateCreateReviewInput,
    {
      orderCode: "ABC",
      phone: "081234567890",
      productId: ID,
      rating: 5,
      body: "Bagus"
    }
  ]
];

describe("unknownFieldError", () => {
  test("names the first unknown field only", () => {
    expect(unknownFieldError({ a: 1, x: 2, y: 3 }, ["a"])).toEqual({
      field: "x",
      message: "x is not a known field."
    });
  });

  test("cuts a long name", () => {
    const error = unknownFieldError({ ["z".repeat(5000)]: 1 }, []);

    expect(error!.field).toHaveLength(UNKNOWN_FIELD_NAME_MAX_LENGTH);
    expect(error!.message.length).toBeLessThan(100);
  });

  test("sees a field named like a property of every object", () => {
    for (const name of ["__proto__", "constructor", "toString"]) {
      const body: unknown = JSON.parse(`{"${name}": 1}`);

      expect(unknownFieldError(body, ["a"])?.field).toBe(name);
    }
  });

  test("leaves a body that is not an object to the caller", () => {
    for (const body of [null, undefined, 5, "x", [1]]) {
      expect(unknownFieldError(body, [])).toBeNull();
    }
  });
});

describe("every store validator refuses an unknown field", () => {
  test.each(VALIDATORS)("%s", (_name, validate, body) => {
    expect(validate(body).valid).toBe(true);

    const result = validate({ ...body, discount: "1.00", other: true });

    expect(result.valid).toBe(false);
    expect(result.errors).toEqual([
      { field: "discount", message: "discount is not a known field." }
    ]);
  });

  test("a booking body still says why a figure is not accepted", () => {
    const result = validateBookingReservationRequest({ amount: "1.00" });

    expect(result.valid ? [] : result.errors).toContainEqual({
      field: "amount",
      message: "amount is not accepted: the server derives it."
    });
  });
});

describe("what stays as it was", () => {
  test("the staff reply and the address inside an order ignore an extra field", () => {
    expect(validateConversationMessageInput({ body: "Halo", x: 1 }).valid).toBe(
      true
    );
    expect(validateAddressInput({ ...ADDRESS, x: 1 }).valid).toBe(true);
  });
});

/** The routes that read the body themselves use these lists. */
describe("the lists of the routes that check the field themselves", () => {
  test.each([
    "profile",
    "otpRequest",
    "otpVerify",
    "privacyOtp",
    "privacyCode",
    "wishlist",
    "gatewaySession",
    "proofUploadSession",
    "proofUploadFinalize"
  ] as const)("%s", (kind) => {
    const fields = STOREFRONT_BODY_FIELDS[kind];
    const body = Object.fromEntries(fields.map((field) => [field, "x"]));

    expect(unknownFieldError(body, fields)).toBeNull();
    expect(unknownFieldError({ ...body, extra: 1 }, fields)?.field).toBe(
      "extra"
    );
  });
});

type Schema = {
  $ref?: string;
  additionalProperties?: unknown;
  properties?: Record<string, unknown>;
};

const bundle = Bun.YAML.parse(
  readFileSync(
    new URL("../openapi/awcms-public-api.openapi.yaml", import.meta.url),
    "utf8"
  )
) as {
  paths: Record<
    string,
    Record<
      string,
      { requestBody?: { content?: Record<string, { schema: Schema }> } }
    >
  >;
  components: { schemas: Record<string, Schema> };
};

const PREFIX = "/api/v1/commerce/storefront";

const operations = Object.entries(bundle.paths)
  .filter(([path]) => path.startsWith(`${PREFIX}/`))
  .flatMap(([path, item]) =>
    Object.entries(item).flatMap(([method, operation]) => {
      const schema =
        operation.requestBody?.content?.["application/json"]?.schema;
      if (!schema) return [];
      const name = schema.$ref?.split("/").pop();
      return [
        {
          operation: `${method.toUpperCase()} ${path.slice(PREFIX.length)}`,
          schema: name ? bundle.components.schemas[name]! : schema
        }
      ];
    })
  );

/** Which list each operation uses. `null`: a strict parser of its own. */
const LISTS: Record<string, keyof typeof STOREFRONT_BODY_FIELDS | null> = {
  "POST /account/addresses": "accountAddress",
  "PATCH /account/addresses/{id}": "accountAddress",
  "POST /account/conversations": "conversationOpen",
  "POST /account/conversations/{id}/messages": "conversationMessage",
  "PATCH /account/me": "profile",
  "POST /account/otp/request": "otpRequest",
  "POST /account/otp/verify": "otpVerify",
  "POST /account/privacy/otp": "privacyOtp",
  "POST /account/privacy/export": "privacyCode",
  "POST /account/privacy/erasure": "privacyCode",
  "PUT /account/wishlist": "wishlist",
  "POST /account/push/subscriptions": null,
  "PUT /account/push/preferences": null,
  "POST /booking/reservations": "bookingReservation",
  "POST /booking/reservations/{orderCode}/cancel": null,
  "POST /cart/quote": "cartQuote",
  "POST /orders": "order",
  "POST /orders/{orderCode}/cancel": "orderCancel",
  "POST /orders/{orderCode}/payment-confirmations": "paymentConfirmation",
  "POST /orders/{orderCode}/payment-gateway/sessions": "gatewaySession",
  "POST /orders/{orderCode}/payment-proof/upload-sessions":
    "proofUploadSession",
  "POST /orders/{orderCode}/payment-proof/upload-sessions/{sessionId}/finalize":
    "proofUploadFinalize",
  "POST /reviews": "review"
};

describe("the contract", () => {
  test("every store operation with a JSON body is listed here", () => {
    expect(operations.map((entry) => entry.operation).sort()).toEqual(
      Object.keys(LISTS).sort()
    );
  });

  test("every store operation with a JSON body refuses additional properties", () => {
    const open = operations.filter(
      (entry) => entry.schema.additionalProperties !== false
    );

    expect(open.map((entry) => entry.operation)).toEqual([]);
  });

  test("the fields of the code are the fields of the contract", () => {
    for (const { operation, schema } of operations) {
      const kind = LISTS[operation];
      if (!kind) continue;

      expect([operation, Object.keys(schema.properties ?? {}).sort()]).toEqual([
        operation,
        [...STOREFRONT_BODY_FIELDS[kind]].sort()
      ]);
    }
  });
});
