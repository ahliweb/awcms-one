/**
 * Provider-side response conformance of the store's catalog operations (issue
 * #724): the REAL handlers of `/api/v1/commerce/{categories, products,
 * attributes, barcodes}` answer, and each answer (status and body) is checked
 * against the generated OpenAPI bundle. So is each JSON body that they accept.
 *
 * The data is seeded through the handlers themselves, except media objects,
 * whose upload needs outside storage: those are inserted as `verified` rows, the
 * same way the other media suites do it. Two states are covered where an
 * operation has optional parts: everything set, and everything null or empty.
 *
 * It claims nothing about authorization or tenant isolation.
 *
 * Gated on `DATABASE_URL`.
 */
import { afterAll, beforeAll, describe, expect, test } from "bun:test";
import { randomBytes } from "node:crypto";
import { readFileSync } from "node:fs";
import path from "node:path";
import type { APIRoute } from "astro";
import { parse as parseYaml } from "yaml";

import {
  createCookieJar,
  ensureHandlerDatabaseReady,
  getHandlerAdminSql,
  integrationEnabled,
  invoke,
  resetHandlerDatabase,
  teardownHandlerDatabase
} from "./harness";
import { requestProblem } from "../support/commerce-request-conformance";
import { assertResponseConforms } from "../support/contract-conformance";
import { POST as setupInitialize } from "../../src/pages/api/v1/setup/initialize";
import { POST as authLogin } from "../../src/pages/api/v1/auth/login";
import { PATCH as patchModuleSettings } from "../../src/pages/api/v1/tenant/modules/[moduleKey]/settings";
import * as categories from "../../src/pages/api/v1/commerce/categories/index";
import * as category from "../../src/pages/api/v1/commerce/categories/[id]";
import * as categoryRestore from "../../src/pages/api/v1/commerce/categories/[id]/restore";
import * as products from "../../src/pages/api/v1/commerce/products/index";
import * as product from "../../src/pages/api/v1/commerce/products/[id]";
import * as productBySlug from "../../src/pages/api/v1/commerce/products/by-slug/[slug]";
import * as productRestore from "../../src/pages/api/v1/commerce/products/[id]/restore";
import * as productExport from "../../src/pages/api/v1/commerce/products/export.csv";
import * as productImport from "../../src/pages/api/v1/commerce/products/import";
import * as productAttributes from "../../src/pages/api/v1/commerce/products/[id]/attributes";
import * as depositPolicy from "../../src/pages/api/v1/commerce/products/[id]/deposit-policy";
import * as protectedMedia from "../../src/pages/api/v1/commerce/products/[id]/protected-media";
import * as images from "../../src/pages/api/v1/commerce/products/[id]/images/index";
import * as image from "../../src/pages/api/v1/commerce/products/[id]/images/[imageId]";
import * as variants from "../../src/pages/api/v1/commerce/products/[id]/variants/index";
import * as variant from "../../src/pages/api/v1/commerce/products/[id]/variants/[variantId]";
import * as variantAttributes from "../../src/pages/api/v1/commerce/products/[id]/variants/[variantId]/attributes";
import * as attributes from "../../src/pages/api/v1/commerce/attributes/index";
import * as attribute from "../../src/pages/api/v1/commerce/attributes/[id]";
import * as barcodes from "../../src/pages/api/v1/commerce/barcodes/index";
import * as barcodeLookup from "../../src/pages/api/v1/commerce/barcodes/lookup";

const BASE = "/api/v1/commerce";

