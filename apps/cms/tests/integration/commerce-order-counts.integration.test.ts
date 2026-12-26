/**
 * The counts an order takes from - the stock of a product or variant, the quota
 * of a flash sale, the quota of a voucher - when two things happen at the same
 * moment (ADR-0072), against a REAL migrated PostgreSQL through
 * `tests/integration/harness.ts`. Gated on `DATABASE_URL`.
 *
 * Proves what only a database can: a count is never taken twice, the shopper or
 * till that comes second is told that the cart changed, and orders, cancels,
 * returns and the expiry job wait for each other instead of ending in a
 * deadlock.
 *
 * ## How two transactions meet
 *
 * {@link whileHeld} locks a row first, starts the transactions one by one until
 * every one of them waits for a lock, and only then lets go. They meet at the
 * same row on every run, on a fast and on a slow server.
 */
import {
  afterAll,
  beforeAll,
  beforeEach,
  describe,
  expect,
  spyOn,
  test
} from "bun:test";
import { resolve } from "node:path";

import {
  DatabaseBusyError,
  withTenantOrThrow
} from "../../src/lib/database/tenant-context";
import { runCommerceInventoryCutover } from "../../src/modules/commerce/application/commerce-inventory-cutover";
import {
  cancelOrderByCustomer,
  createOrderFromCart,
  expireOrderBySystem,
  expireOrdersForTenant,
  updateOrderStatusByAdmin
} from "../../src/modules/commerce/application/order-directory";
import { createPosOrder } from "../../src/modules/commerce/application/pos-directory";
import { updateProduct } from "../../src/modules/commerce/application/product-directory";
import { updateProductVariant } from "../../src/modules/commerce/application/product-variant-directory";
import { createReturn } from "../../src/modules/commerce/application/return-directory";
import { saveStoreSettings } from "../../src/modules/commerce/application/store-settings-directory";
import {
  issueStoredValueAccount,
  upsertStoredValueProgram
} from "../../src/modules/commerce/application/stored-value-directory";
import type { CreateOrderInput } from "../../src/modules/commerce/domain/order-request-validation";
import { validateStoreSettingsInput } from "../../src/modules/commerce/domain/store-settings-validation";
import { normalizeStoredValueCode } from "../../src/modules/commerce/domain/stored-value";
import { mediaLibraryPortAdapter } from "../../src/modules/media-library/application/media-library-port-adapter";
import { updateModuleSettings } from "../../src/modules/module-management/application/module-settings";
import { postOpeningThroughInventory } from "../../scripts/commerce-inventory-cutover";
import {
  appRoleUrlForDatabase,
  EPHEMERAL_DATABASE_NAME,
  getAdminSql,
  getRuntimeSql,
  getWorkerRoleSql,
  integrationEnabled,
  resetDatabase,
  setupIntegrationDatabase,
  teardownIntegrationDatabase,
  workerRoleActivated,
  workerRoleUrlForDatabase
} from "./harness";

const suite = integrationEnabled ? describe : describe.skip;

const TENANT = "a1a1a1a1-a1a1-4a1a-8a1a-a1a1a1a1a072";
const STAFF = "c3c3c3c3-c3c3-4c3c-8c3c-c3c3c3c3c072";
const LOCATION = "d4d4d4d4-d4d4-4d4d-8d4d-d4d4d4d4d072";
const NOW = new Date("2026-10-05T10:00:00.000Z");
const HOUR = 3_600_000;
const AFTER_EXPIRY = new Date(NOW.getTime() + 30 * 24 * HOUR);
/** A test waits for locks on purpose; the limit only has to end one that hangs. */
const LIMIT = 120_000;

function inTenant<T>(fn: (tx: Bun.TransactionSQL) => Promise<T>): Promise<T> {
  return withTenantOrThrow(getRuntimeSql(), TENANT, fn);
}

// ---------------------------------------------------------------------------
// Fixtures
// ---------------------------------------------------------------------------

async function seedStore(): Promise<void> {
  const admin = getAdminSql();
  await admin`
    INSERT INTO awcms_tenants
      (id, tenant_code, tenant_name, legal_name, status, default_locale, default_theme)
    VALUES (${TENANT}, 'counts', 'Counts', 'Counts', 'active', 'en', 'light')
  `;
  const profile = (await admin`
    INSERT INTO awcms_profiles (tenant_id, profile_type, display_name)
    VALUES (${TENANT}, 'person', 'Counts Test Actor')
    RETURNING id
  `) as { id: string }[];
  const identity = (await admin`
    INSERT INTO awcms_identities (tenant_id, profile_id, login_identifier, password_hash)
    VALUES (${TENANT}, ${profile[0]!.id}, 'counts-actor@example.test', 'x')
    RETURNING id
  `) as { id: string }[];
  await admin`
    INSERT INTO awcms_tenant_users (id, tenant_id, identity_id)
    VALUES (${STAFF}, ${TENANT}, ${identity[0]!.id})
  `;

  const settings = validateStoreSettingsInput({
    storeName: "Toko Hitungan",
    shipping: { selfPickup: true },
    payment: { manualQris: { active: true, mediaObjectId: null } }
  });
  if (!settings.valid) throw new Error(JSON.stringify(settings.errors));
  await inTenant((tx) => saveStoreSettings(tx, TENANT, STAFF, settings.value));
  await inTenant((tx) =>
    updateModuleSettings(
      tx,
      TENANT,
      "commerce",
      { features: { pos: true, returns: true, storedValue: true } },
      STAFF
    )
  );
}

let sequence = 0;

async function seedProduct(
  stock: number,
  options: { id?: string; kind?: "bundle" } = {}
): Promise<string> {
  sequence += 1;
  const id = options.id ?? crypto.randomUUID();
  await getAdminSql()`
    INSERT INTO awcms_commerce_products (id, tenant_id, sku, name, slug, price, stock, status, kind)
    VALUES (${id}, ${TENANT}, ${`SKU-C${sequence}`}, ${`Produk ${sequence}`}, ${`produk-c${sequence}`},
            '10000.00', ${stock}, 'active', ${options.kind ?? "standard"})
  `;
  return id;
}

