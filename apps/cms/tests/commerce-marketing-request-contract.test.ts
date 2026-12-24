/**
 * The request bodies of the store's marketing: the contract beside the
 * validator that reads them (issue #724). A client that follows the contract
 * can send every body that works, is told what a body must hold, and is offered
 * no field that is always refused.
 *
 * Bodies only. Whether an id exists is checked further on, in the handlers that
 * `integration/commerce-marketing-contract.integration.test.ts` calls. The
 * voucher check (`vouchers/validate`) reads its body inside the route, so its
 * server side is tested there too.
 */
import { describe, expect, test } from "bun:test";

import {
  validateCreateFlashSaleInput,
  validateCreateFlashSaleProductInput,
  validateUpdateFlashSaleInput,
  validateUpdateFlashSaleProductInput
} from "../src/modules/commerce/domain/flash-sale-validation";
import {
  validateCreatePopupInput,
  validateUpdatePopupInput
} from "../src/modules/commerce/domain/popup-validation";
import {
  validateCreateSliderInput,
  validateUpdateSliderInput
} from "../src/modules/commerce/domain/slider-validation";
import {
  validateCreateTestimonialInput,
  validateUpdateTestimonialInput
} from "../src/modules/commerce/domain/testimonial-validation";
import {
  validateCreateVoucherInput,
  validateUpdateVoucherInput
} from "../src/modules/commerce/domain/voucher-validation";
import {
  requestFields,
  requestProblem
} from "./support/commerce-request-conformance";

const BASE = "/api/v1/commerce";
const ID = "11111111-1111-4111-8111-111111111111";
const WINDOW = {
  startsAt: "2026-12-01T00:00:00.000Z",
  endsAt: "2026-12-31T00:00:00.000Z"
};

type Operation = {
  method: string;
  route: string;
  /** Missing where the route reads the body itself. */
  validate?: (body: unknown) => { valid: boolean };
  /** Bodies that work. Together they name every field the contract offers. */
  accepted: Record<string, unknown>[];
  /** Bodies that never work: a required field is missing, nothing changes, or a value has a wrong type. */
  refused: Record<string, unknown>[];
};

/** Each field alone: every change of one field works. */
const each = (changes: Record<string, unknown>): Record<string, unknown>[] =>
  Object.entries(changes).map(([name, value]) => ({ [name]: value }));

const without = (
  body: Record<string, unknown>,
  field: string
): Record<string, unknown> =>
  Object.fromEntries(Object.entries(body).filter(([name]) => name !== field));

/** A number where a text is expected: refused, never read as "no text". */
const numbersFor = (
  base: Record<string, unknown>,
  ...fields: string[]
): Record<string, unknown>[] =>
  fields.map((field) => ({ ...base, [field]: 5 }));

const SLIDER = { title: "Promo Akhir Tahun", mediaObjectId: ID };
const SLIDER_OPTIONS = {
  subtitle: "Diskon sampai 30%",
  linkUrl: "https://example.com/promo",
  buttonText: "Belanja",
  sortOrder: 2,
  isActive: false,
  ...WINDOW
};

const POPUP = { title: "Selamat datang" };
const POPUP_OPTIONS = {
  body: "Gratis ongkir minggu ini.",
  mediaObjectId: ID,
  linkUrl: "https://example.com/ongkir",
  buttonText: "Lihat",
  frequency: "once_per_session",
  isActive: false,
  ...WINDOW
};

const TESTIMONIAL = { authorName: "Pelanggan Contoh", body: "Kopinya segar." };
const TESTIMONIAL_OPTIONS = {
  authorRole: "Barista",
  rating: 4,
  avatarMediaObjectId: ID,
  isActive: false,
  sortOrder: 1
};

const VOUCHER = {
  code: "HEMAT10",
  name: "Hemat 10%",
  type: "percentage",
  value: "10.00",
  ...WINDOW
};
const VOUCHER_OPTIONS = {
  description: "Untuk semua produk.",
  minOrder: "50000.00",
  maxDiscount: "15000.00",
  quota: 100,
  isPublic: true
};

const FLASH_SALE = { name: "Sale Malam", slug: "sale-malam", ...WINDOW };
const FLASH_PRODUCT = { productId: ID, salePrice: "99000.00", quota: 10 };