/** The operations under test: operationId -> method and contract route. */
const OPERATIONS = {
  listCommerceCategories: ["get", "/categories"],
  createCommerceCategory: ["post", "/categories"],
  getCommerceCategory: ["get", "/categories/{id}"],
  updateCommerceCategory: ["patch", "/categories/{id}"],
  deleteCommerceCategory: ["delete", "/categories/{id}"],
  restoreCommerceCategory: ["post", "/categories/{id}/restore"],
  listCommerceProducts: ["get", "/products"],
  createCommerceProduct: ["post", "/products"],
  getCommerceProduct: ["get", "/products/{id}"],
  updateCommerceProduct: ["patch", "/products/{id}"],
  deleteCommerceProduct: ["delete", "/products/{id}"],
  restoreCommerceProduct: ["post", "/products/{id}/restore"],
  getCommerceProductBySlug: ["get", "/products/by-slug/{slug}"],
  exportCommerceProductsCsv: ["get", "/products/export.csv"],
  importCommerceProductsCsv: ["post", "/products/import"],
  getCommerceProductAttributes: ["get", "/products/{id}/attributes"],
  setCommerceProductAttributes: ["put", "/products/{id}/attributes"],
  setCommerceVariantAttributes: [
    "put",
    "/products/{id}/variants/{variantId}/attributes"
  ],
  getCommerceProductDepositPolicy: ["get", "/products/{id}/deposit-policy"],
  setCommerceProductDepositPolicy: ["put", "/products/{id}/deposit-policy"],
  setCommerceProductProtectedMedia: ["put", "/products/{id}/protected-media"],
  clearCommerceProductProtectedMedia: [
    "delete",
    "/products/{id}/protected-media"
  ],
  createCommerceProductImage: ["post", "/products/{id}/images"],
  updateCommerceProductImage: ["patch", "/products/{id}/images/{imageId}"],
  deleteCommerceProductImage: ["delete", "/products/{id}/images/{imageId}"],
  createCommerceProductVariant: ["post", "/products/{id}/variants"],
  updateCommerceProductVariant: [
    "patch",
    "/products/{id}/variants/{variantId}"
  ],
  deleteCommerceProductVariant: [
    "delete",
    "/products/{id}/variants/{variantId}"
  ],
  listCommerceAttributeDefinitions: ["get", "/attributes"],
  createCommerceAttributeDefinition: ["post", "/attributes"],
  getCommerceAttributeDefinition: ["get", "/attributes/{id}"],
  updateCommerceAttributeDefinition: ["patch", "/attributes/{id}"],
  deleteCommerceAttributeDefinition: ["delete", "/attributes/{id}"],
  listCommerceBarcodes: ["get", "/barcodes"],
  assignCommerceBarcode: ["put", "/barcodes"],
  lookupCommerceBarcode: ["get", "/barcodes/lookup"]
} as const;

type OperationId = keyof typeof OPERATIONS;

// Built at runtime: GitGuardian scans every committed literal.
const OWNER_PASSWORD = randomBytes(12).toString("hex") + "-Aa1!";

let ready = false;
let tenantId = "";
let token = "";

const answered = new Set<OperationId>();
let mismatches: string[] = [];

type CallOptions = {
  params?: Record<string, string>;
  query?: string;
  body?: unknown;
  /** A `text/csv` request body, sent as it is. */
  csv?: string;
  idempotent?: boolean;
  status?: number;
};

function headers(extra: Record<string, string> = {}): Record<string, string> {
  return {
    "content-type": "application/json",
    "x-awcms-tenant-id": tenantId,
    authorization: `Bearer ${token}`,
    ...extra
  };
}

/** `invoke` sends JSON and reads JSON; the two CSV operations need neither. */
async function raw(
  handler: APIRoute,
  method: string,
  url: string,
  requestHeaders: Record<string, string>,
  body?: string
): Promise<{ status: number; response: Response; text: string }> {
  const target = new URL(`http://integration.test${url}`);
  const response = await handler({
    request: new Request(target, { method, headers: requestHeaders, body }),
    url: target,
    params: {},
    locals: { correlationId: crypto.randomUUID() },
    cookies: createCookieJar(),
    clientAddress: "127.0.0.1"
  } as never);

  return {
    status: response.status,
    response,
    text: await response.clone().text()
  };
}