async function seedVariant(
  productId: string,
  stock: number,
  id: string = crypto.randomUUID()
): Promise<string> {
  await getAdminSql()`
    INSERT INTO awcms_commerce_product_variants (id, tenant_id, product_id, name, value, stock)
    VALUES (${id}, ${TENANT}, ${productId}, 'Ukuran', 'S', ${stock})
  `;
  return id;
}

/** A bundle that holds `quantity` of one product. */
async function seedBundle(
  componentId: string,
  quantity: number
): Promise<string> {
  const id = await seedProduct(0, { kind: "bundle" });
  await getAdminSql()`
    INSERT INTO awcms_commerce_bundle_components
      (tenant_id, bundle_product_id, position, component_product_id, component_variant_id, quantity)
    VALUES (${TENANT}, ${id}, 1, ${componentId}, NULL, ${quantity})
  `;
  return id;
}

async function seedFlashSale(productId: string, quota: number): Promise<void> {
  sequence += 1;
  const sale = (await getAdminSql()`
    INSERT INTO awcms_commerce_flash_sales (tenant_id, name, slug, starts_at, ends_at, status)
    VALUES (${TENANT}, 'Kilat', ${`kilat-${sequence}`}, ${new Date(NOW.getTime() - HOUR)},
            ${new Date(NOW.getTime() + HOUR)}, 'active')
    RETURNING id
  `) as { id: string }[];
  await getAdminSql()`
    INSERT INTO awcms_commerce_flash_sale_products (tenant_id, flash_sale_id, product_id, sale_price, quota)
    VALUES (${TENANT}, ${sale[0]!.id}, ${productId}, '7500.00', ${quota})
  `;
}

async function seedVoucher(code: string, quota: number): Promise<void> {
  await getAdminSql()`
    INSERT INTO awcms_commerce_vouchers (tenant_id, code, name, type, value, quota, starts_at, ends_at)
    VALUES (${TENANT}, ${code}, ${code}, 'nominal', '1000.00', ${quota},
            ${new Date(NOW.getTime() - HOUR)}, ${new Date(NOW.getTime() + HOUR)})
  `;
}

type GiftCard = { id: string; code: string };

/** A gift card with 50,000 on it that also takes refunds. */
async function issueGiftCard(): Promise<GiftCard> {
  return inTenant(async (tx) => {
    await upsertStoredValueProgram(tx, TENANT, STAFF, "gift_card", {
      enabled: true,
      expiryDays: null,
      allowRefundToAccount: true,
      maxBalance: null
    });
    const issued = await issueStoredValueAccount(
      tx,
      TENANT,
      STAFF,
      {
        idempotencyKey: crypto.randomUUID(),
        kind: "gift_card",
        amount: "50000.00",
        customerId: null,
        expiresAt: null,
        reason: null
      },
      new Date()
    );
    if (issued.kind !== "created") throw new Error(`card: ${issued.kind}`);
    return {
      id: issued.body.account.id,
      code: normalizeStoredValueCode(issued.body.code!)
    };
  });
}

/** Moves the store to the inventory ledger, with today's counts as the opening balance. */
async function useLedger(): Promise<void> {
  await getAdminSql()`
    INSERT INTO awcms_inventory_locations (id, tenant_id, code, name, status)
    VALUES (${LOCATION}, ${TENANT}, 'sales', 'sales', 'active')
  `;
  await inTenant((tx) =>
    runCommerceInventoryCutover(
      tx,
      TENANT,
      LOCATION,
      postOpeningThroughInventory,
      "counts-test"
    )
  );
}

// ---------------------------------------------------------------------------
// What the store says afterwards
// ---------------------------------------------------------------------------

async function stockOf(productId: string): Promise<number> {
  const rows = (await getAdminSql()`
    SELECT stock FROM awcms_commerce_products WHERE id = ${productId}
  `) as { stock: number }[];
  return Number(rows[0]!.stock);
}

async function variantStockOf(variantId: string): Promise<number> {
  const rows = (await getAdminSql()`
    SELECT stock FROM awcms_commerce_product_variants WHERE id = ${variantId}
  `) as { stock: number }[];
  return Number(rows[0]!.stock);
}

async function soldOf(productId: string): Promise<number> {
  const rows = (await getAdminSql()`
    SELECT sold FROM awcms_commerce_flash_sale_products WHERE product_id = ${productId}
  `) as { sold: number }[];
  return Number(rows[0]!.sold);
}

async function usesOf(code: string): Promise<number> {
  const rows = (await getAdminSql()`
    SELECT used_count FROM awcms_commerce_vouchers WHERE tenant_id = ${TENANT} AND code = ${code}
  `) as { used_count: number }[];
  return Number(rows[0]!.used_count);
}

async function orderCount(): Promise<number> {
  const rows = (await getAdminSql()`
    SELECT count(*)::int AS n FROM awcms_commerce_orders WHERE tenant_id = ${TENANT}
  `) as { n: number }[];
  return Number(rows[0]!.n);
}

async function statusOf(orderId: string): Promise<string> {
  const rows = (await getAdminSql()`
    SELECT status FROM awcms_commerce_orders WHERE id = ${orderId}
  `) as { status: string }[];
  return rows[0]!.status;
}

async function cancelEventsOf(orderId: string): Promise<number> {
  const rows = (await getAdminSql()`
    SELECT count(*)::int AS n FROM awcms_commerce_order_events
    WHERE order_id = ${orderId} AND to_status = 'cancelled'
  `) as { n: number }[];
  return Number(rows[0]!.n);
}

// ---------------------------------------------------------------------------
// The transactions that meet
// ---------------------------------------------------------------------------

type Line = { productId: string; variantId?: string; quantity: number };

const shopper = (index: number) => ({
  name: `Shopper ${index}`,
  phone: `08123456${7000 + index}`,
  email: null
});

