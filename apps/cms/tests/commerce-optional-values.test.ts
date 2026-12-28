/**
 * A wrong value in an optional field of a `commerce` request is refused with the
 * name of the field. It used to be replaced by the default of that field, so a
 * client that sent `"isActive": "no"` was told that all was well (upstream
 * ahliweb/awcms#2396; `api:silent-defaults:check` holds every route to it). A
 * field that is left out, or `null`, keeps its default.
 */
import { describe, expect, test } from "bun:test";

import {
  validateAccountAddressInput,
  validateAddressInput
} from "../src/modules/commerce/domain/address-validation";
import { validateCreateOrderInput } from "../src/modules/commerce/domain/order-request-validation";
import { validateCreatePopupInput } from "../src/modules/commerce/domain/popup-validation";
import {
  validateCancelOrderInput,
  validateCartQuoteRequest,
  validatePaymentConfirmationInput
} from "../src/modules/commerce/domain/public-request-validation";
import { validateServiceForm } from "../src/modules/commerce/domain/service-form-validation";
import { validateCreateSliderInput } from "../src/modules/commerce/domain/slider-validation";
import { validateStoreSettingsInput } from "../src/modules/commerce/domain/store-settings-validation";
import { validateCreateTestimonialInput } from "../src/modules/commerce/domain/testimonial-validation";
import { validateCreateVoucherInput } from "../src/modules/commerce/domain/voucher-validation";

type Result = { valid: true } | { valid: false; errors: { field: string }[] };
type Validate = (body: unknown) => Result;

const ID = "11111111-1111-4111-8111-111111111111";
const ADDRESS = {
  recipientName: "Budi",
  phone: "081200000000",
  provinceCode: "62",
  provinceName: "Kalimantan Tengah",
  cityCode: "62.01",
  cityName: "Kotawaringin Barat",
  districtCode: "62.01.02",
  districtName: "Arut Selatan",
  street: "Jalan Contoh 1"
};
const LINES = [{ productId: ID, quantity: 1 }];

/** The body of `field`'s parent, with `value` in the field. */
function put(body: object, field: string, value: unknown): object {
  const copy = structuredClone(body) as Record<string, unknown>;
  const names = field.split(/[.[\]]+/).filter(Boolean);
  let at: Record<string, unknown> = copy;
  for (const name of names.slice(0, -1)) {
    at[name] ??= {};
    at = at[name] as Record<string, unknown>;
  }
  at[names.at(-1)!] = value;
  return copy;
}

const CASES: [string, Validate, object, string[], unknown][] = [
  [
    "store settings, switches",
    validateStoreSettingsInput,
    { storeName: "Toko" },
    [
      "shipping.selfPickup",
      "shipping.courier.enabled",
      "shipping.freeShipping.active",
      "payment.manualBank.active",
      "payment.manualQris.active",
      "payment.downPayment.active",
      "payment.tax.active",
      "payment.insurance.active",
      "payment.gateway.enabled",
      "promoSection.active"
    ],
    "false"
  ],
  [
    "store settings, texts",
    validateStoreSettingsInput,
    { storeName: "Toko" },
    [
      "tagline",
      "address",
      "whatsapp",
      "social.instagram",
      "shipping.originCityName",
      "shipping.courier.originDestinationId",
      "meta.home.title"
    ],
    62
  ],
  [
    "store settings, sections",
    validateStoreSettingsInput,
    { storeName: "Toko" },
    [
      "social",
      "customerLevels",
      "shipping",
      "shipping.courier",
      "payment",
      "payment.manualBank",
      "orders",
      "promoSection",
      "meta",
      "meta.contact"
    ],
    "none"
  ],
  [
    "an order",
    validateCreateOrderInput,
    {
      idempotencyKey: "key-1",
      customer: { name: "Budi", phone: "081200000000" },
      address: ADDRESS,
      lines: LINES,
      payment: { method: "manual_qris" }
    },
    [
      "insurance",
      "notes",
      "customer.email",
      "address.postalCode",
      "address.notes"
    ],
    1
  ],
  [
    "a cart quote",
    validateCartQuoteRequest,
    { lines: LINES },
    ["insurance"],
    "yes"
  ],
  [
    "a payment confirmation",
    validatePaymentConfirmationInput,
    { phone: "081200000000", method: "manual_qris", amount: "10000.00" },
    ["bankName", "accountName", "transferredAt"],
    20261228
  ],
  [
    "a cancellation",
    validateCancelOrderInput,
    { phone: "081200000000" },
    ["reason"],
    ["too late"]
  ],
  [
    "an address",
    (body) => validateAddressInput(body, ""),
    ADDRESS,
    ["postalCode", "notes"],
    74100
  ],
  ["a popup", validateCreatePopupInput, { title: "Promo" }, ["isActive"], "no"],
  [
    "a slider",
    validateCreateSliderInput,
    { title: "Promo", mediaObjectId: ID },
    ["isActive"],
    0
  ],
  [
    "a testimonial",
    validateCreateTestimonialInput,
    { authorName: "Budi", body: "Bagus" },
    ["isActive"],
    0
  ],
  [
    "a voucher",
    validateCreateVoucherInput,
    {
      code: "HEMAT",
      name: "Hemat",
      type: "nominal",
      value: "1000.00",
      startsAt: "2026-12-01T00:00:00Z",
      endsAt: "2026-12-31T00:00:00Z"
    },
    ["isPublic"],
    "true"
  ]
];

describe("a wrong value in an optional field", () => {
  for (const [name, validate, body, fields, wrong] of CASES) {
    test(`${name}: is refused and named; nothing and null are not`, () => {
      expect(validate(body)).toMatchObject({ valid: true });

      for (const field of fields) {
        const refused = validate(put(body, field, wrong));
        expect([field, refused.valid]).toEqual([field, false]);
        expect(
          refused.valid ? [] : [...new Set(refused.errors.map((e) => e.field))]
        ).toEqual([field]);
        expect([field, validate(put(body, field, null)).valid]).toEqual([
          field,
          true
        ]);
      }
    });
  }

  test("a level of the store: its type and its entry", () => {
    const levels = [1, 2, 3, 4].map((n) => ({ name: `Level ${n}` }));
    const errorsFor = (first: unknown) => {
      const result = validateStoreSettingsInput({
        storeName: "Toko",
        customerLevels: [first, ...levels.slice(1)]
      });
      return result.valid ? [] : result.errors.map(({ field }) => field);
    };

    expect(errorsFor(levels[0])).toEqual([]);
    expect(errorsFor({ name: "Level 1", type: "percent" })).toEqual([
      "customerLevels[0].type"
    ]);
    expect(errorsFor("Level 1")).toContain("customerLevels[0]");
  });

  test("a field of a service form", () => {
    const form = (required: unknown) =>
      validateServiceForm([
        { id: "size", type: "text", label: "Size", required }
      ]);

    expect(form(undefined)).toMatchObject({ valid: true });
    expect(form("yes")).toMatchObject({
      valid: false,
      errors: [{ field: "serviceForm[0].required" }]
    });
  });

  test("a saved address names a wrong postal code or note once", () => {
    const errorsFor = (change: object) => {
      const result = validateAccountAddressInput({
        ...ADDRESS,
        label: "Rumah",
        postalCode: "74111",
        ...change
      });
      return result.valid ? [] : result.errors.map(({ field }) => field);
    };

    expect(errorsFor({})).toEqual([]);
    expect(errorsFor({ postalCode: 74111 })).toEqual(["postalCode"]);
    expect(errorsFor({ notes: 1 })).toEqual(["notes"]);
  });
});
