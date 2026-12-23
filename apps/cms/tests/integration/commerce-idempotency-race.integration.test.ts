/**
 * Two identical requests at the same moment are ONE action.
 *
 * A retry that overlaps its first attempt (a client that stopped waiting and
 * sent it again, a proxy that repeats a request, two tabs that share one cart)
 * carries the same `Idempotency-Key`. If both attempts look the key up before
 * either has stored its result, both do the work. The one that stores its result second then
 * notices that it lost, but an admin route answers from INSIDE the tenant
 * transaction, and a returned answer commits: the second expense, the second
 * receipt e-mail or the second counter sale stays.
 *
 * Every flow below is held to the same two rules, without the test knowing how
 * the flow is built:
 *
 *   1. two identical requests at once leave exactly what one request leaves,
 *      counted over EVERY tenant table (plus the stock on the shelf);
 *   2. whoever comes second is told what a later repeat is told: same status,
 *      same envelope, same record, and the same permission to read it.
 *
 * ## How the overlap is forced
 *
 * `holdKey` opens a transaction of its own that inserts the row both attempts
 * will want to insert into `awcms_idempotency_keys`, and keeps it uncommitted.
 * No attempt can finish until it lets go, so both are inside the flow together;
 * once PostgreSQL reports two waiting sessions the held row is rolled back and
 * the attempts finish in whatever order they like.
 *
 * WORLD 2 (see `harness.ts`): the real route handlers with a real login, on the
 * migrated `DATABASE_URL` database.
 */
import type { APIRoute } from "astro";
import {
  afterAll,
  beforeAll,
  beforeEach,
  describe,
  expect,
  test
} from "bun:test";

import { resetRateLimitForTests } from "../../src/lib/security/rate-limit";
import { withTenantOrThrow } from "../../src/lib/database/tenant-context";
import { saveStoreSettings } from "../../src/modules/commerce/application/store-settings-directory";
import { validateStoreSettingsInput } from "../../src/modules/commerce/domain/store-settings-validation";
import { POST as login } from "../../src/pages/api/v1/auth/login";
import { POST as policies } from "../../src/pages/api/v1/commerce/booking/cancellation-policies/index";
import { POST as deliveries } from "../../src/pages/api/v1/commerce/document-deliveries/index";
import { POST as documents } from "../../src/pages/api/v1/commerce/documents/index";
import { POST as expenseCategories } from "../../src/pages/api/v1/commerce/expense-categories/index";
import { POST as expenses } from "../../src/pages/api/v1/commerce/expenses/index";
import { POST as expensePost } from "../../src/pages/api/v1/commerce/expenses/[id]/post";
import { POST as heldSales } from "../../src/pages/api/v1/commerce/held-sales/index";
import { POST as loyaltyAdjust } from "../../src/pages/api/v1/commerce/loyalty/accounts/[customerId]/adjust";
import { POST as loyaltyRedeem } from "../../src/pages/api/v1/commerce/loyalty/accounts/[customerId]/redeem";
import { POST as payments } from "../../src/pages/api/v1/commerce/orders/[id]/payments/index";
import { POST as reversals } from "../../src/pages/api/v1/commerce/orders/[id]/payments/[paymentId]/reversals";
import { POST as returns } from "../../src/pages/api/v1/commerce/orders/[id]/returns/index";
import { POST as posOrders } from "../../src/pages/api/v1/commerce/pos/orders/index";
import { POST as quotations } from "../../src/pages/api/v1/commerce/quotations/index";
import { POST as quotationActions } from "../../src/pages/api/v1/commerce/quotations/[id]/actions/[action]";
import { POST as quotationConvert } from "../../src/pages/api/v1/commerce/quotations/[id]/convert";
import { POST as quotationVersions } from "../../src/pages/api/v1/commerce/quotations/[id]/versions";
import { POST as registerSessions } from "../../src/pages/api/v1/commerce/register-sessions/index";
import { POST as closeSession } from "../../src/pages/api/v1/commerce/register-sessions/[id]/close";
import { POST as movements } from "../../src/pages/api/v1/commerce/register-sessions/[id]/movements";
import { POST as registers } from "../../src/pages/api/v1/commerce/registers/index";
import { POST as cards } from "../../src/pages/api/v1/commerce/stored-value/accounts/index";
import { POST as cardLoad } from "../../src/pages/api/v1/commerce/stored-value/accounts/[id]/load";
import { PUT as cardProgram } from "../../src/pages/api/v1/commerce/stored-value/programs/[kind]";
import { POST as storefrontOrders } from "../../src/pages/api/v1/commerce/storefront/orders/index";
import { POST as workOrders } from "../../src/pages/api/v1/commerce/work-orders/index";
import { PATCH as workOrder } from "../../src/pages/api/v1/commerce/work-orders/[id]";
import { POST as setup } from "../../src/pages/api/v1/setup/initialize";
import { PATCH as moduleSettings } from "../../src/pages/api/v1/tenant/modules/[moduleKey]/settings";
import {
  createCookieJar,
  ensureHandlerDatabaseReady,
  getHandlerAdminSql,
  getHandlerDatabaseClient,
  integrationEnabled,
  invoke,
  resetHandlerDatabase,
  teardownHandlerDatabase
} from "./harness";