function place(
  lines: Line[],
  options: { shopper?: number; voucherCode?: string } = {}
) {
  const input: CreateOrderInput = {
    idempotencyKey: crypto.randomUUID(),
    customer: shopper(options.shopper ?? 0),
    address: null,
    lines: lines.map((line) => ({
      productId: line.productId,
      variantId: line.variantId ?? null,
      quantity: line.quantity,
      serviceFormValues: null
    })),
    shipping: { method: "self_pickup" },
    payment: { method: "manual_qris" },
    voucherCode: options.voucherCode ?? null,
    insurance: false,
    notes: null,
    affiliateCode: null
  };
  return inTenant((tx) =>
    createOrderFromCart(tx, TENANT, mediaLibraryPortAdapter, input, NOW)
  );
}

type Placed = { id: string; code: string; phone: string };

/** The order of a purchase that has to succeed. */
async function orderOf(purchase: ReturnType<typeof place | typeof sell>) {
  const outcome = await purchase;
  if (outcome.kind !== "created") throw new Error(`order: ${outcome.kind}`);
  const rows = (await getAdminSql()`
    SELECT o.id, o.order_code AS code, c.phone FROM awcms_commerce_orders o
    JOIN awcms_commerce_customers c ON c.id = o.customer_id
    WHERE o.order_code = ${outcome.order.orderCode}
  `) as Placed[];
  return rows[0]!;
}

const placed = (...purchase: Parameters<typeof place>): Promise<Placed> =>
  orderOf(place(...purchase));

/** A sale at the till, to a customer who gave a phone number. */
function sell(lines: Line[], customer: number, card?: GiftCard) {
  const { name, phone } = shopper(customer);
  return inTenant((tx) =>
    createPosOrder(
      tx,
      TENANT,
      STAFF,
      mediaLibraryPortAdapter,
      {
        idempotencyKey: crypto.randomUUID(),
        customer: { name, phone },
        lines: lines.map((line) => ({
          productId: line.productId,
          variantId: line.variantId ?? null,
          quantity: line.quantity
        })),
        payment: card ? null : { method: "cash", amountTendered: "50000.00" },
        tenders: card
          ? [
              {
                tenderType: "gift_card",
                amount: "10000.00",
                reference: null,
                storedValueCode: card.code
              }
            ]
          : null,
        allowDue: false,
        notes: null
      },
      NOW
    )
  );
}

const cancelByStaff = (orderId: string) =>
  inTenant((tx) =>
    updateOrderStatusByAdmin(tx, TENANT, STAFF, orderId, "cancelled", null)
  );

const cancelByShopper = (order: { code: string; phone: string }) =>
  inTenant((tx) =>
    cancelOrderByCustomer(
      tx,
      TENANT,
      mediaLibraryPortAdapter,
      order.code,
      order.phone,
      null
    )
  );

/** What the provider's notice "this payment expired" does to an order. */
const expireByNotice = (orderId: string) =>
  inTenant((tx) => expireOrderBySystem(tx, TENANT, orderId));

/**
 * Makes the database read the lines of an order in this order of products. A
 * cancel used to give its lines back as the database read them, which nothing
 * decided; here both the ids and the position in the table do.
 */
async function readLinesAs(
  orderId: string,
  productIds: string[]
): Promise<void> {
  for (const [index, productId] of productIds.entries()) {
    await getAdminSql()`
      UPDATE awcms_commerce_order_items
      SET id = ${`${index}0000000-0000-4000-8000-${orderId.slice(-12)}`}
      WHERE order_id = ${orderId} AND product_id = ${productId}
    `;
  }
}

type Returned = {
  productId: string;
  quantity: number;
  disposition: "restock" | "damaged";
};

/**
 * Takes goods of an order back: `goods`, or every unit of it for the shelf. With
 * the money if `refund` is set.
 */
async function returnOf(
  orderId: string,
  { refund = false, goods }: { refund?: boolean; goods?: Returned[] } = {}
) {
  await getAdminSql()`
    UPDATE awcms_commerce_orders
    SET status = 'paid', payment_status = 'paid', paid_at = now()
    WHERE id = ${orderId} AND status = 'pending_payment'
  `;
  const items = (await getAdminSql()`
    SELECT id, product_id, quantity FROM awcms_commerce_order_items
    WHERE order_id = ${orderId}
  `) as { id: string; product_id: string; quantity: number }[];
  const lines = goods
    ? goods.map(({ productId, ...line }) => ({
        orderItemId: items.find((item) => item.product_id === productId)!.id,
        ...line
      }))
    : items.map((item) => ({
        orderItemId: item.id,
        quantity: item.quantity,
        disposition: "restock" as const
      }));
  return () =>
    inTenant((tx) =>
      createReturn(
        tx,
        TENANT,
        STAFF,
        orderId,
        {
          idempotencyKey: crypto.randomUUID(),
          kind: "return",
          lines: lines.map((line) => ({
            ...line,
            reason: "defective",
            note: null
          })),
          note: null,
          refund: refund
            ? {
                destination: "original_tender",
                shippingRefund: null,
                registerSessionId: null,
                storeCreditAccountId: null
              }
            : null,
          exchangeOrderId: null
        },
        NOW
      )
    );
}

async function untilWaiting(sessions: number): Promise<void> {
  for (let attempt = 0; attempt < 1200; attempt += 1) {
    const rows = (await getAdminSql()`
      SELECT count(*)::int AS n FROM pg_stat_activity
      WHERE datname = current_database() AND wait_event_type = 'Lock'
    `) as { n: number }[];
    if (Number(rows[0]!.n) >= sessions) return;
    await Bun.sleep(25);
  }
  throw new Error(`Fewer than ${sessions} transactions wait for a lock.`);
}

type Held = {
  products?: string[];
  variants?: string[];
  orders?: string[];
  flashSaleOf?: string;
  voucher?: string;
  giftCard?: string;
};

