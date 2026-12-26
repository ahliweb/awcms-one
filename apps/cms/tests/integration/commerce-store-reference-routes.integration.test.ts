/**
 * An image or a product that the store does not have is refused by the REAL
 * admin routes (Issue #722). World 2 of `harness.ts`.
 *
 * Four rows keep an optional image: a popup, a testimonial, a product (its size
 * chart) and a variant. They answer the way the slider and the product gallery
 * do: `400` with the name of the field, and the same answer for a number that
 * does not exist, an image of another tenant, a private file, a deleted image
 * and one that was never verified. So do the three images of the store settings,
 * which stand in one JSON document without a foreign key. The protected file of
 * a product answers `404` for a product the store does not have.
 *
 * A shopper's payment report takes no image number at all; the test stands in
 * `commerce-storefront-readable-refusals.integration.test.ts`.
 *
 * That PostgreSQL refuses a reference to another tenant by itself is covered in
 * `commerce-tenant-scoped-keys.integration.test.ts`.
 */
import {
  afterAll,
  beforeAll,
  beforeEach,
  describe,
  expect,
  test
} from "bun:test";

import {
  createCookieJar,
  ensureHandlerDatabaseReady,
  getHandlerAdminSql,
  integrationEnabled,
  invoke,
  resetHandlerDatabase,
  teardownHandlerDatabase
} from "./harness";
import { resetRateLimitForTests } from "../../src/lib/security/rate-limit";
import { POST as authLogin } from "../../src/pages/api/v1/auth/login";
import { PATCH as editPopup } from "../../src/pages/api/v1/commerce/popups/[id]";
import { POST as createPopup } from "../../src/pages/api/v1/commerce/popups/index";
import { PATCH as editProduct } from "../../src/pages/api/v1/commerce/products/[id]";
import { PUT as setProtectedFile } from "../../src/pages/api/v1/commerce/products/[id]/protected-media";
import { PATCH as editVariant } from "../../src/pages/api/v1/commerce/products/[id]/variants/[variantId]";
import { POST as createVariant } from "../../src/pages/api/v1/commerce/products/[id]/variants/index";
import { POST as createProduct } from "../../src/pages/api/v1/commerce/products/index";
import { PUT as saveSettings } from "../../src/pages/api/v1/commerce/store-settings/index";
import { PATCH as editTestimonial } from "../../src/pages/api/v1/commerce/testimonials/[id]";
import { POST as createTestimonial } from "../../src/pages/api/v1/commerce/testimonials/index";
import { POST as setupInitialize } from "../../src/pages/api/v1/setup/initialize";

const OWNER_PASSWORD = "integration-test-owner-password";
const OTHER_TENANT = "72200000-0000-4000-8000-00000000000b";
const UPLOADER = "72200000-0000-4000-8000-0000000000cc";

type Handler = Parameters<typeof invoke>[0];
type Envelope = {
  data: { id: string };
  error?: { code: string; details?: { field: string }[] };
};
type Answer = { status: number; body: Envelope };

let tenantId: string;
let productId: string;
let headers: Record<string, string>;

function send(
  handler: Handler,
  method: "POST" | "PATCH" | "PUT",
  path: string,
  params: Record<string, string>,
  body: Record<string, unknown>
): Promise<Answer> {
  return invoke<Envelope>(handler, {
    method,
    path: `/api/v1/commerce/${path}`,
    params,
    headers: { ...headers, "idempotency-key": crypto.randomUUID() },
    body
  });
}

type Place = {
  field: string;
  table: string;
  column: string;
  create: (image: string) => Promise<Answer>;
  edit: (id: string, body: Record<string, unknown>) => Promise<Answer>;
  /** An edit that has nothing to do with the image. */
  text: Record<string, unknown>;
};

const PLACES: Readonly<Record<string, Place>> = {
  popup: {
    field: "mediaObjectId",
    table: "awcms_commerce_popups",
    column: "media_object_id",
    create: (image) =>
      send(
        createPopup,
        "POST",
        "popups",
        {},
        {
          title: "Sale",
          isActive: false,
          mediaObjectId: image
        }
      ),
    edit: (id, body) => send(editPopup, "PATCH", `popups/${id}`, { id }, body),
    text: { title: "Last day of the sale" }
  },
  testimonial: {
    field: "avatarMediaObjectId",
    table: "awcms_commerce_testimonials",
    column: "avatar_media_object_id",
    create: (image) =>
      send(
        createTestimonial,
        "POST",
        "testimonials",
        {},
        {
          authorName: "Siti",
          body: "Fits well.",
          rating: 5,
          avatarMediaObjectId: image
        }
      ),
    edit: (id, body) =>
      send(editTestimonial, "PATCH", `testimonials/${id}`, { id }, body),
    text: { body: "Fits very well." }
  },
  "size chart": {
    field: "sizeChartMediaId",
    table: "awcms_commerce_products",
    column: "size_chart_media_id",
    create: (image) =>
      send(
        createProduct,
        "POST",
        "products",
        {},
        {
          sku: "SHIRT-NEW",
          name: "Shirt",
          slug: "shirt-new",
          price: "1000.00",
          sizeChartType: "image",
          sizeChartMediaId: image
        }
      ),
    edit: (id, body) =>
      send(editProduct, "PATCH", `products/${id}`, { id }, body),
    text: { name: "Linen shirt" }
  },
  variant: {
    field: "imageMediaObjectId",
    table: "awcms_commerce_product_variants",
    column: "image_media_object_id",
    create: (image) =>
      send(
        createVariant,
        "POST",
        `products/${productId}/variants`,
        { id: productId },
        { name: "Size", value: "L", imageMediaObjectId: image }
      ),
    edit: (id, body) =>
      send(
        editVariant,
        "PATCH",
        `products/${productId}/variants/${id}`,
        { id: productId, variantId: id },
        body
      ),
    text: { value: "XL" }
  }
};

