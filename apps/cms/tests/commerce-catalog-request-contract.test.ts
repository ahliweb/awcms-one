/**
 * The request bodies of the store's catalog: the contract beside the validator
 * that reads them (issue #724). A client that follows the contract can send
 * every body that works, is told what a body must hold, and is offered no field
 * that is always refused.
 *
 * Bodies only. Whether an id exists is checked further on, in the handlers that
 * `integration/commerce-catalog-contract.integration.test.ts` calls.
 */
import { describe, expect, test } from "bun:test";

import {
  validateCreateAttributeDefinition,
  validateUpdateAttributeDefinition
} from "../src/modules/commerce/domain/attribute-definition";
import { validateAssignBarcodeInput } from "../src/modules/commerce/domain/barcode";
import { validateSetDepositPolicyInput } from "../src/modules/commerce/domain/booking-adapter";
import {
  validateCreateCategoryInput,
  validateUpdateCategoryInput
} from "../src/modules/commerce/domain/category-validation";
import {
  validateCreateProductImageInput,
  validateUpdateProductImageInput
} from "../src/modules/commerce/domain/product-image-validation";
import {
  validateCreateProductInput,
  validateUpdateProductInput
} from "../src/modules/commerce/domain/product-validation";
import {
  validateCreateProductVariantInput,
  validateUpdateProductVariantInput
} from "../src/modules/commerce/domain/product-variant-validation";
import {
  requestFields,
  requestProblem
} from "./support/commerce-request-conformance";

const BASE = "/api/v1/commerce";
const ID = "11111111-1111-4111-8111-111111111111";

type Operation = {
  method: string;
  route: string;
  validate: (body: unknown) => { valid: boolean };
  /** Bodies that work. Together they name every field the contract offers. */
  accepted: Record<string, unknown>[];
  /** Bodies that never work: a required field is missing, nothing changes, a field is fixed, or a value is no text. */
  refused: Record<string, unknown>[];
};

const ATTRIBUTE_CHANGES = {
  label: "Sangrai",
  labels: { en: "Roast" },
  constraints: { minLength: 1, maxLength: 80 },
  appliesTo: "both",
  isSearchable: true,
  isFilterable: true,
  visibleAdmin: true,
  visiblePublic: true,
  sortOrder: 3
};

const VARIANT_OPTIONS = {
  colorHex: "#553311",
  imageMediaObjectId: ID,
  sku: "KOPI-001-H",
  price: "126000.00",
  priceLevel2: "121000.00",
  priceLevel3: "116000.00",
  priceLevel4: "111000.00",
  stock: 12,
  weightGrams: 260,
  sortOrder: 1
};

const PRODUCT = {
  sku: "KOPI-001",
  name: "Kopi Robusta 250g",
  slug: "kopi-robusta",
  price: "125000.00"
};

const PRODUCT_OPTIONS = {
  categoryId: ID,
  type: "physical",
  description: "Kopi sangrai.",
  digitalNote: "Catatan.",
  downloadLink: "https://files.example.com/kopi.pdf",
  taxCategoryCode: "standard",
  discountPercent: 10,
  stock: 25,
  label: "Baru",
  labelColor: "#aa3300",
  priceLevel2: "120000.00",
  priceLevel3: "115000.00",
  priceLevel4: "110000.00",
  costPrice: "80000.00",
  minPurchase: 2,
  weightGrams: 250,
  manualRating: "4.5",
  manualSoldCount: 7,
  withInsurance: true,
  insuranceRequired: true,
  insuranceFee: "2500.00",
  promoBannerShow: true,
  promoBannerTitle: "Promo",
  promoBannerSubtitle: "Akhir tahun",
  promoBannerBadge: "10%",
  promoBannerIcon: "tag",
  promoBannerColor: "#004488",
  sizeChartType: "image",
  sizeChartMediaId: ID,
  serviceForm: [{ id: "note", type: "text", label: "Catatan", required: true }],
  subscriptionPeriod: "month",
  allowDp: false,
  allowFreeShipping: false,
  variantAttributes: [{ name: "Giling", options: [{ name: "Halus" }] }],
  isFeatured: true,
  isRecommended: true
};

const SIZE_TABLES = [
  { sizeChartType: "table", sizeChartDetails: { S: { chest: 90 } } },
  { sizeChartType: "table", sizeChartDetails: [{ size: "S", chest: 90 }] }
];

const BUNDLE = {
  kind: "bundle",
  bundlePricing: "derived",
  bundleDiscountPercent: "5",
  bundleComponents: [{ sku: "TEH-001", quantity: 2 }]
};

// The one percentage that may be a JSON number as well as a text.
const BUNDLE_BY_NUMBER = { ...BUNDLE, bundleDiscountPercent: 5 };

// Texts that may be empty. A value of another type is no way to empty them.
const NO_TEXTS = [{ description: 5 }, { digitalNote: 5 }];

const without = (
  body: Record<string, unknown>,
  field: string
): Record<string, unknown> =>
  Object.fromEntries(Object.entries(body).filter(([name]) => name !== field));