const OPERATIONS: Operation[] = [
  {
    method: "post",
    route: `${BASE}/sliders`,
    validate: validateCreateSliderInput,
    accepted: [
      SLIDER,
      { ...SLIDER, ...SLIDER_OPTIONS },
      {
        ...SLIDER,
        subtitle: null,
        linkUrl: null,
        buttonText: null,
        startsAt: null,
        endsAt: null
      }
    ],
    refused: [
      without(SLIDER, "title"),
      without(SLIDER, "mediaObjectId"),
      ...numbersFor(SLIDER, "subtitle", "linkUrl", "buttonText")
    ]
  },
  {
    method: "patch",
    route: `${BASE}/sliders/{id}`,
    validate: validateUpdateSliderInput,
    accepted: each({ ...SLIDER, ...SLIDER_OPTIONS }),
    refused: [{}, ...numbersFor({}, "subtitle", "linkUrl", "buttonText")]
  },
  {
    method: "post",
    route: `${BASE}/popups`,
    validate: validateCreatePopupInput,
    accepted: [
      POPUP,
      { ...POPUP, ...POPUP_OPTIONS },
      {
        ...POPUP,
        body: null,
        mediaObjectId: null,
        linkUrl: null,
        buttonText: null,
        startsAt: null,
        endsAt: null
      }
    ],
    refused: [{}, ...numbersFor(POPUP, "body", "linkUrl", "buttonText")]
  },
  {
    method: "patch",
    route: `${BASE}/popups/{id}`,
    validate: validateUpdatePopupInput,
    accepted: each({ ...POPUP, ...POPUP_OPTIONS }),
    refused: [{}, ...numbersFor({}, "body", "linkUrl", "buttonText")]
  },
  {
    method: "post",
    route: `${BASE}/testimonials`,
    validate: validateCreateTestimonialInput,
    accepted: [
      TESTIMONIAL,
      { ...TESTIMONIAL, ...TESTIMONIAL_OPTIONS },
      { ...TESTIMONIAL, authorRole: null, avatarMediaObjectId: null }
    ],
    refused: [
      without(TESTIMONIAL, "authorName"),
      without(TESTIMONIAL, "body"),
      ...numbersFor(TESTIMONIAL, "authorRole", "body")
    ]
  },
  {
    method: "patch",
    route: `${BASE}/testimonials/{id}`,
    validate: validateUpdateTestimonialInput,
    accepted: each({ ...TESTIMONIAL, ...TESTIMONIAL_OPTIONS }),
    refused: [{}, ...numbersFor({}, "authorRole", "body")]
  },
  {
    method: "post",
    route: `${BASE}/vouchers`,
    validate: validateCreateVoucherInput,
    accepted: [
      VOUCHER,
      { ...VOUCHER, ...VOUCHER_OPTIONS },
      { ...VOUCHER, description: null, maxDiscount: null }
    ],
    refused: [
      ...Object.keys(VOUCHER).map((field) => without(VOUCHER, field)),
      ...numbersFor(VOUCHER, "description", "value")
    ]
  },
  {
    method: "patch",
    route: `${BASE}/vouchers/{id}`,
    validate: validateUpdateVoucherInput,
    accepted: each({
      ...VOUCHER,
      ...VOUCHER_OPTIONS,
      status: "inactive"
    }),
    refused: [{}, ...numbersFor({}, "description", "value")]
  },
  {
    method: "post",
    route: `${BASE}/vouchers/validate`,
    accepted: [
      { code: "HEMAT10", subtotal: "200000.00" },
      { code: "HEMAT10", subtotal: "200000.00", shippingCost: "9000.00" }
    ],
    refused: [
      { code: "HEMAT10" },
      { subtotal: "200000.00" },
      { code: "HEMAT10", subtotal: 200000 },
      { code: "HEMAT10", subtotal: "200000.00", shippingCost: null }
    ]
  },
  {
    method: "post",
    route: `${BASE}/flash-sales`,
    validate: validateCreateFlashSaleInput,
    accepted: [FLASH_SALE, { ...FLASH_SALE, status: "scheduled" }],
    refused: [
      ...Object.keys(FLASH_SALE).map((field) => without(FLASH_SALE, field)),
      { ...FLASH_SALE, status: "active" }
    ]
  },
  {
    method: "patch",
    route: `${BASE}/flash-sales/{id}`,
    validate: validateUpdateFlashSaleInput,
    accepted: each({ ...FLASH_SALE, status: "draft" }),
    refused: [{}, { status: "ended" }]
  },
  {
    method: "post",
    route: `${BASE}/flash-sales/{id}/products`,
    validate: validateCreateFlashSaleProductInput,
    accepted: [
      FLASH_PRODUCT,
      { ...FLASH_PRODUCT, variantId: ID, sortOrder: 1 },
      { ...FLASH_PRODUCT, variantId: null }
    ],
    refused: Object.keys(FLASH_PRODUCT).map((field) =>
      without(FLASH_PRODUCT, field)
    )
  },
  {
    method: "patch",
    route: `${BASE}/flash-sales/{id}/products/{productRowId}`,
    validate: validateUpdateFlashSaleProductInput,
    accepted: each({ salePrice: "89000.00", quota: 5, sortOrder: 2 }),
    refused: [{}, { salePrice: 5 }]
  }
];

describe("the marketing request bodies: contract and validator", () => {
  for (const operation of OPERATIONS) {
    const { method, route, validate, accepted, refused } = operation;
    const name = `${method.toUpperCase()} ${route.slice(BASE.length)}`;
    // Read here and not in a test: the first call parses the whole contract.
    const offered = requestFields(method, route);
    const server = (body: unknown, otherwise: boolean): boolean =>
      validate ? validate(body).valid : otherwise;

    test(`${name}: a body that works is in the contract`, () => {
      expect(accepted.map((body) => server(body, true))).toEqual(
        accepted.map(() => true)
      );
      expect(
        accepted.map((body) => requestProblem(method, route, body))
      ).toEqual(accepted.map(() => null));
    });

    test(`${name}: every field on offer works`, () => {
      expect(offered).toEqual(
        [...new Set(accepted.flatMap((body) => Object.keys(body)))].sort()
      );
    });

    test(`${name}: a body that never works is refused by both`, () => {
      expect(
        refused.map((body) => ({
          validator: server(body, false),
          contract: requestProblem(method, route, body) === null
        }))
      ).toEqual(refused.map(() => ({ validator: false, contract: false })));
    });
  }
});