const suite = integrationEnabled ? describe : describe.skip;

const OWNER_PASSWORD = `pw-${crypto.randomUUID()}`;
const SHOP_ORIGIN = "https://shop.race.example";
const TODAY = new Date().toISOString().slice(0, 10);

// ---------------------------------------------------------------------------
// The world: one tenant with every feature the flows need, one product
// ---------------------------------------------------------------------------

type World = {
  tenantId: string;
  tenantUserId: string;
  token: string;
  productId: string;
};

let handlerReady = false;
let world: World;
let sequence = 0;
/** A number no other subject of this file has used. */
const next = () => (sequence += 1);

const FEATURES = {
  pos: true,
  inbox: true,
  campaigns: true,
  gateway: true,
  courier: true,
  register: false,
  documents: true,
  documentDelivery: true,
  expenses: true,
  loyalty: true,
  returns: true,
  storedValue: true,
  booking: true
};

async function createWorld(): Promise<World> {
  const admin = getHandlerAdminSql();
  const identifier = "owner@example.com";
  const created = await invoke<{ data: { tenantId: string } }>(setup, {
    method: "POST",
    path: "/api/v1/setup/initialize",
    headers: { "content-type": "application/json" },
    body: {
      tenantName: "Race",
      tenantCode: "race",
      officeCode: "hq",
      officeName: "HQ",
      ownerLoginIdentifier: identifier,
      ownerPassword: OWNER_PASSWORD,
      ownerDisplayName: "Owner"
    }
  });
  expect(created.status).toBe(200);
  const { tenantId } = created.body.data;

  const session = await invoke<{ data: { token: string } }>(login, {
    method: "POST",
    path: "/api/v1/auth/login",
    headers: {
      "content-type": "application/json",
      "x-awcms-tenant-id": tenantId
    },
    body: { loginIdentifier: identifier, password: OWNER_PASSWORD },
    cookies: createCookieJar()
  });
  expect(session.status).toBe(200);
  const users = (await admin`
    SELECT id FROM awcms_tenant_users WHERE tenant_id = ${tenantId}
  `) as { id: string }[];
  const tenantUserId = users[0]!.id;

  const settings = validateStoreSettingsInput({
    storeName: "Race shop",
    shipping: { selfPickup: true },
    payment: { manualQris: { active: true, mediaObjectId: null } }
  });
  if (!settings.valid) throw new Error(JSON.stringify(settings.errors));
  await withTenantOrThrow(getHandlerDatabaseClient(), tenantId, (tx) =>
    saveStoreSettings(tx, tenantId, tenantUserId, settings.value)
  );
  const host = new URL(SHOP_ORIGIN).hostname;
  await admin`
    INSERT INTO awcms_tenant_domains
      (tenant_id, hostname, normalized_hostname, status, verified_at)
    VALUES (${tenantId}, ${host}, ${host}, 'active', now())
  `;
  const products = (await admin`
    INSERT INTO awcms_commerce_products
      (tenant_id, sku, name, slug, price, stock, status)
    VALUES (${tenantId}, 'RACE-1', 'Teh Tarik', 'teh-tarik-race', '10000.00',
            1000, 'active')
    RETURNING id
  `) as { id: string }[];
  return {
    tenantId,
    tenantUserId,
    token: session.body.data.token,
    productId: products[0]!.id
  };
}