const OPERATIONS: Operation[] = [
  {
    method: "post",
    route: `${BASE}/attributes`,
    validate: validateCreateAttributeDefinition,
    accepted: [
      { key: "roast", valueType: "text", label: "Sangrai" },
      { key: "roast", valueType: "text", ...ATTRIBUTE_CHANGES }
    ],
    refused: ["key", "valueType", "label"].map((field) =>
      without({ key: "roast", valueType: "text", label: "Sangrai" }, field)
    )
  },
  {
    method: "patch",
    route: `${BASE}/attributes/{id}`,
    validate: (body) => validateUpdateAttributeDefinition(body, "text"),
    accepted: [
      {},
      ...Object.entries(ATTRIBUTE_CHANGES).map(([name, value]) => ({
        [name]: value
      }))
    ],
    refused: [{ key: "roast" }, { label: "Sangrai", valueType: "text" }]
  },
  {
    method: "post",
    route: `${BASE}/products/{id}/variants`,
    validate: validateCreateProductVariantInput,
    accepted: [
      { name: "Giling", value: "Halus" },
      { name: "Giling", value: "Halus", ...VARIANT_OPTIONS }
    ],
    refused: [{ name: "Giling" }, { value: "Halus" }, VARIANT_OPTIONS]
  },
  {
    method: "patch",
    route: `${BASE}/products/{id}/variants/{variantId}`,
    validate: validateUpdateProductVariantInput,
    accepted: Object.entries({
      name: "Giling",
      value: "Halus",
      ...VARIANT_OPTIONS
    }).map(([name, value]) => ({ [name]: value })),
    refused: [{}]
  },
  {
    method: "post",
    route: `${BASE}/products`,
    validate: validateCreateProductInput,
    accepted: [
      PRODUCT,
      { ...PRODUCT, ...PRODUCT_OPTIONS },
      { ...PRODUCT, ...BUNDLE },
      { ...PRODUCT, ...BUNDLE_BY_NUMBER },
      ...SIZE_TABLES.map((table) => ({ ...PRODUCT, ...table }))
    ],
    refused: [
      ...Object.keys(PRODUCT).map((field) => without(PRODUCT, field)),
      ...NO_TEXTS.map((text) => ({ ...PRODUCT, ...text }))
    ]
  },
  {
    method: "patch",
    route: `${BASE}/products/{id}`,
    validate: validateUpdateProductInput,
    accepted: [
      { ...PRODUCT, ...PRODUCT_OPTIONS, status: "active" },
      BUNDLE,
      BUNDLE_BY_NUMBER,
      ...SIZE_TABLES
    ],
    refused: [{}, ...NO_TEXTS]
  },
  {
    method: "post",
    route: `${BASE}/categories`,
    validate: validateCreateCategoryInput,
    accepted: [
      { name: "Kopi", slug: "kopi" },
      { name: "Kopi", slug: "kopi", parentId: ID, icon: "coffee" }
    ],
    refused: [{ name: "Kopi" }, { slug: "kopi" }]
  },
  {
    method: "patch",
    route: `${BASE}/categories/{id}`,
    validate: validateUpdateCategoryInput,
    accepted: [{ name: "Kopi" }, { slug: "kopi" }, { icon: null }],
    refused: [{}]
  },
  {
    method: "post",
    route: `${BASE}/products/{id}/images`,
    validate: validateCreateProductImageInput,
    accepted: [
      { mediaObjectId: ID },
      { mediaObjectId: ID, altText: "Kemasan depan", sortOrder: 2 }
    ],
    refused: [{ altText: "Kemasan depan" }]
  },
  {
    method: "patch",
    route: `${BASE}/products/{id}/images/{imageId}`,
    validate: validateUpdateProductImageInput,
    accepted: [{ altText: null }, { sortOrder: 2 }],
    refused: [{}]
  },
  {
    method: "put",
    route: `${BASE}/products/{id}/deposit-policy`,
    validate: validateSetDepositPolicyInput,
    accepted: [
      { kind: "full" },
      { kind: "percent", percent: "30" },
      { kind: "percent", percent: 30 },
      { kind: "fixed", fixedAmount: "50000.00" }
    ],
    refused: [{ percent: "30" }, { kind: "fixed", amount: "50000.00" }]
  },
  {
    method: "put",
    route: `${BASE}/barcodes`,
    validate: validateAssignBarcodeInput,
    accepted: [
      { productId: ID, barcode: "KOPI-001" },
      { productId: ID, variantId: ID, barcode: null }
    ],
    refused: [{ productId: ID }, { barcode: "KOPI-001" }]
  }
];

describe("the catalog's request bodies: contract and validator", () => {
  for (const operation of OPERATIONS) {
    const { method, route, validate, accepted, refused } = operation;
    const name = `${method.toUpperCase()} ${route.slice(BASE.length)}`;
    // Read here and not in a test: the first call parses the whole contract.
    const offered = requestFields(method, route);

    test(`${name}: a body that works is in the contract`, () => {
      expect(accepted.map((body) => validate(body).valid)).toEqual(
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
          validator: validate(body).valid,
          contract: requestProblem(method, route, body) === null
        }))
      ).toEqual(refused.map(() => ({ validator: false, contract: false })));
    });
  }
});