/** Calls one operation and records where its body or its answer leaves the contract. */
async function call(
  id: OperationId,
  handler: APIRoute | undefined,
  options: CallOptions = {}
): Promise<any> {
  const [method, template] = OPERATIONS[id];
  const route = `${BASE}${template}`;
  const concrete = route.replace(
    /\{(\w+)\}/g,
    (_, name: string) => options.params?.[name] ?? `missing-${name}`
  );
  const url = `${concrete}${options.query ? `?${options.query}` : ""}`;
  const extra: Record<string, string> = options.idempotent
    ? { "idempotency-key": crypto.randomUUID() }
    : {};

  let status: number;
  let body: any;
  if (options.csv !== undefined) {
    const result = await raw(
      handler!,
      method.toUpperCase(),
      url,
      headers({ ...extra, "content-type": "text/csv; charset=utf-8" }),
      options.csv
    );
    status = result.status;
    body = JSON.parse(result.text);
  } else {
    const result = await invoke(handler!, {
      method: method.toUpperCase(),
      path: url,
      headers: headers(extra),
      params: options.params,
      body: options.body,
      locals: { correlationId: crypto.randomUUID() }
    });
    status = result.status;
    body = result.body;
  }

  const expected = options.status ?? (method === "post" ? 201 : 200);
  if (status !== expected) {
    throw new Error(
      `${id}: expected ${expected}, got ${status} ${JSON.stringify(body)}`
    );
  }
  answered.add(id);
  if (options.body !== undefined) {
    const problem = requestProblem(method, route, options.body);
    if (problem) mismatches.push(problem);
  }
  try {
    assertResponseConforms(method, route, { status, body });
  } catch (error) {
    mismatches.push((error as Error).message);
  }

  return body.data;
}

function expectNoMismatch(): void {
  const found = mismatches;
  mismatches = [];
  expect(found).toEqual([]);
}