async function setFeatures(
  overrides: Partial<typeof FEATURES> = {}
): Promise<void> {
  const result = await invoke(moduleSettings, {
    method: "PATCH",
    path: "/api/v1/tenant/modules/commerce/settings",
    params: { moduleKey: "commerce" },
    headers: staffHeaders(crypto.randomUUID()),
    body: { features: { ...FEATURES, ...overrides } }
  });
  expect(result.status).toBe(200);
}

// ---------------------------------------------------------------------------
// Requests
// ---------------------------------------------------------------------------

/** What a caller can see of an answer. */
type Reply = {
  status: number;
  success: unknown;
  data: unknown;
  code: string | undefined;
  /** The origin that may read it (`null` for a staff route, which grants none). */
  readableBy: string | null;
};

type Call = {
  route: APIRoute;
  path: string;
  method?: "POST" | "PATCH" | "PUT";
  params?: Record<string, string>;
  body?: unknown;
};

function staffHeaders(key: string): Record<string, string> {
  return {
    "content-type": "application/json",
    "x-awcms-tenant-id": world.tenantId,
    authorization: `Bearer ${world.token}`,
    "idempotency-key": key
  };
}

async function request(
  call: Call,
  headers: Record<string, string>
): Promise<Reply> {
  const { status, body, response } = await invoke<{
    success?: unknown;
    data?: unknown;
    error?: { code: string };
  }>(call.route, {
    method: call.method ?? "POST",
    path: call.path,
    params: call.params ?? {},
    headers,
    body: call.body ?? {}
  });
  return {
    status,
    success: body?.success,
    data: body?.data,
    code: body?.error?.code,
    readableBy: response.headers.get("access-control-allow-origin")
  };
}

const staff =
  (call: Call) =>
  (key: string): Promise<Reply> =>
    request(call, staffHeaders(key));

/** A step that has to succeed for the test to mean anything; returns its data. */
async function step<T>(call: Call): Promise<T> {
  const reply = await staff(call)(crypto.randomUUID());
  if (reply.success !== true) {
    throw new Error(`${call.path} answered ${JSON.stringify(reply)}`);
  }
  return reply.data as T;
}

// ---------------------------------------------------------------------------
// The flows
// ---------------------------------------------------------------------------

type Send = (key: string) => Promise<Reply>;
/** `arrange` prepares a fresh subject and returns the request under test. */
type Flow = { name: string; arrange: () => Promise<Send> };

const commerce = (path: string) => `/api/v1/commerce/${path}`;
const lines = (quantity: number) => [{ productId: world.productId, quantity }];
const phone = () => `0812000${String(next()).padStart(5, "0")}`;
const customer = () => ({ name: "Pak Budi", phone: phone() });

const newRegister = () => {
  const n = next();
  return step<{ id: string }>({
    route: registers,
    path: commerce("registers"),
    body: { code: `R${n}`, name: `Register ${n}`, locationLabel: null }
  });
};

/** An open session whose drawer starts with 100,000.00. */
const openSession = async () => {
  await setFeatures({ register: true });
  const register = await newRegister();
  return step<{ id: string }>({
    route: registerSessions,
    path: commerce("register-sessions"),
    body: { registerId: register.id, openingFloat: "100000.00" }
  });
};

