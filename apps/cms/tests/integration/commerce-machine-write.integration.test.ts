/**
 * A write-class machine credential (`awcms` ADR-0092) fills the catalog of a
 * shop and nothing else, through the REAL route handlers (owner decision of
 * 23 December 2026, awcms-one issue #647). It holds every permission these
 * routes ask for, so a refusal can only come from the route's own declaration.
 *
 * WORLD 2 of `harness.ts`: the migrated `DATABASE_URL` database and a real login.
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
  ensureHandlerDatabaseReady,
  getHandlerAdminSql,
  integrationEnabled,
  invoke,
  resetHandlerDatabase,
  teardownHandlerDatabase
} from "./harness";
import {
  bootstrapOwner,
  type Envelope,
  type Principal
} from "./booking-route-fixtures";
import {
  generateMachineCredentialToken,
  hashMachineCredentialToken
} from "../../src/lib/auth/machine-credential-token";
import { resetRateLimitForTests } from "../../src/lib/security/rate-limit";
import { toPostgresTextArray } from "../../src/modules/identity-access/application/machine-credential-directory";
import { POST as createCategory } from "../../src/pages/api/v1/commerce/categories/index";
import { POST as createProduct } from "../../src/pages/api/v1/commerce/products/index";
import { PATCH as updateProduct } from "../../src/pages/api/v1/commerce/products/[id]";
import { PUT as linkPaidFile } from "../../src/pages/api/v1/commerce/products/[id]/protected-media";
import { PUT as saveStoreSettings } from "../../src/pages/api/v1/commerce/store-settings/index";
import { POST as createVoucher } from "../../src/pages/api/v1/commerce/vouchers/index";

const suite = integrationEnabled ? describe : describe.skip;

suite("commerce: a write-class machine credential", () => {
  let owner: Principal;
  let token = "";

  /** A credential of the owner that may create and update from `cidr`. */
  async function credential(cidr: string): Promise<string> {
    const issued = generateMachineCredentialToken(owner.tenantId);
    const keys = [
      "commerce.categories.create",
      "commerce.products.create",
      "commerce.products.update",
      "commerce.store_settings.update",
      "commerce.vouchers.create"
    ];
    await getHandlerAdminSql()`
      INSERT INTO awcms_machine_credentials
        (tenant_id, tenant_user_id, name, token_hash, allowed_permission_keys,
         allowed_write_actions, allowed_ip_cidrs, expires_at,
         created_by_tenant_user_id)
      VALUES (${owner.tenantId}, ${owner.tenantUserId}, ${`catalog ${cidr}`},
              ${hashMachineCredentialToken(issued)},
              ${toPostgresTextArray(keys)}::text[],
              ${toPostgresTextArray(["create", "update"])}::text[],
              ${toPostgresTextArray([cidr])}::text[],
              now() + interval '7 days', ${owner.tenantUserId})
    `;
    return issued;
  }

  beforeAll(async () => {
    expect(await ensureHandlerDatabaseReady()).toBe(true);
  });
  afterAll(async () => {
    await teardownHandlerDatabase();
  });
  beforeEach(async () => {
    resetRateLimitForTests();
    await resetHandlerDatabase();
    owner = await bootstrapOwner();
    token = await credential("127.0.0.0/8");
  });

  const send = (
    route: Parameters<typeof invoke>[0],
    method: "POST" | "PATCH" | "PUT",
    path: string,
    body: unknown,
    options: { id?: string; as?: string } = {}
  ) =>
    invoke<Envelope<{ id: string; price?: string }>>(route, {
      method,
      path: `/api/v1/commerce/${path}`,
      headers: {
        "content-type": "application/json",
        "idempotency-key": crypto.randomUUID(),
        "x-awcms-tenant-id": owner.tenantId,
        authorization: `Bearer ${options.as ?? token}`
      },
      params: options.id ? { id: options.id } : {},
      body
    });

  const COFFEE = {
    sku: "MW-1",
    name: "Coffee",
    slug: "coffee",
    price: "10000.00",
    stock: 5
  };

  test("fills and updates the catalog", async () => {
    const category = await send(createCategory, "POST", "categories", {
      name: "Drinks",
      slug: "drinks"
    });
    expect(category.status).toBe(201);

    const product = await send(createProduct, "POST", "products", {
      ...COFFEE,
      categoryId: category.body.data!.id
    });
    expect(product.status).toBe(201);

    const id = product.body.data!.id;
    const updated = await send(
      updateProduct,
      "PATCH",
      `products/${id}`,
      { price: "12000.00" },
      { id }
    );
    expect(updated.status).toBe(200);
    expect(updated.body.data?.price).toBe("12000.00");
  });

  test("is refused by a voucher, the store settings and the file behind a paid product, and changes nothing", async () => {
    const product = await send(createProduct, "POST", "products", COFFEE);
    const id = product.body.data!.id;
    const answers = [
      await send(createVoucher, "POST", "vouchers", {
        code: "MW10",
        name: "Ten",
        type: "nominal",
        value: "1000.00",
        startsAt: "2026-01-01T00:00:00.000Z",
        endsAt: "2030-01-01T00:00:00.000Z"
      }),
      await send(saveStoreSettings, "PUT", "store-settings", {
        storeName: "Taken over"
      }),
      await send(
        linkPaidFile,
        "PUT",
        `products/${id}/protected-media`,
        { mediaObjectId: crypto.randomUUID() },
        { id }
      )
    ];

    expect(
      answers.map(({ status, body }) => [status, body.error?.code])
    ).toEqual([
      [403, "ACCESS_DENIED"],
      [403, "ACCESS_DENIED"],
      [403, "ACCESS_DENIED"]
    ]);
    const [left] = (await getHandlerAdminSql()`
      SELECT (SELECT count(*)::int FROM awcms_commerce_vouchers) AS vouchers,
             (SELECT count(*)::int FROM awcms_commerce_store_settings) AS settings
    `) as { vouchers: number; settings: number }[];
    expect(left).toEqual({ vouchers: 0, settings: 0 });
  });

  test("is refused everywhere from an address outside its range", async () => {
    const elsewhere = await credential("10.0.0.0/8");
    const answer = await send(createProduct, "POST", "products", COFFEE, {
      as: elsewhere
    });
    expect([answer.status, answer.body.error?.code]).toEqual([
      403,
      "ACCESS_DENIED"
    ]);
  });
});
