/**
 * A refusal the shop's own page can read (issue #695).
 *
 * The storefront calls these routes from another origin. A route that refuses
 * by throwing (the rollback is the point) answers in its `catch`, and an answer
 * without `Access-Control-Allow-Origin` reaches the page as a network error:
 * the shopper is told to check the connection although the store has decided.
 *
 * Real route handlers against a migrated PostgreSQL. Each case asserts what the
 * browser needs to hand the answer to the page: the exact origin, never `*` and
 * never credentials, and the error envelope the storefront client reads.
 */
import {
  afterAll,
  beforeAll,
  beforeEach,
  describe,
  expect,
  test
} from "bun:test";

import { resetRateLimitForTests } from "../../src/lib/security/rate-limit";
import { saveStoreSettings } from "../../src/modules/commerce/application/store-settings-directory";
import { validateStoreSettingsInput } from "../../src/modules/commerce/domain/store-settings-validation";
import { POST as createOrder } from "../../src/pages/api/v1/commerce/storefront/orders/index";
import { POST as cancelOrder } from "../../src/pages/api/v1/commerce/storefront/orders/[orderCode]/cancel";
import { POST as confirmPayment } from "../../src/pages/api/v1/commerce/storefront/orders/[orderCode]/payment-confirmations";
import {
  callStorefront,
  loadStorefrontHandlers,
  wellFormed
} from "../support/commerce-storefront-handlers";
import {
  ensureHandlerDatabaseReady,
  getHandlerAdminSql,
  integrationEnabled,
  invoke,
  resetHandlerDatabase,
  teardownHandlerDatabase
} from "./harness";

const suite = integrationEnabled ? describe : describe.skip;

const TENANT = "69500000-0695-4000-8000-00000000000a";
const NEIGHBOR = "69500000-0695-4000-8000-00000000000b";
const LOCATION = "69500000-0695-4000-8000-0000000000b1";
const ACTOR = "69500000-0695-4000-8000-0000000000ac";
const SHOP = "https://shop.refusals.example";
const NEIGHBOR_SHOP = "https://neighbor.refusals.example";
const STRANGER = "https://elsewhere.example";
const PHONE = "+6281300000695";

type Envelope = {
  success: boolean;
  error?: { code: string; message: string; details?: { field: string }[] };
};
type Answer = Awaited<ReturnType<typeof invoke<Envelope>>>;

/** Of the shop that was seeded last. */
let productId = "";
let customerId = "";

/** An open shop with one product on sale and one customer. */
async function seedShop(tenantId = TENANT, origin = SHOP): Promise<void> {
  const admin = getHandlerAdminSql();
  const host = new URL(origin).hostname;
  await admin`
    INSERT INTO awcms_tenants (id, tenant_code, tenant_name, status)
    VALUES (${tenantId}, ${host.split(".")[0]!}, 'Refusals', 'active')
  `;
  await admin`
    INSERT INTO awcms_modules (module_key, module_name)
    VALUES ('commerce', 'Commerce') ON CONFLICT (module_key) DO NOTHING
  `;
  await admin`
    INSERT INTO awcms_tenant_modules (tenant_id, module_key, enabled)
    VALUES (${tenantId}, 'commerce', true)
  `;
  await admin`
    INSERT INTO awcms_tenant_domains
      (tenant_id, hostname, normalized_hostname, status, verified_at)
    VALUES (${tenantId}, ${host}, ${host}, 'active', now())
  `;
  const settings = validateStoreSettingsInput({
    storeName: "Refusals",
    shipping: { selfPickup: true },
    payment: { manualQris: { active: true, mediaObjectId: null } }
  });
  if (!settings.valid) throw new Error(JSON.stringify(settings.errors));
  await admin.begin(async (tx) => {
    await tx`SELECT set_config('app.current_tenant_id', ${tenantId}, true)`;
    await saveStoreSettings(tx, tenantId, ACTOR, settings.value);
  });

  const product = (await admin`
    INSERT INTO awcms_commerce_products
      (tenant_id, sku, name, slug, price, stock, status)
    VALUES (${tenantId}, 'RR-1', 'Coffee', 'coffee', '10000.00', 100, 'active')
    RETURNING id
  `) as { id: string }[];
  productId = product[0]!.id;
  const customer = (await admin`
    INSERT INTO awcms_commerce_customers (tenant_id, name, phone)
    VALUES (${tenantId}, 'Shopper', ${PHONE}) RETURNING id
  `) as { id: string }[];
  customerId = customer[0]!.id;
}

