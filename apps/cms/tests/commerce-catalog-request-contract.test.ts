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
  /** Bodies that never work: a required field is missing, nothing changes, or a field is fixed. */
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
    accepted: Object.entries(ATTRIBUTE_CHANGES).map(([name, value]) => ({
      [name]: value
    })),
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
      ...SIZE_TABLES.map((table) => ({ ...PRODUCT, ...table }))
    ],
    refused: Object.keys(PRODUCT).map((field) => without(PRODUCT, field))
  },
  {
    method: "patch",
    route: `${BASE}/products/{id}`,
    validate: validateUpdateProductInput,
    accepted: [
      { ...PRODUCT, ...PRODUCT_OPTIONS, status: "active" },
      BUNDLE,
      ...SIZE_TABLES
    ],
    refused: [{}]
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