const expenseDraft = async (): Promise<Call> => {
  const category = await step<{ id: string }>({
    route: expenseCategories,
    path: commerce("expense-categories"),
    body: { code: `EXP${next()}`, name: "Electricity" }
  });
  return {
    route: expenses,
    path: commerce("expenses"),
    body: {
      categoryId: category.id,
      amount: "75000.00",
      tenderType: "cash",
      occurredOn: TODAY,
      description: "Electricity token"
    }
  };
};

/** Switches the program of `kind` on, without which nothing can be issued. */
const openProgram = (kind: "gift_card" | "store_credit") =>
  step({
    route: cardProgram,
    method: "PUT",
    path: commerce(`stored-value/programs/${kind}`),
    params: { kind },
    body: { enabled: true, allowRefundToAccount: true }
  });

const newGiftCard: Call = {
  route: cards,
  path: commerce("stored-value/accounts"),
  body: { kind: "gift_card", amount: "50000.00" }
};

const newCustomer = async () => {
  const rows = (await getHandlerAdminSql()`
    INSERT INTO awcms_commerce_customers (tenant_id, name, phone)
    VALUES (${world.tenantId}, 'Loyal customer', ${`+62813000${String(next()).padStart(5, "0")}`})
    RETURNING id
  `) as { id: string }[];
  return rows[0]!.id;
};

const loyaltyPoints = (customerId: string, points: number): Call => ({
  route: loyaltyAdjust,
  path: commerce(`loyalty/accounts/${customerId}/adjust`),
  params: { customerId },
  body: { points, reason: "Goodwill" }
});

const newQuotation = () =>
  step<{ id: string }>({
    route: quotations,
    path: commerce("quotations"),
    body: { customer: customer(), lines: lines(2) }
  });

const quotationAction = (id: string, action: string): Call => ({
  route: quotationActions,
  path: commerce(`quotations/${id}/actions/${action}`),
  params: { id, action }
});

/** A counter sale of 2 x 10,000.00; `paid` is what the customer hands over. */
const counterSale = (paid: string, allowDue: boolean): Call => ({
  route: posOrders,
  path: commerce("pos/orders"),
  body: {
    customer: customer(),
    lines: lines(2),
    tenders: [{ tenderType: "cash", amount: paid }],
    allowDue
  }
});

const newPayment = (orderId: string): Call => ({
  route: payments,
  path: commerce(`orders/${orderId}/payments`),
  params: { id: orderId },
  body: { tenderType: "cash", amount: "5000.00" }
});