/** A live, `verified` media object; a private one has no public URL. */
async function seedMedia(visibility: "public" | "private"): Promise<string> {
  const id = crypto.randomUUID();
  const objectKey = `news-media/${tenantId}/2026/01/${id}.jpg`;
  const actor = crypto.randomUUID();
  await getHandlerAdminSql()`
    INSERT INTO awcms_news_media_objects
      (id, tenant_id, bucket_name, object_key, public_url, visibility,
       mime_type, size_bytes, checksum_sha256, status, created_by_tenant_user_id)
    VALUES
      (${id}, ${tenantId}, 'test-bucket', ${objectKey},
       ${visibility === "public" ? `https://media.example.com/${objectKey}` : null},
       ${visibility}, 'image/jpeg', 10, ${"a".repeat(64)}, 'verified', ${actor})
  `;
  return id;
}

async function bootstrap(): Promise<void> {
  const loginIdentifier = "catalog-contract@example.com";
  const setup = await invoke<{ data: { tenantId: string } }>(setupInitialize, {
    method: "POST",
    path: "/api/v1/setup/initialize",
    headers: { "content-type": "application/json" },
    body: {
      tenantName: "Toko Contoh",
      tenantCode: "toko-contoh",
      officeCode: "hq",
      officeName: "HQ",
      ownerLoginIdentifier: loginIdentifier,
      ownerPassword: OWNER_PASSWORD,
      ownerDisplayName: "Owner"
    }
  });
  expect(setup.status).toBe(200);
  tenantId = setup.body.data.tenantId;

  const login = await invoke<{ data: { token: string } }>(authLogin, {
    method: "POST",
    path: "/api/v1/auth/login",
    headers: {
      "content-type": "application/json",
      "x-awcms-tenant-id": tenantId
    },
    body: { loginIdentifier, password: OWNER_PASSWORD },
    cookies: createCookieJar()
  });
  expect(login.status).toBe(200);
  token = login.body.data.token;

  // `barcode` and `booking` default OFF.
  const settings = await invoke(patchModuleSettings, {
    method: "PATCH",
    path: "/api/v1/tenant/modules/commerce/settings",
    headers: headers(),
    params: { moduleKey: "commerce" },
    body: { features: { barcode: true, booking: true } }
  });
  expect(settings.status).toBe(200);
}

const suite = integrationEnabled ? describe : describe.skip;
const TIMEOUT = 240_000;

suite("catalog operations answer what the contract declares", () => {
  // Filled by the scenarios below, which run in order.
  const ids = {
    category: "",
    childCategory: "",
    definitions: [] as string[],
    bare: "",
    full: "",
    variant: "",
    bareVariant: ""
  };

  beforeAll(async () => {
    ready = await ensureHandlerDatabaseReady();
    if (!ready) return;
    await resetHandlerDatabase();
    await bootstrap();
  }, TIMEOUT);

  afterAll(async () => {
    if (ready) await teardownHandlerDatabase();
  });

  test(
    "categories",
    async () => {
      if (!ready) return;
      await call("listCommerceCategories", categories.GET);

      const root = await call("createCommerceCategory", categories.POST, {
        body: { name: "Minuman", slug: "minuman" }
      });
      ids.category = root.id;
      const child = await call("createCommerceCategory", categories.POST, {
        body: {
          name: "Kopi",
          slug: "kopi",
          parentId: root.id,
          icon: "coffee"
        }
      });
      ids.childCategory = child.id;

      const params = { id: child.id };
      await call("listCommerceCategories", categories.GET);
      await call("getCommerceCategory", category.GET, { params });
      await call("getCommerceCategory", category.GET, {
        params: { id: root.id }
      });
      await call("updateCommerceCategory", category.PATCH, {
        params,
        body: { name: "Kopi Bubuk", icon: null }
      });
      await call("deleteCommerceCategory", category.DELETE, { params });
      await call("restoreCommerceCategory", categoryRestore.POST, {
        params,
        status: 200
      });
      expectNoMismatch();
    },
    TIMEOUT
  );

  test(
    "attribute definitions",
    async () => {
      if (!ready) return;
      await call("listCommerceAttributeDefinitions", attributes.GET);

      const bodies = [
        { key: "origin", label: "Asal", valueType: "text" },
        {
          key: "roast",
          label: "Sangrai",
          labels: { id: "Sangrai", en: "Roast" },
          valueType: "enum",
          constraints: {
            options: [{ value: "medium", label: "Medium" }, { value: "dark" }]
          },
          appliesTo: "both",
          isFilterable: true,
          visiblePublic: true
        },
        {
          key: "altitude",
          label: "Ketinggian",
          valueType: "integer",
          constraints: { min: "0", max: "3000" },
          appliesTo: "both",
          visiblePublic: true
        },
        {
          key: "acidity",
          label: "Keasaman",
          valueType: "decimal",
          constraints: { scale: 2 },
          visiblePublic: true
        },
        {
          key: "organic",
          label: "Organik",
          valueType: "boolean",
          visiblePublic: true
        },
        {
          key: "harvest",
          label: "Panen",
          valueType: "date",
          visiblePublic: true
        }
      ];
      for (const body of bodies) {
        const definition = await call(
          "createCommerceAttributeDefinition",
          attributes.POST,
          { body }
        );
        ids.definitions.push(definition.id);
      }

      await call("listCommerceAttributeDefinitions", attributes.GET);
      const params = { id: ids.definitions[0]! };
      await call("getCommerceAttributeDefinition", attribute.GET, { params });
      await call("getCommerceAttributeDefinition", attribute.GET, {
        params: { id: ids.definitions[1]! }
      });
      await call("updateCommerceAttributeDefinition", attribute.PATCH, {
        params,
        body: {
          label: "Daerah asal",
          labels: { id: "Daerah asal" },
          constraints: { minLength: 1, maxLength: 80 }
        }
      });
      expectNoMismatch();
    },
    TIMEOUT
  );

  test(
    "products without any optional part",
    async () => {
      if (!ready) return;
      await call("listCommerceProducts", products.GET);

      const bare = await call("createCommerceProduct", products.POST, {
        body: {
          sku: "TEH-001",
          name: "Teh Hijau",
          slug: "teh-hijau",
          price: "20000.00"
        }
      });
      ids.bare = bare.id;
      const params = { id: bare.id };

      await call("listCommerceProducts", products.GET);
      await call("getCommerceProduct", product.GET, { params });
      await call("getCommerceProductBySlug", productBySlug.GET, {
        params: { slug: "teh-hijau" }
      });
      await call("updateCommerceProduct", product.PATCH, {
        params,
        body: { name: "Teh Hijau Daun" }
      });
      await call("getCommerceProductAttributes", productAttributes.GET, {
        params
      });
      await call("getCommerceProductDepositPolicy", depositPolicy.GET, {
        params
      });
      expectNoMismatch();
    },
    TIMEOUT
  );

  test(
    "a product with variants, images, sizes, attributes and a sale price",
    async () => {
      if (!ready) return;
      const sizeChart = await seedMedia("public");
      const picture = await seedMedia("public");

      const full = await call("createCommerceProduct", products.POST, {
        body: {
          categoryId: ids.category,
          type: "physical",
          sku: "KOPI-001",
          name: "Kopi Robusta 250g",
          slug: "kopi-robusta",
          description: "Kopi sangrai.",
          digitalNote: "Catatan.",
          price: "125000.00",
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
          sizeChartMediaId: sizeChart,
          serviceForm: [
            { id: "note", type: "text", label: "Catatan", required: false },
            {
              id: "grind",
              type: "select",
              label: "Giling",
              required: true,
              options: ["Halus", "Kasar"]
            }
          ],
          subscriptionPeriod: "month",
          allowFreeShipping: false,
          variantAttributes: [
            {
              name: "Giling",
              options: [
                { name: "Halus", description: "Untuk tubruk" },
                { name: "Kasar" }
              ]
            }
          ],
          isFeatured: true,
          isRecommended: true
        }
      });
      ids.full = full.id;
      const params = { id: full.id };

      const set = await call("createCommerceProductVariant", variants.POST, {
        params,
        body: {
          name: "Giling",
          value: "Halus",
          colorHex: "#553311",
          imageMediaObjectId: picture,
          sku: "KOPI-001-H",
          price: "126000.00",
          priceLevel2: "121000.00",
          priceLevel3: "116000.00",
          priceLevel4: "111000.00",
          stock: 12,
          weightGrams: 260,
          sortOrder: 1
        }
      });
      ids.variant = set.id;
      const unset = await call("createCommerceProductVariant", variants.POST, {
        params,
        body: { name: "Giling", value: "Kasar" }
      });
      ids.bareVariant = unset.id;

      await call("updateCommerceProductVariant", variant.PATCH, {
        params: { id: full.id, variantId: set.id },
        body: { stock: 11 }
      });
      await call("updateCommerceProductVariant", variant.PATCH, {
        params: { id: full.id, variantId: unset.id },
        body: { stock: 3 }
      });

      const firstImage = await call("createCommerceProductImage", images.POST, {
        params,
        body: {
          mediaObjectId: picture,
          altText: "Kemasan",
          sortOrder: 1
        }
      });
      const secondImage = await call(
        "createCommerceProductImage",
        images.POST,
        { params, body: { mediaObjectId: sizeChart } }
      );
      await call("updateCommerceProductImage", image.PATCH, {
        params: { id: full.id, imageId: firstImage.id },
        body: { altText: "Kemasan depan" }
      });
      await call("updateCommerceProductImage", image.PATCH, {
        params: { id: full.id, imageId: secondImage.id },
        body: { altText: null, sortOrder: 2 }
      });

      await call("setCommerceProductAttributes", productAttributes.PUT, {
        params,
        status: 200,
        body: {
          attributes: {
            origin: "Lampung",
            roast: "medium",
            altitude: 900,
            acidity: "3.25",
            organic: true,
            harvest: "2026-06-01"
          }
        }
      });
      await call("setCommerceVariantAttributes", variantAttributes.PUT, {
        params: { id: full.id, variantId: set.id },
        status: 200,
        body: { attributes: { roast: "dark", altitude: 950 } }
      });
      await call("getCommerceProductAttributes", productAttributes.GET, {
        params
      });

      await call("getCommerceProduct", product.GET, { params });
      await call("getCommerceProductBySlug", productBySlug.GET, {
        params: { slug: "kopi-robusta" }
      });
      await call("listCommerceProducts", products.GET);
      await call("updateCommerceProduct", product.PATCH, {
        params,
        body: { status: "active" }
      });

      // The other size chart shape: a table, sent as an array of rows.
      await call("updateCommerceProduct", product.PATCH, {
        params,
        body: {
          sizeChartType: "table",
          sizeChartDetails: [{ size: "S", weight: "250" }]
        }
      });
      await call("getCommerceProduct", product.GET, { params });
      expectNoMismatch();
    },
    TIMEOUT
  );

  test(
    "bundle products, with and without a variant component",
    async () => {
      if (!ready) return;
      const bundle = await call("createCommerceProduct", products.POST, {
        body: {
          sku: "PAKET-001",
          name: "Paket Seduh",
          slug: "paket-seduh",
          price: "0.00",
          kind: "bundle",
          bundlePricing: "derived",
          bundleDiscountPercent: "5",
          bundleComponents: [
            { sku: "KOPI-001-H", quantity: 1 },
            { productId: ids.bare, quantity: 2 }
          ]
        }
      });
      await call("getCommerceProduct", product.GET, {
        params: { id: bundle.id }
      });

      const fixed = await call("createCommerceProduct", products.POST, {
        body: {
          sku: "PAKET-002",
          name: "Paket Teh",
          slug: "paket-teh",
          price: "35000.00",
          kind: "bundle",
          bundleComponents: [{ productId: ids.bare, quantity: 2 }]
        }
      });
      await call("getCommerceProduct", product.GET, {
        params: { id: fixed.id }
      });
      await call("listCommerceProducts", products.GET);
      expectNoMismatch();
    },
    TIMEOUT
  );

  test(
    "barcodes",
    async () => {
      if (!ready) return;
      await call("listCommerceBarcodes", barcodes.GET);
      await call("assignCommerceBarcode", barcodes.PUT, {
        status: 200,
        body: { productId: ids.bare, barcode: "4006381333931" }
      });
      await call("assignCommerceBarcode", barcodes.PUT, {
        status: 200,
        body: {
          productId: ids.full,
          variantId: ids.variant,
          barcode: "KOPI-H-1"
        }
      });
      await call("assignCommerceBarcode", barcodes.PUT, {
        status: 200,
        body: {
          productId: ids.full,
          variantId: ids.bareVariant,
          barcode: null
        }
      });
      await call("listCommerceBarcodes", barcodes.GET);
      await call("lookupCommerceBarcode", barcodeLookup.GET, {
        query: "code=4006381333931"
      });
      await call("lookupCommerceBarcode", barcodeLookup.GET, {
        query: "code=KOPI-H-1"
      });
      expectNoMismatch();
    },
    TIMEOUT
  );

  test(
    "deposit policy",
    async () => {
      if (!ready) return;
      const params = { id: ids.full };
      for (const body of [
        { kind: "percent", percent: "30" },
        { kind: "fixed", fixedAmount: "25000.00" }
      ]) {
        await call("setCommerceProductDepositPolicy", depositPolicy.PUT, {
          params,
          status: 200,
          body
        });
        await call("getCommerceProductDepositPolicy", depositPolicy.GET, {
          params
        });
      }
      await call("setCommerceProductDepositPolicy", depositPolicy.PUT, {
        params,
        status: 200,
        body: { kind: "full" }
      });
      expectNoMismatch();
    },
    TIMEOUT
  );

  test(
    "protected media",
    async () => {
      if (!ready) return;
      const params = { id: ids.full };
      const mediaObjectId = await seedMedia("private");
      await call("setCommerceProductProtectedMedia", protectedMedia.PUT, {
        params,
        status: 200,
        idempotent: true,
        body: { mediaObjectId }
      });
      await call("clearCommerceProductProtectedMedia", protectedMedia.DELETE, {
        params,
        idempotent: true
      });
      expectNoMismatch();
    },
    TIMEOUT
  );

  test(
    "CSV import and export",
    async () => {
      if (!ready) return;
      const route = `${BASE}/products/export.csv`;
      const exported = await raw(productExport.GET, "GET", route, headers());
      expect(exported.status).toBe(200);
      expect(exported.response.headers.get("content-type")).toStartWith(
        "text/csv"
      );
      answered.add("exportCommerceProductsCsv");
      // Not a JSON body: only the status is compared here.
      assertResponseConforms("get", route, { status: 200, body: undefined });

      const run = (csv: string, query?: string) =>
        call("importCommerceProductsCsv", productImport.POST, {
          csv,
          query,
          status: 200,
          idempotent: query === "mode=apply"
        });
      // A file-level problem, then a row without a SKU, then a clean apply.
      await run("nonsense\r\n1\r\n");
      await run("sku,name,slug,price\r\n,Tanpa SKU,tanpa-sku,1000\r\n");
      await run(
        "sku,name,slug,price\r\nGULA-001,Gula Aren,gula-aren,15000\r\n",
        "mode=apply"
      );
      expectNoMismatch();
    },
    TIMEOUT
  );

  test(
    "removals and restores",
    async () => {
      if (!ready) return;
      const pictured = await call("getCommerceProduct", product.GET, {
        params: { id: ids.full }
      });
      await call("deleteCommerceProductImage", image.DELETE, {
        params: { id: ids.full, imageId: pictured.images[0].id }
      });
      await call("deleteCommerceProductVariant", variant.DELETE, {
        params: { id: ids.full, variantId: ids.bareVariant }
      });
      const params = { id: ids.full };
      const spare = await call("createCommerceProduct", products.POST, {
        body: {
          sku: "SISA-001",
          name: "Sisa",
          slug: "sisa",
          price: "1000.00"
        }
      });
      await call("deleteCommerceProduct", product.DELETE, {
        params: { id: spare.id }
      });
      await call("restoreCommerceProduct", productRestore.POST, {
        params: { id: spare.id },
        status: 200
      });
      await call("getCommerceProduct", product.GET, { params });
      await call("deleteCommerceAttributeDefinition", attribute.DELETE, {
        params: { id: ids.definitions[5]! }
      });
      expectNoMismatch();
    },
    TIMEOUT
  );

  test("every one of the 36 operations is declared and was answered", () => {
    if (!ready) return;
    const doc = parseYaml(
      readFileSync(
        path.resolve(process.cwd(), "openapi/awcms-public-api.openapi.yaml"),
        "utf8"
      )
    ) as { paths: Record<string, Record<string, { operationId?: string }>> };
    const listed = Object.keys(OPERATIONS) as OperationId[];

    expect(listed.length).toBe(36);
    expect(
      listed.filter((id) => {
        const [method, template] = OPERATIONS[id];
        return doc.paths[`${BASE}${template}`]?.[method]?.operationId !== id;
      })
    ).toEqual([]);
    expect([...answered].sort()).toEqual([...listed].sort());
  });
});