/** An order of the shopper with one item; returns its ids. */
async function seedOrder(
  orderCode: string,
  status: "pending_payment" | "shipped",
  tenantId = TENANT
): Promise<{ orderId: string; itemId: string }> {
  const admin = getHandlerAdminSql();
  const order = (await admin`
    INSERT INTO awcms_commerce_orders
      (tenant_id, order_code, customer_id, status, payment_method, payment_status,
       shipping_method, shipping_cost, subtotal, discount, voucher_discount,
       insurance_fee, tax, total)
    VALUES (${tenantId}, ${orderCode}, ${customerId}, ${status}, 'manual_qris', 'unpaid',
            'self_pickup', '0.00', '10000.00', '0.00', '0.00', '0.00', '0.00', '10000.00')
    RETURNING id
  `) as { id: string }[];
  const item = (await admin`
    INSERT INTO awcms_commerce_order_items
      (tenant_id, order_id, product_id, name, unit_price, quantity, line_total)
    VALUES (${tenantId}, ${order[0]!.id}, ${productId}, 'Coffee', '10000.00', 1, '10000.00')
    RETURNING id
  `) as { id: string }[];
  return { orderId: order[0]!.id, itemId: item[0]!.id };
}

/** Makes the order a reservation that already holds a deposit. */
async function holdDeposit(orderId: string, itemId: string): Promise<void> {
  await getHandlerAdminSql().begin(async (tx) => {
    // The reservation and the offering belong to other tables this case does
    // not read, so their foreign keys are not checked here.
    await tx`SET LOCAL session_replication_role = replica`;
    await tx`
      INSERT INTO awcms_commerce_booking_reservation_links
        (tenant_id, order_id, order_item_id, reservation_id, offering_link_id,
         client_key, request_hash)
      VALUES (${TENANT}, ${orderId}, ${itemId}, ${crypto.randomUUID()},
              ${crypto.randomUUID()}, 'refusals', 'refusals')
    `;
    await tx`
      INSERT INTO awcms_commerce_payment_allocations
        (tenant_id, order_id, kind, tender_type, amount, status, source,
         source_key, actor_kind, settled_at)
      VALUES (${TENANT}, ${orderId}, 'payment', 'manual_qris', '3000.00',
              'succeeded', 'admin', 'refusals', 'system', now())
    `;
  });
}

/** Stock kept by the inventory ledger, at a location that takes no movements. */
async function closeStockLocation(): Promise<void> {
  const admin = getHandlerAdminSql();
  await admin`
    INSERT INTO awcms_inventory_locations (id, tenant_id, code, name, status)
    VALUES (${LOCATION}, ${TENANT}, 'main', 'Main', 'inactive')
  `;
  await admin`
    UPDATE awcms_commerce_store_settings
    SET inventory_mode = 'ledger', inventory_location_id = ${LOCATION}
    WHERE tenant_id = ${TENANT}
  `;
}

function send(
  route: Parameters<typeof invoke>[0],
  body: unknown,
  options: { orderCode?: string; origin?: string } = {}
): Promise<Answer> {
  return invoke<Envelope>(route, {
    method: "POST",
    path: "/api/v1/commerce/storefront/orders",
    headers: {
      "content-type": "application/json",
      origin: options.origin ?? SHOP
    },
    params: options.orderCode ? { orderCode: options.orderCode } : {},
    body
  });
}

const cart = (
  quantity: number,
  idempotencyKey: string = crypto.randomUUID()
) => ({
  lines: [{ productId, quantity }],
  shipping: { method: "self_pickup" },
  idempotencyKey,
  customer: { name: "Shopper", phone: PHONE, email: null },
  address: null,
  payment: { method: "manual_qris" }
});

const REFUSALS: {
  name: string;
  code: string;
  attempt: () => Promise<Answer>;
}[] = [
  {
    name: "cancelling an order that has been sent",
    code: "ORDER_NOT_CANCELLABLE",
    attempt: async () => {
      await seedOrder("RR-SENT", "shipped");
      return send(cancelOrder, { phone: PHONE }, { orderCode: "RR-SENT" });
    }
  },
  {
    name: "cancelling a reservation that holds a deposit",
    code: "BOOKING_ORDER_USE_ADAPTER",
    attempt: async () => {
      const { orderId, itemId } = await seedOrder("RR-STAY", "pending_payment");
      await holdDeposit(orderId, itemId);
      return send(cancelOrder, { phone: PHONE }, { orderCode: "RR-STAY" });
    }
  },
  {
    name: "cancelling an order whose stock cannot be put back",
    code: "INVENTORY_UNAVAILABLE",
    attempt: async () => {
      await seedOrder("RR-STOCK", "pending_payment");
      await closeStockLocation();
      return send(cancelOrder, { phone: PHONE }, { orderCode: "RR-STOCK" });
    }
  },
  {
    name: "reporting a payment for an order that no longer waits for one",
    code: "ORDER_NOT_PAYABLE",
    attempt: async () => {
      await seedOrder("RR-PAID", "shipped");
      return send(
        confirmPayment,
        { phone: PHONE, method: "manual_qris", amount: "10000.00" },
        { orderCode: "RR-PAID" }
      );
    }
  },
  {
    name: "ordering a changed cart under a key that is already used",
    code: "IDEMPOTENCY_CONFLICT",
    attempt: async () => {
      const key = crypto.randomUUID();
      const first = await send(createOrder, cart(1, key));
      expect(first.status).toBe(201);
      return send(createOrder, cart(2, key));
    }
  },
  {
    name: "ordering while the stock cannot be booked",
    code: "INVENTORY_UNAVAILABLE",
    attempt: async () => {
      await closeStockLocation();
      return send(createOrder, cart(1));
    }
  }
];