async function hold(tx: Bun.TransactionSQL, held: Held): Promise<void> {
  for (const id of held.products ?? []) {
    await tx`SELECT id FROM awcms_commerce_products WHERE id = ${id} FOR UPDATE`;
  }
  for (const id of held.variants ?? []) {
    await tx`SELECT id FROM awcms_commerce_product_variants WHERE id = ${id} FOR UPDATE`;
  }
  for (const id of held.orders ?? []) {
    await tx`SELECT id FROM awcms_commerce_orders WHERE id = ${id} FOR UPDATE`;
  }
  if (held.flashSaleOf) {
    await tx`
      SELECT id FROM awcms_commerce_flash_sale_products
      WHERE product_id = ${held.flashSaleOf} FOR UPDATE
    `;
  }
  if (held.voucher) {
    await tx`
      SELECT id FROM awcms_commerce_vouchers
      WHERE tenant_id = ${TENANT} AND code = ${held.voucher} FOR UPDATE
    `;
  }
  if (held.giftCard) {
    await tx`
      SELECT id FROM awcms_commerce_stored_value_accounts
      WHERE id = ${held.giftCard} FOR UPDATE
    `;
  }
}

/** What each transaction ended with: its outcome, or the error it threw. */
const endings = (results: PromiseSettledResult<unknown>[]): string[] =>
  results.map((result) => {
    if (result.status === "rejected") {
      const error = result.reason as Error;
      return `${error.constructor.name}: ${error.message}`;
    }
    const value = result.value as { kind?: string } | boolean | null;
    return typeof value === "object" && value !== null && value.kind
      ? value.kind
      : String(value !== null && value !== false);
  });

/** See "How two transactions meet" above. */
async function whileHeld(
  held: Held,
  starts: (() => Promise<unknown>)[]
): Promise<PromiseSettledResult<unknown>[]> {
  const running: Promise<unknown>[] = [];
  await getAdminSql().begin(async (tx) => {
    await hold(tx, held);
    for (const start of starts) {
      const outcome = start();
      outcome.catch(() => undefined);
      running.push(outcome);
      await untilWaiting(running.length);
    }
  });
  return Promise.allSettled(running);
}