const FLOWS: Flow[] = [
  {
    name: "an expense draft",
    arrange: async () => staff(await expenseDraft())
  },
  {
    name: "posting an expense",
    arrange: async () => {
      const { id } = await step<{ id: string }>(await expenseDraft());
      return staff({
        route: expensePost,
        path: commerce(`expenses/${id}/post`),
        params: { id }
      });
    }
  },
  {
    name: "opening a register session",
    arrange: async () => {
      await setFeatures({ register: true });
      const register = await newRegister();
      return staff({
        route: registerSessions,
        path: commerce("register-sessions"),
        body: { registerId: register.id, openingFloat: "100000.00" }
      });
    }
  },
  {
    name: "cash put into the drawer",
    arrange: async () => {
      const { id } = await openSession();
      return staff({
        route: movements,
        path: commerce(`register-sessions/${id}/movements`),
        params: { id },
        body: { movementType: "cash_in", amount: "50000.00", note: "Change" }
      });
    }
  },
  {
    name: "closing a register session",
    arrange: async () => {
      const { id } = await openSession();
      return staff({
        route: closeSession,
        path: commerce(`register-sessions/${id}/close`),
        params: { id },
        body: { counted: { cash: "100000.00" } }
      });
    }
  },
  {
    name: "a held sale",
    arrange: async () =>
      staff({
        route: heldSales,
        path: commerce("held-sales"),
        body: { label: "Table 4", lines: lines(2) }
      })
  },
  {
    name: "a quotation",
    arrange: async () =>
      staff({
        route: quotations,
        path: commerce("quotations"),
        body: { customer: customer(), lines: lines(2) }
      })
  },
  {
    name: "a revision of a quotation",
    arrange: async () => {
      const { id } = await newQuotation();
      return staff({
        route: quotationVersions,
        path: commerce(`quotations/${id}/versions`),
        params: { id },
        body: { lines: lines(4) }
      });
    }
  },
  {
    name: "sending a quotation",
    arrange: async () => {
      const { id } = await newQuotation();
      return staff(quotationAction(id, "send"));
    }
  },
  {
    name: "turning a quotation into an order",
    arrange: async () => {
      const { id } = await newQuotation();
      await step(quotationAction(id, "send"));
      await step(quotationAction(id, "accept"));
      return staff({
        route: quotationConvert,
        path: commerce(`quotations/${id}/convert`),
        params: { id }
      });
    }
  },
  {
    name: "a work order",
    arrange: async () =>
      staff({
        route: workOrders,
        path: commerce("work-orders"),
        body: { title: "Service the air conditioner" }
      })
  },
  {
    name: "a status change of a work order",
    arrange: async () => {
      const { id } = await step<{ id: string }>({
        route: workOrders,
        path: commerce("work-orders"),
        body: { title: "Service the air conditioner" }
      });
      return staff({
        route: workOrder,
        method: "PATCH",
        path: commerce(`work-orders/${id}`),
        params: { id },
        body: { status: "in_progress" }
      });
    }
  },
  {
    name: "an issued receipt",
    arrange: async () => {
      const sale = await step<{ id: string }>(counterSale("20000.00", false));
      return staff({
        route: documents,
        path: commerce("documents"),
        body: { orderId: sale.id, docType: "receipt" }
      });
    }
  },
  {
    name: "a receipt sent to the customer",
    arrange: async () => {
      const sale = await step<{ id: string }>(counterSale("20000.00", false));
      await getHandlerAdminSql()`
        UPDATE awcms_commerce_customers SET email = 'customer@example.test'
        WHERE tenant_id = ${world.tenantId} AND email IS NULL
      `;
      const receipt = await step<{ id: string }>({
        route: documents,
        path: commerce("documents"),
        body: { orderId: sale.id, docType: "receipt" }
      });
      return staff({
        route: deliveries,
        path: commerce("document-deliveries"),
        body: {
          targetType: "document",
          targetId: receipt.id,
          channel: "email"
        }
      });
    }
  },
  {
    name: "a draft cancellation policy",
    arrange: async () =>
      staff({
        route: policies,
        path: commerce("booking/cancellation-policies"),
        body: {
          windows: [
            { minHoursBeforeStart: 168, refundablePercent: "100" },
            { minHoursBeforeStart: 48, refundablePercent: "50" }
          ]
        }
      })
  },
  {
    name: "a payment recorded on an order",
    arrange: async () => {
      const sale = await step<{ id: string }>(counterSale("10000.00", true));
      return staff(newPayment(sale.id));
    }
  },
  {
    name: "a reversed payment",
    arrange: async () => {
      const sale = await step<{ id: string }>(counterSale("10000.00", true));
      const { payment } = await step<{ payment: { id: string } }>(
        newPayment(sale.id)
      );
      return staff({
        route: reversals,
        path: commerce(`orders/${sale.id}/payments/${payment.id}/reversals`),
        params: { id: sale.id, paymentId: payment.id },
        body: { amount: "5000.00", note: "Entered twice" }
      });
    }
  },
  {
    name: "a return refunded as store credit",
    arrange: async () => {
      await openProgram("store_credit");
      const sale = await step<{ id: string }>(counterSale("20000.00", false));
      const items = (await getHandlerAdminSql()`
        SELECT id FROM awcms_commerce_order_items WHERE order_id = ${sale.id}
      `) as { id: string }[];
      return staff({
        route: returns,
        path: commerce(`orders/${sale.id}/returns`),
        params: { id: sale.id },
        body: {
          // One of the two sold, so that a second return is not refused anyway.
          lines: [
            {
              orderItemId: items[0]!.id,
              quantity: 1,
              reason: "defective",
              disposition: "restock"
            }
          ],
          refund: { destination: "store_credit" }
        }
      });
    }
  },
  {
    name: "a gift card",
    arrange: async () => {
      await openProgram("gift_card");
      return staff(newGiftCard);
    }
  },
  {
    name: "value loaded on a gift card",
    arrange: async () => {
      await openProgram("gift_card");
      const {
        account: { id }
      } = await step<{ account: { id: string } }>(newGiftCard);
      return staff({
        route: cardLoad,
        path: commerce(`stored-value/accounts/${id}/load`),
        params: { id },
        body: { amount: "25000.00" }
      });
    }
  },
  {
    name: "an adjustment of loyalty points",
    arrange: async () => staff(loyaltyPoints(await newCustomer(), 25))
  },
  {
    name: "a redemption of loyalty points",
    arrange: async () => {
      const customerId = await newCustomer();
      await step(loyaltyPoints(customerId, 100));
      return staff({
        route: loyaltyRedeem,
        path: commerce(`loyalty/accounts/${customerId}/redeem`),
        params: { customerId },
        body: { points: 25 }
      });
    }
  },
  {
    name: "a counter sale",
    arrange: async () => staff(counterSale("20000.00", false))
  },
  {
    name: "a storefront checkout",
    arrange: async () => {
      const body = {
        lines: lines(1),
        shipping: { method: "self_pickup" },
        customer: { ...customer(), email: null },
        address: null,
        payment: { method: "manual_qris" }
      };
      return (key) =>
        request(
          {
            route: storefrontOrders,
            path: commerce("storefront/orders"),
            body: { ...body, idempotencyKey: key }
          },
          { "content-type": "application/json", origin: SHOP_ORIGIN }
        );
    }
  }
];