let handlerReady = false;

function skipUnlessHandlerReady(): boolean {
  if (handlerReady) return false;
  console.warn(
    "[skip] handler database is not migrated - run 'bun run db:migrate' against DATABASE_URL."
  );
  return true;
}

suite("commerce: the storefront can read why an order was refused", () => {
  beforeAll(async () => {
    handlerReady = await ensureHandlerDatabaseReady();
  });

  afterAll(async () => {
    await teardownHandlerDatabase();
  });

  beforeEach(async () => {
    if (!handlerReady) return;
    await resetHandlerDatabase();
    resetRateLimitForTests();
    await seedShop();
  });

  test.each(REFUSALS)("$name: $code", async ({ code, attempt }) => {
    if (skipUnlessHandlerReady()) return;
    const { status, body, response } = await attempt();

    expect(body.error?.code).toBe(code);
    expect(status).toBe(409);
    expect(body.success).toBe(false);
    expect(response.headers.get("access-control-allow-origin")).toBe(SHOP);
    expect(response.headers.get("vary")).toBe("Origin");
    expect(response.headers.has("access-control-allow-credentials")).toBe(
      false
    );
  });

  // Issue #722: the number of any picture of the shop used to be stored here,
  // and the clean-up of deleted pictures then kept that picture for good.
  test("a payment report that names a proof image is refused, and nothing is stored", async () => {
    if (skipUnlessHandlerReady()) return;
    await seedOrder("RR-PROOF", "pending_payment");
    const report = (proofMediaObjectId: string | null) =>
      send(
        confirmPayment,
        {
          phone: PHONE,
          method: "manual_qris",
          amount: "10000.00",
          proofMediaObjectId
        },
        { orderCode: "RR-PROOF" }
      );
    const stored = () => getHandlerAdminSql()`
      SELECT proof_media_object_id AS proof
      FROM awcms_commerce_payment_confirmations WHERE tenant_id = ${TENANT}
    `;

    for (const proof of [crypto.randomUUID(), "not-an-id"]) {
      const { status, body } = await report(proof);
      expect([
        proof,
        status,
        body.error?.code,
        body.error?.details?.map(({ field }) => field)
      ]).toEqual([proof, 400, "VALIDATION_ERROR", ["proofMediaObjectId"]]);
    }
    expect([...(await stored())]).toEqual([]);

    expect((await report(null)).status).toBe(201);
    expect([...(await stored())]).toEqual([{ proof: null }]);
  });

  test("an origin of no shop is refused as before and may not read the answer", async () => {
    if (skipUnlessHandlerReady()) return;
    await seedOrder("RR-SENT", "shipped");
    const { status, body, response } = await send(
      cancelOrder,
      { phone: PHONE },
      { orderCode: "RR-SENT", origin: STRANGER }
    );

    expect(status).toBe(404);
    expect(body.error?.code).toBe("NOT_FOUND");
    expect(response.headers.has("access-control-allow-origin")).toBe(false);
  });

  test("whatever a route says after the lookup, the shop's page can read it and a stranger's cannot", async () => {
    if (skipUnlessHandlerReady()) return;
    const readableBy = async (origin: string): Promise<string[]> => {
      const names: string[] = [];
      for (const handler of handlers) {
        resetRateLimitForTests();
        // `commerce-storefront-early-answers.test.ts` proves that such a
        // request is answered only after the lookup.
        const { headers } = await callStorefront(handler, {
          ...wellFormed(handler),
          origin
        });
        const allowed = headers.get("access-control-allow-origin");
        if (allowed !== null) {
          expect([handler.name, allowed]).toEqual([handler.name, origin]);
          names.push(handler.name);
        }
      }
      return names;
    };
    const handlers = await loadStorefrontHandlers();
    // The shopper opens the document itself; no page fetches it.
    const opened = "GET document-links/[token].ts";

    expect(await readableBy(SHOP)).toEqual(
      handlers.map(({ name }) => name).filter((name) => name !== opened)
    );
    expect(await readableBy(STRANGER)).toEqual([]);
  });

  test("another shop of the same deployment is answered about its own order only", async () => {
    if (skipUnlessHandlerReady()) return;
    await seedOrder("RR-SENT", "shipped");
    await seedShop(NEIGHBOR, NEIGHBOR_SHOP);
    const attempt = () =>
      send(
        cancelOrder,
        { phone: PHONE },
        { orderCode: "RR-SENT", origin: NEIGHBOR_SHOP }
      );

    // The first shop's order is not found: the answer to any unknown code.
    const unknown = await attempt();
    expect(unknown.status).toBe(404);
    expect(unknown.body.error?.code).toBe("NOT_FOUND");

    await seedOrder("RR-SENT", "shipped", NEIGHBOR);
    const { body, response } = await attempt();
    expect(body.error?.code).toBe("ORDER_NOT_CANCELLABLE");
    expect(response.headers.get("access-control-allow-origin")).toBe(
      NEIGHBOR_SHOP
    );
  });
});