suite("commerce counts when two things happen at once (ADR-0072)", () => {
  beforeAll(async () => {
    await setupIntegrationDatabase();
  }, 300_000);

  afterAll(async () => {
    await teardownIntegrationDatabase();
  }, LIMIT);

  beforeEach(async () => {
    await resetDatabase();
    await seedStore();
  }, LIMIT);

  // -------------------------------------------------------------------------
  describe("stock", () => {
    test(
      "the last unit goes to one of two shoppers, the other is told that the cart changed",
      async () => {
        const product = await seedProduct(1);
        const results = await whileHeld({ products: [product] }, [
          () => place([{ productId: product, quantity: 1 }], { shopper: 1 }),
          () => place([{ productId: product, quantity: 1 }], { shopper: 2 })
        ]);
        expect(endings(results)).toEqual(["created", "cart_changed"]);
        expect(results[1]).toMatchObject({
          value: {
            quote: { lines: [{ status: "out_of_stock", availableStock: 0 }] }
          }
        });
        expect(await stockOf(product)).toBe(0);
        expect(await orderCount()).toBe(1);
      },
      LIMIT
    );

    test(
      "the last unit of a variant goes to one of two shoppers",
      async () => {
        const product = await seedProduct(0);
        const variantId = await seedVariant(product, 1);
        const lines = [{ productId: product, variantId, quantity: 1 }];
        const results = await whileHeld({ variants: [variantId] }, [
          () => place(lines, { shopper: 1 }),
          () => place(lines, { shopper: 2 })
        ]);
        expect(endings(results)).toEqual(["created", "cart_changed"]);
        expect(await variantStockOf(variantId)).toBe(0);
      },
      LIMIT
    );

    test(
      "the last unit goes to one of two tills, the other is told that the cart changed",
      async () => {
        const product = await seedProduct(1);
        const lines = [{ productId: product, quantity: 1 }];
        const results = await whileHeld({ products: [product] }, [
          () => sell(lines, 1),
          () => sell(lines, 2)
        ]);
        expect(endings(results)).toEqual([
          "created",
          expect.stringMatching(/^PosCartChangedError: /)
        ]);
        expect(await stockOf(product)).toBe(0);
        expect(await orderCount()).toBe(1);
      },
      LIMIT
    );

    test(
      "orders for the same products in opposite order both go through",
      async () => {
        const a = await seedProduct(5);
        const b = await seedProduct(5);
        const results = await whileHeld({ products: [a, b] }, [
          () =>
            place(
              [
                { productId: a, quantity: 1 },
                { productId: b, quantity: 1 }
              ],
              { shopper: 1 }
            ),
          () =>
            place(
              [
                { productId: b, quantity: 1 },
                { productId: a, quantity: 1 }
              ],
              { shopper: 2 }
            )
        ]);
        expect(endings(results)).toEqual(["created", "created"]);
        expect([await stockOf(a), await stockOf(b)]).toEqual([3, 3]);
      },
      LIMIT
    );

    test(
      "an order with a bundle and one without it, for the same products in opposite order, both go through",
      async () => {
        const inBundle = await seedProduct(5);
        const alone = await seedProduct(5);
        const bundle = await seedBundle(inBundle, 1);
        const results = await whileHeld({ products: [inBundle] }, [
          () =>
            place(
              [
                { productId: bundle, quantity: 1 },
                { productId: alone, quantity: 1 }
              ],
              { shopper: 1 }
            ),
          () =>
            place(
              [
                { productId: alone, quantity: 1 },
                { productId: inBundle, quantity: 1 }
              ],
              { shopper: 2 }
            )
        ]);
        expect(endings(results)).toEqual(["created", "created"]);
        expect([await stockOf(inBundle), await stockOf(alone)]).toEqual([3, 3]);
      },
      LIMIT
    );

    test(
      "a cart that lists one product twice needs the stock for both lines",
      async () => {
        const product = await seedProduct(3);
        const short = await Promise.allSettled([
          place([
            { productId: product, quantity: 2 },
            { productId: product, quantity: 2 }
          ])
        ]);
        expect(endings(short)).toEqual(["cart_changed"]);
        expect(await stockOf(product)).toBe(3);

        const enough = await Promise.allSettled([
          place([
            { productId: product, quantity: 2 },
            { productId: product, quantity: 1 }
          ])
        ]);
        expect(endings(enough)).toEqual(["created"]);
        expect(await stockOf(product)).toBe(0);
      },
      LIMIT
    );

    test(
      "a flash sale stops at the stock when its quota is larger",
      async () => {
        const product = await seedProduct(2);
        await seedFlashSale(product, 10);
        const results = await Promise.allSettled([
          place([{ productId: product, quantity: 5 }])
        ]);
        expect(endings(results)).toEqual(["cart_changed"]);
        expect(results[0]).toMatchObject({
          value: { quote: { lines: [{ availableStock: 2 }] } }
        });
        expect(await soldOf(product)).toBe(0);
      },
      LIMIT
    );
  });

  // -------------------------------------------------------------------------
  describe("quotas", () => {
    for (const mode of ["counter", "ledger"] as const) {
      test(
        `a flash-sale quota holds for two shoppers at once (${mode})`,
        async () => {
          const product = await seedProduct(10);
          await seedFlashSale(product, 1);
          if (mode === "ledger") await useLedger();
          const results = await whileHeld({ flashSaleOf: product }, [
            () => place([{ productId: product, quantity: 1 }], { shopper: 1 }),
            () => place([{ productId: product, quantity: 1 }], { shopper: 2 })
          ]);
          expect(endings(results)).toEqual(["created", "cart_changed"]);
          expect(await soldOf(product)).toBe(1);
          expect(await stockOf(product)).toBe(9);
        },
        LIMIT
      );

      test(
        `a flash-sale quota holds for a shopper and a till at once (${mode})`,
        async () => {
          const product = await seedProduct(10);
          await seedFlashSale(product, 1);
          if (mode === "ledger") await useLedger();
          const lines = [{ productId: product, quantity: 1 }];
          const results = await whileHeld({ flashSaleOf: product }, [
            () => place(lines, { shopper: 1 }),
            () => sell(lines, 2)
          ]);
          expect(endings(results)).toEqual([
            "created",
            expect.stringMatching(/^PosCartChangedError: /)
          ]);
          expect(await soldOf(product)).toBe(1);
          expect(await stockOf(product)).toBe(9);
        },
        LIMIT
      );

      test(
        `a voucher quota holds for two shoppers with different carts at once (${mode})`,
        async () => {
          const a = await seedProduct(10);
          const b = await seedProduct(10);
          await seedVoucher("SEKALI", 1);
          if (mode === "ledger") await useLedger();
          const results = await whileHeld({ voucher: "SEKALI" }, [
            () =>
              place([{ productId: a, quantity: 1 }], {
                shopper: 1,
                voucherCode: "SEKALI"
              }),
            () =>
              place([{ productId: b, quantity: 1 }], {
                shopper: 2,
                voucherCode: "SEKALI"
              })
          ]);
          expect(endings(results)).toEqual(["created", "cart_changed"]);
          expect(results[1]).toMatchObject({
            value: {
              quote: { voucher: { valid: false, reason: "quota_exhausted" } }
            }
          });
          expect(await usesOf("SEKALI")).toBe(1);
          expect(await stockOf(b)).toBe(10);
        },
        LIMIT
      );
    }

    test(
      "a voucher is counted however its code is typed, and a cancel gives the use back",
      async () => {
        const product = await seedProduct(10);
        await seedVoucher("SEKALI", 1);
        const lines = [{ productId: product, quantity: 1 }];

        const first = await placed(lines, { voucherCode: " sekali " });
        expect(await usesOf("SEKALI")).toBe(1);

        await placed(lines, { shopper: 1, voucherCode: "Sekali" });
        expect(await usesOf("SEKALI")).toBe(1);
        const discounts = (await getAdminSql()`
          SELECT voucher_code, voucher_discount::text AS discount
          FROM awcms_commerce_orders WHERE tenant_id = ${TENANT}
          ORDER BY voucher_discount DESC
        `) as { voucher_code: string | null; discount: string }[];
        expect(discounts.map((row) => row.discount)).toEqual([
          "1000.00",
          "0.00"
        ]);
        expect(discounts[0]!.voucher_code).toBe("SEKALI");

        await cancelByStaff(first.id);
        expect(await usesOf("SEKALI")).toBe(0);
      },
      LIMIT
    );

    test(
      "canceling an order on which the voucher did not apply gives no use back",
      async () => {
        const product = await seedProduct(10);
        await seedVoucher("SEKALI", 1);
        const lines = [{ productId: product, quantity: 1 }];
        await placed(lines, { voucherCode: "SEKALI" });
        const late = await placed(lines, {
          shopper: 1,
          voucherCode: "SEKALI"
        });
        await cancelByStaff(late.id);
        expect(await usesOf("SEKALI")).toBe(1);
      },
      LIMIT
    );

    test(
      "a flash sale and a voucher without a quota stay without one",
      async () => {
        const product = await seedProduct(10);
        await seedFlashSale(product, 0);
        await seedVoucher("SELALU", 0);
        const lines = [{ productId: product, quantity: 1 }];
        const results = await whileHeld({ products: [product] }, [
          () => place(lines, { shopper: 1, voucherCode: "SELALU" }),
          () => place(lines, { shopper: 2, voucherCode: "SELALU" })
        ]);
        expect(endings(results)).toEqual(["created", "created"]);
        expect(await soldOf(product)).toBe(2);
        expect(await usesOf("SELALU")).toBe(2);
      },
      LIMIT
    );
  });

  // -------------------------------------------------------------------------
  describe("giving counts back", () => {
    test(
      "two cancels of orders with the same products in opposite order both go through",
      async () => {
        const a = await seedProduct(10);
        const b = await seedProduct(10);
        const first = await placed([
          { productId: a, quantity: 1 },
          { productId: b, quantity: 1 }
        ]);
        const second = await placed(
          [
            { productId: b, quantity: 1 },
            { productId: a, quantity: 1 }
          ],
          { shopper: 1 }
        );
        await readLinesAs(first.id, [a, b]);
        await readLinesAs(second.id, [b, a]);
        const results = await whileHeld({ products: [a] }, [
          () => cancelByStaff(first.id),
          () => cancelByStaff(second.id)
        ]);
        expect(endings(results)).toEqual(["true", "true"]);
        expect([await stockOf(a), await stockOf(b)]).toEqual([10, 10]);
      },
      LIMIT
    );

    test(
      "a cancel and a new order for the same products both go through",
      async () => {
        const a = await seedProduct(10);
        const b = await seedProduct(10);
        const old = await placed([
          { productId: a, quantity: 1 },
          { productId: b, quantity: 1 }
        ]);
        await readLinesAs(old.id, [a, b]);
        const results = await whileHeld({ products: [a] }, [
          () => cancelByStaff(old.id),
          () =>
            place(
              [
                { productId: b, quantity: 1 },
                { productId: a, quantity: 1 }
              ],
              { shopper: 1 }
            )
        ]);
        expect(endings(results)).toEqual(["true", "created"]);
        expect([await stockOf(a), await stockOf(b)]).toEqual([9, 9]);
      },
      LIMIT
    );

    test(
      "a return and a new order for the same product and variant both go through",
      async () => {
        // A return used to go by id alone, so a variant could come before a
        // product. These ids make sure that it would.
        const product = await seedProduct(10, {
          id: "ffffffff-0000-4000-8000-000000000001"
        });
        const variantId = await seedVariant(
          await seedProduct(0),
          10,
          "00000000-0000-4000-8000-000000000001"
        );
        const variantOf = (await getAdminSql()`
          SELECT product_id FROM awcms_commerce_product_variants WHERE id = ${variantId}
        `) as { product_id: string }[];
        const lines = [
          { productId: product, quantity: 1 },
          { productId: variantOf[0]!.product_id, variantId, quantity: 1 }
        ];
        const giveBack = await returnOf((await placed(lines)).id);
        const results = await whileHeld({ variants: [variantId] }, [
          () => place(lines, { shopper: 1 }),
          giveBack
        ]);
        expect(endings(results)).toEqual(["created", "created"]);
        expect([
          await stockOf(product),
          await variantStockOf(variantId)
        ]).toEqual([9, 9]);
      },
      LIMIT
    );

    for (const mode of ["counter", "ledger"] as const) {
      test(
        `a cancel gives back only the units that no return has dealt with (${mode})`,
        async () => {
          const onSale = await seedProduct(10);
          const damaged = await seedProduct(10);
          const inBundle = await seedProduct(10);
          const bundle = await seedBundle(inBundle, 2);
          await seedFlashSale(onSale, 5);
          if (mode === "ledger") await useLedger();
          const counts = async () => [
            await stockOf(onSale),
            await stockOf(damaged),
            await stockOf(inBundle),
            await soldOf(onSale)
          ];
          const order = await placed([
            { productId: onSale, quantity: 3 },
            { productId: damaged, quantity: 3 },
            { productId: bundle, quantity: 2 }
          ]);
          expect(await counts()).toEqual([7, 7, 6, 3]);

          const takeBack = await returnOf(order.id, {
            goods: [
              { productId: onSale, quantity: 2, disposition: "restock" },
              { productId: damaged, quantity: 2, disposition: "damaged" },
              { productId: bundle, quantity: 1, disposition: "restock" }
            ]
          });
          await takeBack();
          expect(await counts()).toEqual([9, 7, 8, 3]);

          await cancelByStaff(order.id);
          expect(await counts()).toEqual([10, 8, 10, 0]);
        },
        LIMIT
      );
    }

    test(
      "two members of staff cancel one order: it is canceled once",
      async () => {
        const product = await seedProduct(5);
        const order = await placed([{ productId: product, quantity: 2 }]);
        const results = await whileHeld({ orders: [order.id] }, [
          () => cancelByStaff(order.id),
          () => cancelByStaff(order.id)
        ]);
        expect(endings(results)).toEqual([
          "true",
          expect.stringMatching(/^IllegalOrderStatusTransitionError: /)
        ]);
        expect(await stockOf(product)).toBe(5);
        expect(await cancelEventsOf(order.id)).toBe(1);
      },
      LIMIT
    );

    test(
      "a member of staff and the shopper cancel one order: it is canceled once",
      async () => {
        const product = await seedProduct(5);
        const order = await placed([{ productId: product, quantity: 2 }]);
        const results = await whileHeld({ orders: [order.id] }, [
          () => cancelByShopper(order),
          () => cancelByStaff(order.id)
        ]);
        expect(endings(results)).toEqual([
          "true",
          expect.stringMatching(/^IllegalOrderStatusTransitionError: /)
        ]);
        expect(await stockOf(product)).toBe(5);
        expect(await cancelEventsOf(order.id)).toBe(1);
      },
      LIMIT
    );

    test(
      "an order that has just expired is not canceled as well",
      async () => {
        const product = await seedProduct(5);
        const order = await placed([{ productId: product, quantity: 2 }]);
        const results = await whileHeld({ orders: [order.id] }, [
          () => expireByNotice(order.id),
          () => cancelByStaff(order.id)
        ]);
        expect(results[0]!.status).toBe("fulfilled");
        expect(endings(results)[1]).toMatch(
          /^IllegalOrderStatusTransitionError: /
        );
        expect(await statusOf(order.id)).toBe("expired");
        expect(await stockOf(product)).toBe(5);
        expect(await cancelEventsOf(order.id)).toBe(0);
      },
      LIMIT
    );

    test(
      "an expiry that meets a cancel leaves the order canceled and does not fail",
      async () => {
        const product = await seedProduct(5);
        const order = await placed([{ productId: product, quantity: 2 }]);
        const results = await whileHeld({ orders: [order.id] }, [
          () => cancelByShopper(order),
          () => expireByNotice(order.id)
        ]);
        expect(endings(results)).toEqual(["true", "false"]);
        expect(await statusOf(order.id)).toBe("cancelled");
        expect(await stockOf(product)).toBe(5);
      },
      LIMIT
    );

    test(
      "the expiry job gives back stock, quota and voucher use with the rights of its own role",
      async () => {
        if (!workerRoleActivated) return;
        const product = await seedProduct(10);
        const inBundle = await seedProduct(10);
        const bundle = await seedBundle(inBundle, 2);
        const withVariant = await seedProduct(0);
        const variantId = await seedVariant(withVariant, 10);
        await seedFlashSale(product, 5);
        await seedVoucher("SEKALI", 1);
        await placed(
          [
            { productId: product, quantity: 1 },
            { productId: bundle, quantity: 1 },
            { productId: withVariant, variantId, quantity: 1 }
          ],
          { voucherCode: "SEKALI" }
        );
        expect([await stockOf(inBundle), await soldOf(product)]).toEqual([
          8, 1
        ]);

        const result = await expireOrdersForTenant(
          getWorkerRoleSql(),
          TENANT,
          AFTER_EXPIRY
        );
        expect(result).toEqual({
          expiredCount: 1,
          failedCount: 0,
          partial: false
        });
        expect([
          await stockOf(product),
          await stockOf(inBundle),
          await variantStockOf(variantId),
          await soldOf(product),
          await usesOf("SEKALI")
        ]).toEqual([10, 10, 10, 0, 0]);
      },
      LIMIT
    );

    test(
      "the expiry job finishes one order before it takes the products of the next",
      async () => {
        const a = await seedProduct(10);
        const b = await seedProduct(10);
        const first = await placed([{ productId: a, quantity: 1 }]);
        const second = await placed([{ productId: b, quantity: 1 }], {
          shopper: 1
        });
        await getAdminSql()`
          UPDATE awcms_commerce_orders SET expires_at = expires_at - interval '1 hour'
          WHERE id = ${first.id}
        `;

        let running!: Promise<{ expiredCount: number }>;
        await getAdminSql().begin(async (tx) => {
          await hold(tx, { products: [b] });
          running = expireOrdersForTenant(
            getRuntimeSql(),
            TENANT,
            AFTER_EXPIRY
          );
          running.catch(() => undefined);
          await untilWaiting(1);
          // The job waits for the product of the second order. The first order
          // is finished and holds nothing that a shopper could wait for.
          expect(await statusOf(first.id)).toBe("expired");
          expect(await stockOf(a)).toBe(10);
        });
        expect((await running).expiredCount).toBe(2);
        expect(await statusOf(second.id)).toBe("expired");
        expect(await stockOf(b)).toBe(10);
      },
      LIMIT
    );

    test(
      "a run of the expiry job ends with its share, and the next one goes on",
      async () => {
        const product = await seedProduct(10);
        for (const shopper of [0, 1, 2]) {
          await placed([{ productId: product, quantity: 1 }], { shopper });
        }
        const run = () =>
          expireOrdersForTenant(getRuntimeSql(), TENANT, AFTER_EXPIRY, {
            batchLimit: 2
          });
        expect(await run()).toEqual({
          expiredCount: 2,
          failedCount: 0,
          partial: true
        });
        expect(await stockOf(product)).toBe(9);
        expect(await run()).toEqual({
          expiredCount: 1,
          failedCount: 0,
          partial: false
        });
        expect(await stockOf(product)).toBe(10);
      },
      LIMIT
    );

    test(
      "the expiry job does not wait for an order that somebody else is working on",
      async () => {
        const product = await seedProduct(10);
        const lines = [{ productId: product, quantity: 1 }];
        const busy = await placed(lines, { shopper: 1 });
        const free = await placed(lines, { shopper: 2 });
        await getAdminSql().begin(async (tx) => {
          await hold(tx, { orders: [busy.id] });
          expect(
            await expireOrdersForTenant(getRuntimeSql(), TENANT, AFTER_EXPIRY)
          ).toEqual({ expiredCount: 1, failedCount: 0, partial: false });
        });
        expect([await statusOf(busy.id), await statusOf(free.id)]).toEqual([
          "pending_payment",
          "expired"
        ]);
        expect(await stockOf(product)).toBe(9);
      },
      LIMIT
    );
  });

  // -------------------------------------------------------------------------
  describe("an order that cannot expire", () => {
    /**
     * Due orders that give a unit back to a count that holds no more, and one
     * that can expire. `later` of the stuck ones came due after it.
     */
    async function stuckAndNext({ earlier = 1, later = 0 } = {}) {
      const full = await seedProduct(10);
      const product = await seedProduct(10);
      const place = async (
        productId: string,
        shopper: number,
        hours: number
      ) => {
        const order = await placed([{ productId, quantity: 1 }], { shopper });
        await getAdminSql()`
          UPDATE awcms_commerce_orders
          SET expires_at = expires_at + make_interval(hours => ${hours}::int)
          WHERE id = ${order.id}
        `;
        return order;
      };
      const next = await place(product, 0, 0);
      const stuck = await place(full, 1, -1);
      for (let index = 1; index < earlier; index += 1) {
        await place(full, index + 1, -1 - index);
      }
      for (let index = 0; index < later; index += 1) {
        await place(full, earlier + index + 1, 1 + index);
      }
      await getAdminSql()`
        UPDATE awcms_commerce_products SET stock = 2147483647 WHERE id = ${full}
      `;
      return { product, stuck, next };
    }

    test(
      "costs the orders after it nothing, and is counted and logged",
      async () => {
        const { product, stuck, next } = await stuckAndNext();
        const logged = spyOn(console, "log").mockImplementation(() => {});
        let result: unknown;
        let entries: { message?: string; orderId?: string }[];
        try {
          result = await expireOrdersForTenant(
            getRuntimeSql(),
            TENANT,
            AFTER_EXPIRY
          );
          entries = logged.mock.calls.map(([line]) => JSON.parse(String(line)));
        } finally {
          logged.mockRestore();
        }
        expect(result).toEqual({
          expiredCount: 1,
          failedCount: 1,
          partial: false
        });
        expect([await statusOf(stuck.id), await statusOf(next.id)]).toEqual([
          "pending_payment",
          "expired"
        ]);
        expect(await stockOf(product)).toBe(10);
        expect(entries).toContainEqual(
          expect.objectContaining({
            message: "commerce.orders.expiry_failed",
            orderId: stuck.id
          })
        );
      },
      LIMIT
    );

    test(
      "does not take the place of another one, however many there are",
      async () => {
        const { next } = await stuckAndNext({ earlier: 2, later: 2 });
        expect(
          await expireOrdersForTenant(getRuntimeSql(), TENANT, AFTER_EXPIRY, {
            batchLimit: 2
          })
        ).toEqual({ expiredCount: 1, failedCount: 4, partial: false });
        expect(await statusOf(next.id)).toBe("expired");
      },
      LIMIT
    );

    test(
      "is left for the next run when this one has to stop",
      async () => {
        const product = await seedProduct(10);
        const due = await placed([{ productId: product, quantity: 1 }]);
        expect(
          await expireOrdersForTenant(getRuntimeSql(), TENANT, AFTER_EXPIRY, {
            signal: AbortSignal.abort()
          })
        ).toEqual({ expiredCount: 0, failedCount: 0, partial: true });
        expect(await statusOf(due.id)).toBe("pending_payment");
      },
      LIMIT
    );

    test(
      "ends the scheduled job as failed, after the others have expired",
      async () => {
        const { stuck, next } = await stuckAndNext();
        const job = Bun.spawn(["bun", "run", "commerce:orders:expire"], {
          cwd: resolve(import.meta.dir, "../.."),
          env: {
            ...process.env,
            DATABASE_URL: appRoleUrlForDatabase(EPHEMERAL_DATABASE_NAME),
            WORKER_DATABASE_URL: workerRoleUrlForDatabase(
              EPHEMERAL_DATABASE_NAME
            )
          },
          stdout: "pipe",
          stderr: "pipe"
        });
        const [output, errors, exitCode] = await Promise.all([
          new Response(job.stdout).text(),
          new Response(job.stderr).text(),
          job.exited
        ]);
        expect([await statusOf(stuck.id), await statusOf(next.id)]).toEqual([
          "pending_payment",
          "expired"
        ]);
        expect(`${output}\n${errors}`).toContain("1 order(s) could not expire");
        expect(exitCode).toBe(1);
      },
      LIMIT
    );

    test(
      "ends the run when the database takes no work",
      async () => {
        const product = await seedProduct(10);
        await placed([{ productId: product, quantity: 1 }]);
        await placed([{ productId: product, quantity: 1 }], { shopper: 1 });

        let calls = 0;
        const busyAfterTheList = new Proxy(getRuntimeSql(), {
          get(target, name) {
            if (name !== "begin") return Reflect.get(target, name);
            return (work: (tx: Bun.TransactionSQL) => Promise<unknown>) => {
              calls += 1;
              if (calls === 1) return target.begin(work);
              throw new DatabaseBusyError(
                "No room.",
                "background_sync",
                1,
                new Response(null, { status: 503 })
              );
            };
          }
        });
        await expect(
          expireOrdersForTenant(busyAfterTheList, TENANT, AFTER_EXPIRY)
        ).rejects.toBeInstanceOf(DatabaseBusyError);
        // One call for the list, one for the first order, none for the second.
        expect(calls).toBe(2);
      },
      LIMIT
    );
  });

  // -------------------------------------------------------------------------
  describe("what else an order touches", () => {
    test(
      "a shopper and a till with the same new phone number both go through",
      async () => {
        const product = await seedProduct(5);
        const lines = [{ productId: product, quantity: 1 }];
        const results = await whileHeld({ products: [product] }, [
          () => place(lines, { shopper: 1 }),
          () => sell(lines, 1)
        ]);
        expect(endings(results)).toEqual(["created", "created"]);
        expect(await stockOf(product)).toBe(3);
      },
      LIMIT
    );

    test(
      "a return onto a gift card and a sale paid with the same card both go through",
      async () => {
        const product = await seedProduct(5);
        const lines = [{ productId: product, quantity: 1 }];
        const card = await issueGiftCard();
        const bought = await orderOf(sell(lines, 1, card));
        const results = await whileHeld({ giftCard: card.id }, [
          await returnOf(bought.id, { refund: true }),
          () => sell(lines, 1, card)
        ]);
        expect(endings(results)).toEqual(["created", "created"]);
        expect(await stockOf(product)).toBe(4);
      },
      LIMIT
    );

    test(
      "an edit that does not name the stock keeps the units sold in the meantime",
      async () => {
        const product = await seedProduct(5);
        const variantId = await seedVariant(product, 5);
        const edits = async (
          table: "products" | "variants",
          edit: () => Promise<unknown>
        ) => {
          let running!: Promise<unknown>;
          await getAdminSql().begin(async (tx) => {
            if (table === "products") {
              await tx`UPDATE awcms_commerce_products SET stock = stock - 2 WHERE id = ${product}`;
            } else {
              await tx`UPDATE awcms_commerce_product_variants SET stock = stock - 2 WHERE id = ${variantId}`;
            }
            running = edit();
            running.catch(() => undefined);
            await untilWaiting(1);
          });
          await running;
        };

        await edits("products", () =>
          inTenant((tx) =>
            updateProduct(tx, TENANT, STAFF, product, { name: "Nama baru" })
          )
        );
        expect(await stockOf(product)).toBe(3);

        await edits("variants", () =>
          inTenant((tx) =>
            updateProductVariant(tx, TENANT, STAFF, product, variantId, {
              value: "M"
            })
          )
        );
        expect(await variantStockOf(variantId)).toBe(3);

        // An edit that names the stock still sets it.
        await inTenant((tx) =>
          updateProduct(tx, TENANT, STAFF, product, { stock: 0 })
        );
        expect(await stockOf(product)).toBe(0);
      },
      LIMIT
    );
  });
});