/** The images of the store settings, by the name that the answer uses. */
const SETTINGS_IMAGES: Readonly<
  Record<string, (image: string) => Record<string, unknown>>
> = {
  logoMediaObjectId: (image) => ({ logoMediaObjectId: image }),
  faviconMediaObjectId: (image) => ({ faviconMediaObjectId: image }),
  "payment.manualQris.mediaObjectId": (image) => ({
    payment: { manualQris: { active: true, mediaObjectId: image } }
  })
};

async function storedSettings(): Promise<Record<string, unknown>> {
  const rows = (await getHandlerAdminSql()`
    SELECT settings FROM awcms_commerce_store_settings
    WHERE tenant_id = ${tenantId}
  `) as { settings: Record<string, unknown> }[];

  return rows[0]!.settings;
}

async function deleteImage(id: string): Promise<void> {
  await getHandlerAdminSql()`
    UPDATE awcms_news_media_objects
    SET deleted_at = now(), deleted_by = ${UPLOADER}
    WHERE id = ${id}
  `;
}

async function seedImage(
  owner: string,
  row: { status?: string; visibility?: "public" | "private" } = {}
): Promise<string> {
  const id = crypto.randomUUID();
  const { status = "verified", visibility = "public" } = row;

  await getHandlerAdminSql()`
    INSERT INTO awcms_news_media_objects
      (id, tenant_id, bucket_name, object_key, public_url, visibility,
       mime_type, status, created_by_tenant_user_id)
    VALUES (${id}, ${owner}, 'it', ${`news-media/${owner}/2026/12/${id}.jpg`},
            ${visibility === "public" ? `https://media.example.test/${id}.jpg` : null},
            ${visibility}, 'image/jpeg', ${status}, ${UPLOADER})
  `;

  return id;
}

async function seedProduct(
  owner: string,
  deletedAt: Date | null = null
): Promise<string> {
  const id = crypto.randomUUID();

  await getHandlerAdminSql()`
    INSERT INTO awcms_commerce_products
      (id, tenant_id, sku, name, slug, price, deleted_at)
    VALUES (${id}, ${owner}, ${id}, 'Shirt', ${id}, 1000, ${deletedAt})
  `;

  return id;
}

/** One image per reason why the store cannot show it. */
async function refusedImages(): Promise<[string, string][]> {
  const deleted = await seedImage(tenantId);
  await deleteImage(deleted);

  return [
    ["deleted", deleted],
    ["of another tenant", await seedImage(OTHER_TENANT)],
    ["private", await seedImage(tenantId, { visibility: "private" })],
    ["never verified", await seedImage(tenantId, { status: "uploaded" })],
    ["unknown", crypto.randomUUID()]
  ];
}

/** What a refusal looks like, with the reason in front for a readable failure. */
function refusal(why: string, answer: Answer): unknown[] {
  return [
    why,
    answer.status,
    answer.body.error?.code,
    answer.body.error?.details?.map((detail) => detail.field)
  ];
}

async function storedImages(place: Place): Promise<string[]> {
  const rows = (await getHandlerAdminSql().unsafe(
    `SELECT ${place.column} AS image FROM ${place.table}
     WHERE tenant_id = $1 AND ${place.column} IS NOT NULL`,
    [tenantId]
  )) as { image: string }[];

  return rows.map((row) => row.image);
}

async function signInAsOwner(): Promise<void> {
  const loginIdentifier = "owner@example.com";
  const setup = await invoke<{ data: { tenantId: string } }>(setupInitialize, {
    method: "POST",
    path: "/api/v1/setup/initialize",
    headers: { "content-type": "application/json" },
    body: {
      tenantName: "Acme",
      tenantCode: "acme",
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

  headers = {
    "content-type": "application/json",
    "x-awcms-tenant-id": tenantId,
    authorization: `Bearer ${login.body.data.token}`
  };
}

const suite = integrationEnabled ? describe : describe.skip;
let handlerReady = false;

suite("references that the store does not have (Issue #722)", () => {
  beforeAll(async () => {
    handlerReady = await ensureHandlerDatabaseReady();
  });
  afterAll(async () => {
    await teardownHandlerDatabase();
  });
  beforeEach(async () => {
    resetRateLimitForTests();
    if (!handlerReady) return;
    await resetHandlerDatabase();
    await signInAsOwner();
    await getHandlerAdminSql()`
      INSERT INTO awcms_tenants (id, tenant_code, tenant_name, status)
      VALUES (${OTHER_TENANT}, 'other', 'Other', 'active')
    `;
    productId = await seedProduct(tenantId);
  });

  for (const [name, place] of Object.entries(PLACES)) {
    test(`${name}: an image that the store cannot show is refused by name`, async () => {
      if (!handlerReady) return;

      for (const [why, image] of await refusedImages()) {
        expect(refusal(why, await place.create(image))).toEqual([
          why,
          400,
          "VALIDATION_ERROR",
          [place.field]
        ]);
      }

      expect(await storedImages(place)).toEqual([]);
    });

    test(`${name}: an edit refuses it too and keeps the image that was there`, async () => {
      if (!handlerReady) return;
      const own = await seedImage(tenantId);
      const row = await place.create(own);
      expect(row.status).toBe(201);

      for (const [why, image] of await refusedImages()) {
        expect(
          refusal(
            why,
            await place.edit(row.body.data.id, {
              ...place.text,
              [place.field]: image
            })
          )
        ).toEqual([why, 400, "VALIDATION_ERROR", [place.field]]);
      }

      expect(await storedImages(place)).toEqual([own]);
    });

    test(`${name}: a text can be edited after its image was deleted`, async () => {
      if (!handlerReady) return;
      const own = await seedImage(tenantId);
      const row = await place.create(own);
      expect(row.status).toBe(201);
      await deleteImage(own);

      // The same number in capital letters is the same image.
      for (const same of [own, own.toUpperCase()]) {
        const answer = await place.edit(row.body.data.id, {
          ...place.text,
          [place.field]: same
        });

        expect([same, answer.status]).toEqual([same, 200]);
      }
      expect(await storedImages(place)).toEqual([own]);
    });
  }

  for (const [field, withImage] of Object.entries(SETTINGS_IMAGES)) {
    const save = (storeName: string, image: string) =>
      send(
        saveSettings,
        "PUT",
        "store-settings",
        {},
        { storeName, ...withImage(image) }
      );

    test(`store settings, ${field}: an image that the store cannot show is refused by name`, async () => {
      if (!handlerReady) return;
      const own = await seedImage(tenantId);
      expect((await save("Acme", own)).status).toBe(200);

      for (const [why, image] of await refusedImages()) {
        expect(refusal(why, await save("Acme Two", image))).toEqual([
          why,
          400,
          "VALIDATION_ERROR",
          [field]
        ]);
      }

      expect(await storedSettings()).toMatchObject({
        storeName: "Acme",
        ...withImage(own)
      });
    });

    test(`store settings, ${field}: another change is saved after the image was deleted`, async () => {
      if (!handlerReady) return;
      const own = await seedImage(tenantId);
      expect((await save("Acme", own)).status).toBe(200);
      await deleteImage(own);

      for (const same of [own, own.toUpperCase()]) {
        expect([same, (await save("Acme Two", same)).status]).toEqual([
          same,
          200
        ]);
      }
      expect(await storedSettings()).toMatchObject({ storeName: "Acme Two" });
    });
  }

  test("protected file: a product that the store does not have is not found", async () => {
    if (!handlerReady) return;
    const mediaObjectId = await seedImage(tenantId, { visibility: "private" });
    const link = (id: string) =>
      send(
        setProtectedFile,
        "PUT",
        `products/${id}/protected-media`,
        { id },
        { mediaObjectId }
      );
    const linkedProducts = async () =>
      (
        (await getHandlerAdminSql()`
          SELECT product_id FROM awcms_commerce_protected_media_links
        `) as { product_id: string }[]
      ).map((row) => row.product_id);

    for (const [why, id] of [
      ["of another tenant", await seedProduct(OTHER_TENANT)],
      ["deleted", await seedProduct(tenantId, new Date())],
      ["unknown", crypto.randomUUID()]
    ] as const) {
      const answer = await link(id);

      expect([why, answer.status, answer.body.error?.code]).toEqual([
        why,
        404,
        "RESOURCE_NOT_FOUND"
      ]);
    }
    expect(await linkedProducts()).toEqual([]);

    expect((await link(productId)).status).toBe(200);
    expect(await linkedProducts()).toEqual([productId]);
  });
});
