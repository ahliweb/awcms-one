/**
 * Provider-side response conformance of the store's marketing operations (issue
 * #724): the REAL handlers of `/api/v1/commerce/{sliders, popups, testimonials,
 * vouchers, flash-sales}` answer, and each answer (status and body) is checked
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
import * as products from "../../src/pages/api/v1/commerce/products/index";
import * as images from "../../src/pages/api/v1/commerce/products/[id]/images/index";
import * as variants from "../../src/pages/api/v1/commerce/products/[id]/variants/index";
import * as sliders from "../../src/pages/api/v1/commerce/sliders/index";
import * as slider from "../../src/pages/api/v1/commerce/sliders/[id]";
import * as slidersActive from "../../src/pages/api/v1/commerce/sliders/active";
import * as popups from "../../src/pages/api/v1/commerce/popups/index";
import * as popup from "../../src/pages/api/v1/commerce/popups/[id]";
import * as popupActive from "../../src/pages/api/v1/commerce/popups/active";
import * as testimonials from "../../src/pages/api/v1/commerce/testimonials/index";
import * as testimonial from "../../src/pages/api/v1/commerce/testimonials/[id]";
import * as testimonialsActive from "../../src/pages/api/v1/commerce/testimonials/active";
import * as vouchers from "../../src/pages/api/v1/commerce/vouchers/index";
import * as voucher from "../../src/pages/api/v1/commerce/vouchers/[id]";
import * as vouchersPublic from "../../src/pages/api/v1/commerce/vouchers/public";
import * as voucherValidate from "../../src/pages/api/v1/commerce/vouchers/validate";
import * as flashSales from "../../src/pages/api/v1/commerce/flash-sales/index";
import * as flashSale from "../../src/pages/api/v1/commerce/flash-sales/[id]";
import * as flashSalesActive from "../../src/pages/api/v1/commerce/flash-sales/active";
import * as flashProducts from "../../src/pages/api/v1/commerce/flash-sales/[id]/products/index";
import * as flashProduct from "../../src/pages/api/v1/commerce/flash-sales/[id]/products/[productRowId]";

const BASE = "/api/v1/commerce";

/** The operations under test: operationId -> method and contract route. */
const OPERATIONS = {
  listCommerceSliders: ["get", "/sliders"],
  createCommerceSlider: ["post", "/sliders"],
  getCommerceSlider: ["get", "/sliders/{id}"],
  updateCommerceSlider: ["patch", "/sliders/{id}"],
  deleteCommerceSlider: ["delete", "/sliders/{id}"],
  listActiveCommerceSliders: ["get", "/sliders/active"],
  listCommercePopups: ["get", "/popups"],
  createCommercePopup: ["post", "/popups"],
  getCommercePopup: ["get", "/popups/{id}"],
  updateCommercePopup: ["patch", "/popups/{id}"],
  deleteCommercePopup: ["delete", "/popups/{id}"],
  getActiveCommercePopup: ["get", "/popups/active"],
  listCommerceTestimonials: ["get", "/testimonials"],
  createCommerceTestimonial: ["post", "/testimonials"],
  getCommerceTestimonial: ["get", "/testimonials/{id}"],
  updateCommerceTestimonial: ["patch", "/testimonials/{id}"],
  deleteCommerceTestimonial: ["delete", "/testimonials/{id}"],
  listActiveCommerceTestimonials: ["get", "/testimonials/active"],
  listCommerceVouchers: ["get", "/vouchers"],
  createCommerceVoucher: ["post", "/vouchers"],
  getCommerceVoucher: ["get", "/vouchers/{id}"],
  updateCommerceVoucher: ["patch", "/vouchers/{id}"],
  deleteCommerceVoucher: ["delete", "/vouchers/{id}"],
  listPublicCommerceVouchers: ["get", "/vouchers/public"],
  validateCommerceVoucher: ["post", "/vouchers/validate"],
  listCommerceFlashSales: ["get", "/flash-sales"],
  createCommerceFlashSale: ["post", "/flash-sales"],
  getCommerceFlashSale: ["get", "/flash-sales/{id}"],
  updateCommerceFlashSale: ["patch", "/flash-sales/{id}"],
  deleteCommerceFlashSale: ["delete", "/flash-sales/{id}"],
  listActiveCommerceFlashSales: ["get", "/flash-sales/active"],
  listCommerceFlashSaleProducts: ["get", "/flash-sales/{id}/products"],
  createCommerceFlashSaleProduct: ["post", "/flash-sales/{id}/products"],
  updateCommerceFlashSaleProduct: [
    "patch",
    "/flash-sales/{id}/products/{productRowId}"
  ],
  deleteCommerceFlashSaleProduct: [
    "delete",
    "/flash-sales/{id}/products/{productRowId}"
  ]
} as const;