// ---------------------------------------------------------------------------
// What an action leaves behind
// ---------------------------------------------------------------------------

/** One row per REQUEST by design, so two requests rightly leave two. */
const PER_REQUEST_TABLES = ["awcms_abac_decision_logs"];

let countEveryTable: string | undefined;

/** Rows per tenant table, and the total stock. */
async function footprint(): Promise<Map<string, number>> {
  const admin = getHandlerAdminSql();
  if (!countEveryTable) {
    const tables = (await admin`
      SELECT c.relname AS name
      FROM pg_class c
      JOIN pg_namespace n ON n.oid = c.relnamespace AND n.nspname = 'public'
      JOIN pg_attribute a ON a.attrelid = c.oid AND a.attname = 'tenant_id'
      WHERE c.relkind IN ('r', 'p') AND NOT c.relispartition
        AND c.relname <> ALL (${admin.array(PER_REQUEST_TABLES, "text")}::text[])
      ORDER BY c.relname
    `) as { name: string }[];
    expect(tables.length).toBeGreaterThan(100);
    countEveryTable = tables
      .map(
        ({ name }) =>
          `SELECT '${name}' AS name, count(*)::int AS n FROM ${name}`
      )
      .concat(
        "SELECT 'stock', coalesce(sum(stock), 0)::int FROM awcms_commerce_products"
      )
      .join(" UNION ALL ");
  }
  const rows = (await admin.unsafe(countEveryTable)) as {
    name: string;
    n: number;
  }[];
  return new Map(rows.map(({ name, n }) => [name, n]));
}

/** Runs `work` and returns the tables it changed, with the change. */
async function leftBy(
  work: () => Promise<void>
): Promise<Record<string, number>> {
  const before = await footprint();
  await work();
  const after = await footprint();
  return Object.fromEntries(
    [...after]
      .map(([name, n]): [string, number] => [name, n - before.get(name)!])
      .filter(([, change]) => change !== 0)
  );
}

// ---------------------------------------------------------------------------
// The forced overlap
// ---------------------------------------------------------------------------

class RollBack extends Error {}

/**
 * Occupies `key` in an open transaction of its own, with a copy of the row that
 * is stored under `like`: same scope, same actor, same request, same answer.
 */
async function holdKey(key: string, like: string) {
  const held = Promise.withResolvers<void>();
  const release = Promise.withResolvers<void>();
  const holding = getHandlerAdminSql()
    .begin(async (tx) => {
      const copied = (await tx`
        INSERT INTO awcms_idempotency_keys
          (tenant_id, request_scope, actor_key, idempotency_key, request_hash,
           response_status, response_body)
        SELECT tenant_id, request_scope, actor_key, ${key}, request_hash,
               response_status, response_body
        FROM awcms_idempotency_keys
        WHERE tenant_id = ${world.tenantId} AND idempotency_key = ${like}
        RETURNING id
      `) as unknown[];
      if (copied.length !== 1) {
        throw new Error(`${copied.length} rows are stored under one key.`);
      }
      held.resolve();
      await release.promise;
    })
    .catch((error: unknown) => {
      held.reject(error);
      if (!(error instanceof RollBack)) throw error;
    });
  await held.promise;
  return {
    commit: async () => {
      release.resolve();
      await holding;
    },
    rollBack: async () => {
      release.reject(new RollBack());
      await holding;
    }
  };
}

/** Resolves once every attempt is stuck behind a lock, or already answered. */
async function untilStuck(attempts: Promise<Reply>[]): Promise<void> {
  let answered = 0;
  for (const attempt of attempts) {
    const count = () => void (answered += 1);
    attempt.then(count, count);
  }
  const deadline = Date.now() + 10_000;
  for (;;) {
    const rows = (await getHandlerAdminSql()`
      SELECT count(*)::int AS waiting FROM pg_stat_activity
      WHERE datname = current_database() AND backend_type = 'client backend'
        AND wait_event_type = 'Lock'
    `) as { waiting: number }[];
    const { waiting } = rows[0]!;
    if (waiting + answered >= attempts.length) return;
    if (Date.now() > deadline) {
      throw new Error(
        `Only ${waiting} attempt(s) waiting, ${answered} answered.`
      );
    }
    await Bun.sleep(10);
  }
}

/**
 * Sends `requests` under one key while that key is held, so that they overlap,
 * and returns their answers. The held row is rolled back, or committed to play
 * a writer that got in first.
 */
async function overlap(
  requests: Send[],
  { key, like, end }: { key: string; like: string; end: "commit" | "rollBack" }
): Promise<Reply[]> {
  const row = await holdKey(key, like);
  const attempts = requests.map((send) => send(key));
  try {
    await untilStuck(attempts);
  } finally {
    await row[end]();
  }
  return Promise.all(attempts);
}

// ---------------------------------------------------------------------------

function skipUnlessHandlerReady(): boolean {
  if (handlerReady) return false;
  console.warn(
    "[skip] handler database is not migrated - run 'bun run db:migrate' against DATABASE_URL."
  );
  return true;
}