type OperationId = keyof typeof OPERATIONS;

// Built at runtime: GitGuardian scans every committed literal.
const OWNER_PASSWORD = randomBytes(12).toString("hex") + "-Aa1!";

const DAY = 24 * 60 * 60 * 1000;
const at = (days: number): string =>
  new Date(Date.now() + days * DAY).toISOString();
const OPEN = { startsAt: at(-1), endsAt: at(30) };

let ready = false;
let tenantId = "";
let token = "";

const answered = new Set<OperationId>();
let mismatches: string[] = [];

type CallOptions = {
  params?: Record<string, string>;
  body?: unknown;
  status?: number;
};

function headers(): Record<string, string> {
  return {
    "content-type": "application/json",
    "x-awcms-tenant-id": tenantId,
    authorization: `Bearer ${token}`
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
  const url = route.replace(
    /\{(\w+)\}/g,
    (_, name: string) => options.params?.[name] ?? `missing-${name}`
  );
  const result = await invoke(handler!, {
    method: method.toUpperCase(),
    path: url,
    headers: headers(),
    params: options.params,
    body: options.body,
    locals: { correlationId: crypto.randomUUID() }
  });
  const { status } = result;
  const body = result.body as any;

  const expected = options.status ?? (method === "post" ? 201 : 200);
  if (status !== expected) {
    throw new Error(
      `${id}: expected ${expected}, got ${status} ${JSON.stringify(body)}`
    );
  }
  answered.add(id);
  // A refused body is one the contract has to refuse as well.
  if (options.body !== undefined) {
    const problem = requestProblem(method, route, options.body);
    if (status < 400 && problem) mismatches.push(problem);
    if (status === 400 && !problem) {
      mismatches.push(`${id}: the contract accepts a refused body`);
    }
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

/** A live, `verified`, public media object, with or without its description. */
async function seedMedia(described: boolean): Promise<string> {
  const id = crypto.randomUUID();
  const objectKey = `news-media/${tenantId}/2026/01/${id}.jpg`;
  const actor = crypto.randomUUID();
  await getHandlerAdminSql()`
    INSERT INTO awcms_news_media_objects
      (id, tenant_id, bucket_name, object_key, public_url, visibility,
       mime_type, size_bytes, checksum_sha256, status, created_by_tenant_user_id,
       alt_text, width, height)
    VALUES
      (${id}, ${tenantId}, 'test-bucket', ${objectKey},
       ${`https://media.example.com/${objectKey}`},
       'public', 'image/jpeg', 10, ${"a".repeat(64)}, 'verified', ${actor},
       ${described ? "Gambar promo" : null}, ${described ? 1200 : null},
       ${described ? 600 : null})
  `;
  return id;
}

async function bootstrap(): Promise<void> {
  const loginIdentifier = "marketing-contract@example.com";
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
}

const suite = integrationEnabled ? describe : describe.skip;
const TIMEOUT = 240_000;

suite("marketing operations answer what the contract declares", () => {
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
    "sliders",
    async () => {
      if (!ready) return;
      await call("listCommerceSliders", sliders.GET);
      await call("listActiveCommerceSliders", slidersActive.GET);

      const bare = await call("createCommerceSlider", sliders.POST, {
        body: { title: "Polos", mediaObjectId: await seedMedia(false) }
      });
      const full = await call("createCommerceSlider", sliders.POST, {
        body: {
          title: "Promo Akhir Tahun",
          subtitle: "Diskon sampai 30%",
          mediaObjectId: await seedMedia(true),
          linkUrl: "https://example.com/promo",
          buttonText: "Belanja",
          sortOrder: 1,
          isActive: true,
          ...OPEN
        }
      });
      await call("listActiveCommerceSliders", slidersActive.GET);
      await call("listCommerceSliders", sliders.GET);
      for (const row of [bare, full]) {
        await call("getCommerceSlider", slider.GET, {
          params: { id: row.id }
        });
      }
      await call("updateCommerceSlider", slider.PATCH, {
        params: { id: full.id },
        body: { subtitle: null, startsAt: null }
      });
      await call("updateCommerceSlider", slider.PATCH, {
        params: { id: full.id },
        status: 400,
        body: {}
      });
      await call("deleteCommerceSlider", slider.DELETE, {
        params: { id: bare.id }
      });
      expectNoMismatch();
    },
    TIMEOUT
  );

  test(
    "popups",
    async () => {
      if (!ready) return;
      await call("listCommercePopups", popups.GET);
      expect(await call("getActiveCommercePopup", popupActive.GET)).toBeNull();

      const full = await call("createCommercePopup", popups.POST, {
        body: {
          title: "Selamat datang",
          body: "Gratis ongkir minggu ini.",
          mediaObjectId: await seedMedia(true),
          linkUrl: "https://example.com/ongkir",
          buttonText: "Lihat",
          frequency: "once_per_session",
          ...OPEN
        }
      });
      await call("getActiveCommercePopup", popupActive.GET);
      await call("getCommercePopup", popup.GET, { params: { id: full.id } });
      await call("updateCommercePopup", popup.PATCH, {
        params: { id: full.id },
        body: { isActive: false, body: null }
      });

      const bare = await call("createCommercePopup", popups.POST, {
        body: { title: "Polos" }
      });
      await call("getActiveCommercePopup", popupActive.GET);
      await call("getCommercePopup", popup.GET, { params: { id: bare.id } });
      await call("createCommercePopup", popups.POST, {
        status: 409,
        body: { title: "Kedua" }
      });
      await call("listCommercePopups", popups.GET);
      await call("deleteCommercePopup", popup.DELETE, {
        params: { id: bare.id }
      });
      expectNoMismatch();
    },
    TIMEOUT
  );

  test(
    "testimonials",
    async () => {
      if (!ready) return;
      await call("listCommerceTestimonials", testimonials.GET);
      await call("listActiveCommerceTestimonials", testimonialsActive.GET);

      const bare = await call("createCommerceTestimonial", testimonials.POST, {
        body: { authorName: "Pelanggan Contoh", body: "Kopinya segar." }
      });
      const full = await call("createCommerceTestimonial", testimonials.POST, {
        body: {
          authorName: "Pembeli Contoh",
          authorRole: "Barista",
          body: "Pengiriman cepat.",
          rating: 4,
          avatarMediaObjectId: await seedMedia(true),
          isActive: true,
          sortOrder: 1
        }
      });
      await call("listActiveCommerceTestimonials", testimonialsActive.GET);
      await call("listCommerceTestimonials", testimonials.GET);
      for (const row of [bare, full]) {
        await call("getCommerceTestimonial", testimonial.GET, {
          params: { id: row.id }
        });
      }
      await call("updateCommerceTestimonial", testimonial.PATCH, {
        params: { id: full.id },
        body: { authorRole: null, avatarMediaObjectId: null }
      });
      await call("deleteCommerceTestimonial", testimonial.DELETE, {
        params: { id: bare.id }
      });
      expectNoMismatch();
    },
    TIMEOUT
  );

  test(
    "vouchers",
    async () => {
      if (!ready) return;
      await call("listCommerceVouchers", vouchers.GET);
      await call("listPublicCommerceVouchers", vouchersPublic.GET);

      const bare = await call("createCommerceVoucher", vouchers.POST, {
        body: {
          code: "POLOS",
          name: "Polos",
          type: "free_shipping",
          value: "0.00",
          ...OPEN
        }
      });
      const full = await call("createCommerceVoucher", vouchers.POST, {
        body: {
          code: "HEMAT10",
          name: "Hemat 10%",
          description: "Untuk semua produk.",
          type: "percentage",
          value: "10.00",
          minOrder: "50000.00",
          maxDiscount: "15000.00",
          quota: 100,
          isPublic: true,
          ...OPEN
        }
      });
      await call("listPublicCommerceVouchers", vouchersPublic.GET);
      await call("listCommerceVouchers", vouchers.GET);
      for (const row of [bare, full]) {
        await call("getCommerceVoucher", voucher.GET, {
          params: { id: row.id }
        });
      }
      await call("updateCommerceVoucher", voucher.PATCH, {
        params: { id: bare.id },
        body: { code: "ONGKIR", type: "nominal", value: "5000.00" }
      });

      const check = (body: unknown, status = 200) =>
        call("validateCommerceVoucher", voucherValidate.POST, {
          status,
          body
        });
      // Valid with a voucher, refused by the minimum order, and unknown.
      await check({ code: "hemat10", subtotal: "200000.00" });
      await check({
        code: "HEMAT10",
        subtotal: "1000.00",
        shippingCost: "9000.00"
      });
      await check({ code: "TIDAKADA", subtotal: "200000.00" });
      await check({ code: "HEMAT10" }, 400);
      await check({ code: "HEMAT10", subtotal: 200000 }, 400);
      await check(
        { code: "HEMAT10", subtotal: "200000.00", shippingCost: null },
        400
      );

      await call("deleteCommerceVoucher", voucher.DELETE, {
        params: { id: bare.id }
      });
      expectNoMismatch();
    },
    TIMEOUT
  );

  test(
    "flash sales and their products",
    async () => {
      if (!ready) return;
      await call("listCommerceFlashSales", flashSales.GET);
      await call("listActiveCommerceFlashSales", flashSalesActive.GET);

      const seed = async (handler: APIRoute | undefined, options: object) => {
        const result = await invoke(handler!, {
          method: "POST",
          path: `${BASE}/products`,
          headers: headers(),
          locals: { correlationId: crypto.randomUUID() },
          ...options
        });
        expect(result.status).toBe(201);
        return (result.body as any).data;
      };
      const bareProduct = await seed(products.POST, {
        body: {
          sku: "TEH-001",
          name: "Teh Hijau",
          slug: "teh-hijau",
          price: "20000.00"
        }
      });
      const product = await seed(products.POST, {
        body: {
          sku: "KOPI-001",
          name: "Kopi Robusta",
          slug: "kopi-robusta",
          price: "125000.00"
        }
      });
      const params = { id: product.id };
      const variant = await seed(variants.POST, {
        params,
        body: { name: "Giling", value: "Halus", price: "126000.00" }
      });
      await seed(images.POST, {
        params,
        body: { mediaObjectId: await seedMedia(true) }
      });

      const empty = await call("createCommerceFlashSale", flashSales.POST, {
        body: {
          name: "Sale Besok",
          slug: "sale-besok",
          startsAt: at(2),
          endsAt: at(3),
          status: "scheduled"
        }
      });
      const full = await call("createCommerceFlashSale", flashSales.POST, {
        body: { name: "Sale Malam", slug: "sale-malam", ...OPEN }
      });
      const sale = { id: full.id };
      await call("listCommerceFlashSaleProducts", flashProducts.GET, {
        params: sale
      });
      // An id that no sale has: an empty list, not 404.
      await call("listCommerceFlashSaleProducts", flashProducts.GET, {
        params: { id: crypto.randomUUID() }
      });
      await call("updateCommerceFlashSale", flashSale.PATCH, {
        params: sale,
        body: { status: "scheduled" }
      });

      const plain = await call(
        "createCommerceFlashSaleProduct",
        flashProducts.POST,
        {
          params: sale,
          body: {
            productId: bareProduct.id,
            salePrice: "15000.00",
            quota: 5
          }
        }
      );
      await call("createCommerceFlashSaleProduct", flashProducts.POST, {
        params: sale,
        body: {
          productId: product.id,
          variantId: variant.id,
          salePrice: "99000.00",
          quota: 10,
          sortOrder: 1
        }
      });
      await call("listCommerceFlashSaleProducts", flashProducts.GET, {
        params: sale
      });
      await call("updateCommerceFlashSaleProduct", flashProduct.PATCH, {
        params: { ...sale, productRowId: plain.id },
        body: { salePrice: "14000.00" }
      });
      await call("getCommerceFlashSale", flashSale.GET, { params: sale });
      await call("listCommerceFlashSales", flashSales.GET);
      await call("listActiveCommerceFlashSales", flashSalesActive.GET);
      await call("deleteCommerceFlashSaleProduct", flashProduct.DELETE, {
        params: { ...sale, productRowId: plain.id }
      });
      await call("deleteCommerceFlashSale", flashSale.DELETE, {
        params: { id: empty.id }
      });
      expectNoMismatch();
    },
    TIMEOUT
  );

  test(
    "every one of the 35 operations is declared and was answered",
    () => {
      if (!ready) return;
      const doc = parseYaml(
        readFileSync(
          path.resolve(process.cwd(), "openapi/awcms-public-api.openapi.yaml"),
          "utf8"
        )
      ) as { paths: Record<string, Record<string, { operationId?: string }>> };
      const listed = Object.keys(OPERATIONS) as OperationId[];

      expect(listed.length).toBe(35);
      expect(
        listed.filter((id) => {
          const [method, template] = OPERATIONS[id];
          return doc.paths[`${BASE}${template}`]?.[method]?.operationId !== id;
        })
      ).toEqual([]);
      expect([...answered].sort()).toEqual([...listed].sort());
      // Parsing the whole bundle takes more than the default limit on a busy host.
    },
    TIMEOUT
  );
});