suite("commerce: two identical requests at once are one action", () => {
  const emailEnabled = process.env.EMAIL_ENABLED;

  beforeAll(async () => {
    handlerReady = await ensureHandlerDatabaseReady();
    if (!handlerReady) return;
    process.env.EMAIL_ENABLED = "true";
    await resetHandlerDatabase();
    world = await createWorld();
  });

  afterAll(async () => {
    if (emailEnabled === undefined) delete process.env.EMAIL_ENABLED;
    else process.env.EMAIL_ENABLED = emailEnabled;
    await teardownHandlerDatabase();
  });

  beforeEach(async () => {
    if (!handlerReady) return;
    resetRateLimitForTests();
    await setFeatures();
  });

  test.each(FLOWS)("$name", async ({ arrange }) => {
    if (skipUnlessHandlerReady()) return;

    // The first run creates whatever exists once per tenant (a number
    // sequence, a loyalty program), so that the second run is a fair measure.
    const like = crypto.randomUUID();
    expect(await (await arrange())(like)).toMatchObject({ success: true });

    const alone = await arrange();
    const once = await leftBy(async () => {
      expect(await alone(crypto.randomUUID())).toMatchObject({ success: true });
    });

    const send = await arrange();
    const key = crypto.randomUUID();
    let answers: Reply[] = [];
    const twice = await leftBy(async () => {
      answers = await overlap([send, send], { key, like, end: "rollBack" });
    });
    const repeat = await send(key);

    expect(twice).toEqual(once);
    // The winner may be told "created" where a repeat is told "here it is";
    // everybody else gets the repeat's answer.
    expect(repeat.success).toBe(true);
    const others = answers.filter((answer) => !Bun.deepEquals(answer, repeat));
    expect(others.length).toBeLessThanOrEqual(1);
    for (const answer of others) {
      expect(answer).toMatchObject({
        status: 201,
        success: true,
        readableBy: repeat.readableBy
      });
    }
  });

  test("two DIFFERENT requests under one key at once: one is done, the other is a conflict", async () => {
    if (skipUnlessHandlerReady()) return;
    const hold = (quantity: number) =>
      staff({
        route: heldSales,
        path: commerce("held-sales"),
        body: { label: "Table 5", lines: lines(quantity) }
      });
    const like = crypto.randomUUID();
    expect(await hold(1)(like)).toMatchObject({ success: true });
    const once = await leftBy(async () => {
      expect(await hold(1)(crypto.randomUUID())).toMatchObject({
        success: true
      });
    });

    let answers: Reply[] = [];
    const both = await leftBy(async () => {
      answers = await overlap([hold(2), hold(3)], {
        key: crypto.randomUUID(),
        like,
        end: "rollBack"
      });
    });

    expect(both).toEqual(once);
    expect(answers.map(({ status }) => status).sort()).toEqual([201, 409]);
    expect(answers.map(({ code }) => code)).toContain("IDEMPOTENCY_CONFLICT");
  });

  // For example a process of the previous release, during a rolling update: it
  // stores its result without waiting for anybody. The unique index still names
  // one winner, and the loser may not leave its own work behind.
  test.each(["an expense draft", "a storefront checkout"])(
    "%s that loses to a writer that does not queue leaves nothing behind",
    async (name) => {
      if (skipUnlessHandlerReady()) return;
      const send = await FLOWS.find((flow) => flow.name === name)!.arrange();
      const like = crypto.randomUUID();
      expect(await send(like)).toMatchObject({ success: true });

      const key = crypto.randomUUID();
      let answers: Reply[] = [];
      const left = await leftBy(async () => {
        answers = await overlap([send], { key, like, end: "commit" });
      });

      // The row the other writer stored, and nothing else.
      expect(left).toEqual({ awcms_idempotency_keys: 1 });
      expect(answers[0]!.status).toBeLessThan(300);
      expect(await send(key)).toMatchObject({ success: true });
    }
  );

  // The payment ledger remembers the key of every counter sale for good, the
  // stored answer is purged after a while. The sale is then refused at its last
  // step, when the order is written and the stock is taken.
  test("a counter sale refused after its first write leaves nothing behind", async () => {
    if (skipUnlessHandlerReady()) return;
    const key = crypto.randomUUID();
    const sell = () => staff(counterSale("20000.00", false))(key);
    expect(await sell()).toMatchObject({ success: true });
    await getHandlerAdminSql()`
      DELETE FROM awcms_idempotency_keys
      WHERE tenant_id = ${world.tenantId} AND idempotency_key = ${key}
    `;

    let refused: Reply | undefined;
    const left = await leftBy(async () => {
      refused = await sell();
    });

    expect(refused).toMatchObject({
      status: 409,
      code: "IDEMPOTENCY_CONFLICT"
    });
    expect(left).toEqual({});
  });

  test("a storefront checkout that lost is shown the order that exists", async () => {
    if (skipUnlessHandlerReady()) return;
    const send = await FLOWS.find(
      (flow) => flow.name === "a storefront checkout"
    )!.arrange();
    const like = crypto.randomUUID();
    expect(await send(like)).toMatchObject({ success: true });

    const key = crypto.randomUUID();
    const answers = await overlap([send], { key, like, end: "commit" });

    expect(answers).toEqual([await send(key)]);
  });
});
