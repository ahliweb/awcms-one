/**
 * Money that went back at the payment provider puts a mark on the order (Issue
 * #712, ADR-0071). Real PostgreSQL through `tests/integration/harness.ts`, two
 * tenants under FORCE RLS, and the REAL Midtrans adapter: every notice here is
 * signed, parsed and verified the way the webhook route does it, and every
 * status check goes to a local stub over HTTP. Gated on `DATABASE_URL`; skips
 * cleanly without one.
 *
 * What only a database can prove:
 *
 *   - one refund is reported many times and gives one mark, whichever way and
 *     in whichever order the reports arrive;
 *   - the report moves nothing: order, payments, points, commission and domain
 *     events are the same rows before and after, and a payment that is still
 *     open here stays open;
 *   - a refund made in this system is no news;
 *   - a canceled transaction is money back only if it is the payment on record,
 *     in whichever order the two notices arrive;
 *   - a mark is closed once, by a person, with a reason, and stays on record.
 */
import { createHash } from "node:crypto";

import {
  afterAll,
  beforeAll,
  beforeEach,
  describe,
  expect,
  test
} from "bun:test";

import { resetProviderCircuitBreakersForTests } from "../../src/lib/database/circuit-breaker";
import { withTenantOrThrow } from "../../src/lib/database/tenant-context";
import { decodeKeysetCursor } from "../../src/modules/_shared/keyset-pagination";
import { fetchDashboardSummary } from "../../src/modules/commerce/application/admin-dashboard";
import {
  appendLedgerEntry,
  findOrCreateAccountLocked
} from "../../src/modules/commerce/application/loyalty-ledger";
import {
  countOrdersWithOpenMoneyBackNotices,
  listMoneyBackNoticesForOrder,
  reviewMoneyBackNotice
} from "../../src/modules/commerce/application/money-back-notices";
import {
  listOrdersForAdmin,
  ORDER_LIST_LIMIT
} from "../../src/modules/commerce/application/order-directory";
import { recordPaymentReversal } from "../../src/modules/commerce/application/payment-allocation-directory";
import {
  reconcileOneOrderPaymentSession,
  reconcilePendingSessionsForTenant
} from "../../src/modules/commerce/application/payment-reconcile";
import { applyVerifiedWebhookEvent } from "../../src/modules/commerce/application/payment-webhook-intake";
import { executeRefund } from "../../src/modules/commerce/application/refund-execution";
import { createReturn } from "../../src/modules/commerce/application/return-directory";
import { upsertStoredValueProgram } from "../../src/modules/commerce/application/stored-value-directory";
import { MONEY_BACK_DATA_LIFECYCLE } from "../../src/modules/commerce/domain/money-back-lifecycle";
import { MONEY_BACK_OPEN_LIMIT } from "../../src/modules/commerce/domain/money-back-notice";
import { parseMidtransWebhookBody } from "../../src/modules/commerce/domain/payment-webhook-request";
import type { CreateReturnInput } from "../../src/modules/commerce/domain/returns";
import { createMidtransProvider } from "../../src/modules/commerce/infrastructure/midtrans-provider";
import { runGenericPurgePass } from "../../src/modules/data-lifecycle/application/archive-purge-job";
import { updateModuleSettings } from "../../src/modules/module-management/application/module-settings";
import { FakePaymentGateway } from "../support/fake-payment-gateway";
import { LOCAL_PROVIDER_ENV } from "../support/local-provider-env";
import {
  assertRejected,
  getAdminSql,
  getRuntimeSql,
  getWorkerRoleSql,
  integrationEnabled,
  resetDatabase,
  setupIntegrationDatabase,
  teardownIntegrationDatabase
} from "./harness";

const suite = integrationEnabled ? describe : describe.skip;

const TENANT_A = "71200000-0712-4000-8000-00000000000a";
const TENANT_B = "71200000-0712-4000-8000-00000000000b";
const STAFF_A = "71200000-0712-4000-8000-0000000000a1";
const STAFF_B = "71200000-0712-4000-8000-0000000000b1";
const CUSTOMER_A = "71200000-0712-4000-8000-0000000000c1";
const CUSTOMER_B = "71200000-0712-4000-8000-0000000000c2";
const PRODUCT_A = "71200000-0712-4000-8000-0000000000d1";
const PRODUCT_B = "71200000-0712-4000-8000-0000000000d2";
const SERVER_KEY = "test-server-key";
const GROSS = "50000.00";
const NOW = new Date();
const PAID_AT = new Date(NOW.getTime() - 6 * 60 * 60_000);
const IN_AN_HOUR = new Date(NOW.getTime() + 60 * 60_000);

/** What the provider answers when somebody asks for the status of a payment. */
const statusAnswers = new Map<string, Record<string, unknown>>();
let stub: ReturnType<typeof Bun.serve>;

function adapter() {
  return createMidtransProvider({
    serverKey: SERVER_KEY,
    isProduction: false,
    statusBaseUrl: `http://127.0.0.1:${stub.port}`,
    env: LOCAL_PROVIDER_ENV
  });
}

function inTenant<T>(
  tenantId: string,
  fn: (tx: Bun.TransactionSQL) => Promise<T>
): Promise<T> {
  return withTenantOrThrow(getRuntimeSql(), tenantId, fn);
}

// ---------------------------------------------------------------------------
// Seeding
// ---------------------------------------------------------------------------

async function seedTenant(
  id: string,
  code: string,
  staffId: string,
  customerId: string,
  productId: string
): Promise<void> {
  const admin = getAdminSql();
  await admin`
    INSERT INTO awcms_tenants
      (id, tenant_code, tenant_name, legal_name, status, default_locale, default_theme)
    VALUES (${id}, ${code}, ${code + " Name"}, ${code + " Legal"}, 'active', 'en', 'light')
    ON CONFLICT (id) DO NOTHING
  `;
  const [profile] = (await admin`
    INSERT INTO awcms_profiles (tenant_id, profile_type, display_name)
    VALUES (${id}, 'person', 'Money Back Staff') RETURNING id
  `) as { id: string }[];
  const [identity] = (await admin`
    INSERT INTO awcms_identities (tenant_id, profile_id, login_identifier, password_hash)
    VALUES (${id}, ${profile!.id}, ${`mb-${code}@example.test`}, 'x') RETURNING id
  `) as { id: string }[];
  await admin`
    INSERT INTO awcms_tenant_users (id, tenant_id, identity_id)
    VALUES (${staffId}, ${id}, ${identity!.id})
  `;
  await admin`
    INSERT INTO awcms_commerce_products (id, tenant_id, sku, name, slug, price, stock)
    VALUES (${productId}, ${id}, ${"SKU-" + code}, 'Kopi Arabika', ${"kopi-" + code}, 10000.00, 100)
  `;
  await admin`
    INSERT INTO awcms_commerce_customers (id, tenant_id, name, phone)
    VALUES (${customerId}, ${id}, 'Budi', ${id === TENANT_A ? "+628120000712" : "+628120000713"})
  `;
  await inTenant(id, (tx) =>
    updateModuleSettings(
      tx,
      id,
      "commerce",
      {
        features: {
          pos: true,
          inbox: true,
          campaigns: true,
          gateway: true,
          courier: true,
          register: false,
          documents: false,
          loyalty: true,
          storedValue: true,
          returns: true
        }
      },
      staffId
    )
  );
}

type GatewayOrder = { id: string; itemId: string; ref: string };
let orderSequence = 0;

/** An order of 5 x 10,000 whose one gateway payment stands at that status here. */
async function seedOrder(
  tenantId: string,
  session: "created" | "pending" | "expired" | "failed" | "paid"
): Promise<GatewayOrder> {
  const paid = session === "paid";
  const admin = getAdminSql();
  orderSequence += 1;
  const code = `MB-${String(orderSequence).padStart(4, "0")}`;
  const ref = `${code}-1`;
  const customerId = tenantId === TENANT_A ? CUSTOMER_A : CUSTOMER_B;
  const productId = tenantId === TENANT_A ? PRODUCT_A : PRODUCT_B;
  const [order] = (await admin`
    INSERT INTO awcms_commerce_orders
      (tenant_id, order_code, customer_id, status, payment_method, payment_status,
       shipping_method, shipping_cost, subtotal, discount, voucher_discount, total, paid_at)
    VALUES (${tenantId}, ${code}, ${customerId},
      ${paid ? "paid" : "pending_payment"}, 'gateway', ${paid ? "paid" : "unpaid"},
      'self_pickup', 0.00, ${GROSS}, 0.00, 0.00, ${GROSS}, ${paid ? PAID_AT : null})
    RETURNING id
  `) as { id: string }[];
  const [item] = (await admin`
    INSERT INTO awcms_commerce_order_items
      (tenant_id, order_id, product_id, name, unit_price, quantity, line_total)
    VALUES (${tenantId}, ${order!.id}, ${productId}, 'Kopi Arabika', 10000.00, 5, ${GROSS})
    RETURNING id
  `) as { id: string }[];
  await admin`
    INSERT INTO awcms_commerce_payment_gateway_sessions
      (tenant_id, order_id, provider, provider_ref, redirect_url, status, expires_at, created_at)
    VALUES (${tenantId}, ${order!.id}, 'midtrans', ${ref}, 'https://pay.example.test/x',
      ${session}, ${paid ? PAID_AT : IN_AN_HOUR}, ${PAID_AT})
  `;
  return { id: order!.id, itemId: item!.id, ref };
}

/** A settled order with points and a commission on it. */
async function seedPaidOrder(tenantId = TENANT_A): Promise<GatewayOrder> {
  const admin = getAdminSql();
  const order = await seedOrder(tenantId, "paid");
  const { ref } = order;
  const customerId = tenantId === TENANT_A ? CUSTOMER_A : CUSTOMER_B;
  await admin`
    INSERT INTO awcms_commerce_order_events
      (tenant_id, order_id, from_status, to_status, actor, created_at)
    VALUES (${tenantId}, ${order.id}, 'pending_payment', 'paid', 'system', ${PAID_AT})
  `;
  await admin`
    INSERT INTO awcms_commerce_payment_allocations
      (tenant_id, order_id, kind, tender_type, amount, status, provider,
       provider_reference, source, source_key, actor_kind, settled_at, created_at)
    VALUES (${tenantId}, ${order.id}, 'payment', 'gateway', ${GROSS}, 'succeeded',
      'midtrans', ${ref}, 'gateway_webhook', ${`gateway:midtrans:${ref}`}, 'system', now(), ${PAID_AT})
  `;
  // The payment notice this order was paid by, under the key it always had.
  await admin`
    INSERT INTO awcms_commerce_payment_events
      (tenant_id, provider, event_key, provider_ref, order_id, payload, outcome)
    VALUES (${tenantId}, 'midtrans', ${`${ref}:200`}, ${ref}, ${order.id}, '{}', 'applied')
  `;
  await inTenant(tenantId, async (tx) => {
    const account = await findOrCreateAccountLocked(tx, tenantId, customerId);
    await appendLedgerEntry(tx, tenantId, account, {
      kind: "earn",
      points: 50,
      sourceType: "order",
      sourceId: order.id,
      idempotencyKey: `earn:order:${order.id}`
    });
  });
  const [affiliate] = (await admin`
    INSERT INTO awcms_commerce_affiliates (tenant_id, customer_id, code, commission_rate)
    VALUES (${tenantId}, ${customerId}, ${`AFF${orderSequence}`}, 10.00)
    ON CONFLICT DO NOTHING RETURNING id
  `) as { id: string }[];
  if (affiliate) {
    await admin`
      INSERT INTO awcms_commerce_affiliate_commissions
        (tenant_id, affiliate_id, order_id, base_amount, rate, amount, status)
      VALUES (${tenantId}, ${affiliate.id}, ${order.id}, ${GROSS}, 10.00, 5000.00, 'approved')
    `;
  }
  return order;
}

// ---------------------------------------------------------------------------
// Drivers and observers
// ---------------------------------------------------------------------------

function refundItem(id: number, amount: string, confirmed = false) {
  return {
    refund_chargeback_id: id,
    refund_amount: amount,
    created_at: "2026-12-22 10:00:00",
    refund_key: `reference${id}`,
    ...(confirmed ? { bank_confirmed_at: "2026-12-23 02:30:20" } : {})
  };
}

/** One signed notification, through the same three steps as the webhook route. */
async function deliver(
  ref: string,
  fields: Record<string, unknown>,
  tenantId = TENANT_A
) {
  const statusCode = String(fields.status_code ?? "200");
  const body = {
    order_id: ref,
    status_code: statusCode,
    gross_amount: GROSS,
    signature_key: createHash("sha512")
      .update(`${ref}${statusCode}${GROSS}${SERVER_KEY}`)
      .digest("hex"),
    ...fields
  };
  const input = parseMidtransWebhookBody(body)!;
  const verified = await adapter().verifyWebhook(input);
  expect(verified.ok).toBe(true);
  return applyVerifiedWebhookEvent(getRuntimeSql(), tenantId, {
    provider: "midtrans",
    eventKey: verified.eventKey,
    providerRef: verified.providerRef,
    status: verified.status,
    grossAmount: input.grossAmount,
    ...(verified.moneyBack ? { moneyBack: verified.moneyBack } : {}),
    ...(verified.cancellation ? { cancellation: verified.cancellation } : {}),
    payload: body
  });
}

const FULL = { transaction_status: "refund", refund_amount: GROSS };
const CAPTURE = { transaction_status: "capture", fraud_status: "accept" };
const CANCEL = { transaction_status: "cancel", status_code: "202" };
const DENY = { transaction_status: "deny", status_code: "202" };
/** Midtrans also shows it on an open payment, so an unpaid attempt may carry it. */
const PAYMENT_CODE = "200";
const PAID = { order: "paid", session: "paid" };

/** An order that the provider's own notice about transaction `t-1` paid. */
async function seedOrderPaidByNotice(): Promise<GatewayOrder> {
  const order = await seedOrder(TENANT_A, "pending");
  await deliver(order.ref, { ...CAPTURE, transaction_id: "t-1" });
  expect(await statusOf(order.id)).toEqual(PAID);
  return order;
}

/** Runs the notices while somebody else holds the payment session, so that they overlap. */
async function deliverTogether(
  order: GatewayOrder,
  ...bodies: Record<string, unknown>[]
): Promise<void> {
  let answers: Promise<unknown> = Promise.resolve();
  await inTenant(TENANT_A, async (tx) => {
    await tx`
      SELECT 1 FROM awcms_commerce_payment_gateway_sessions
      WHERE order_id = ${order.id} FOR UPDATE
    `;
    answers = Promise.all(bodies.map((fields) => deliver(order.ref, fields)));
    for (let look = 0; ; look += 1) {
      const [row] = (await getAdminSql()`
        SELECT count(*)::int AS waiting FROM pg_stat_activity
        WHERE datname = current_database() AND backend_type = 'client backend'
          AND wait_event_type = 'Lock'
      `) as { waiting: number }[];
      if (row!.waiting >= bodies.length) return;
      if (look === 1_000) {
        throw new Error(
          `only ${row!.waiting} notice(s) waited for the session`
        );
      }
      await Bun.sleep(20);
    }
  });
  await answers;
}

function providerAnswers(
  order: GatewayOrder,
  answer: Record<string, unknown>
): void {
  statusAnswers.set(order.ref, {
    order_id: order.ref,
    status_code: "200",
    gross_amount: GROSS,
    ...answer
  });
}

/** The admin's "check status", answered by the stub provider. */
function checkStatus(order: GatewayOrder, answer: Record<string, unknown>) {
  providerAnswers(order, answer);
  return reconcileOneOrderPaymentSession(
    getRuntimeSql(),
    TENANT_A,
    order.id,
    adapter(),
    "midtrans"
  );
}

type StoredNotice = {
  kind: string;
  reported_total: string | null;
  reported_via: string;
  open: boolean;
};

async function notices(orderId: string): Promise<StoredNotice[]> {
  return (await getAdminSql()`
    SELECT kind, reported_total::text AS reported_total, reported_via,
      reviewed_at IS NULL AS open
    FROM awcms_commerce_money_back_notices
    WHERE order_id = ${orderId}
    ORDER BY reported_at, reported_total NULLS FIRST
  `) as StoredNotice[];
}

/** The payment notices on record for an order: transaction, status, and what became of the notice. */
async function paymentEvents(orderId: string): Promise<string[]> {
  const rows = (await getAdminSql()`
    SELECT concat_ws(' ', payload->>'transaction_id', payload->>'transaction_status', outcome) AS event
    FROM awcms_commerce_payment_events
    WHERE order_id = ${orderId}
    ORDER BY event
  `) as { event: string }[];
  return rows.map((row) => row.event);
}

async function statusOf(orderId: string) {
  const rows = (await getAdminSql()`
    SELECT o.status AS order, session.status AS session
    FROM awcms_commerce_orders o
    JOIN awcms_commerce_payment_gateway_sessions session ON session.order_id = o.id
    WHERE o.id = ${orderId}
  `) as { order: string; session: string }[];
  return rows[0]!;
}

/** Every row a refund could move, as one comparable text. */
async function moneyAndOrderRows(orderId: string): Promise<string> {
  const rows = (await getAdminSql()`
    SELECT jsonb_build_object(
      'order', (SELECT to_jsonb(o) FROM awcms_commerce_orders o WHERE o.id = ${orderId}),
      'events', (SELECT jsonb_agg(to_jsonb(e) ORDER BY e.id)
        FROM awcms_commerce_order_events e WHERE e.order_id = ${orderId}),
      'payments', (SELECT jsonb_agg(to_jsonb(a) ORDER BY a.entry_seq)
        FROM awcms_commerce_payment_allocations a WHERE a.order_id = ${orderId}),
      'commissions', (SELECT jsonb_agg(to_jsonb(c) ORDER BY c.id)
        FROM awcms_commerce_affiliate_commissions c WHERE c.order_id = ${orderId}),
      'points', (SELECT jsonb_agg(to_jsonb(l) ORDER BY l.id)
        FROM awcms_commerce_loyalty_ledger l),
      'refunds', (SELECT jsonb_agg(to_jsonb(r) ORDER BY r.id)
        FROM awcms_commerce_refunds r WHERE r.order_id = ${orderId}),
      'stock', (SELECT jsonb_agg(p.stock ORDER BY p.id) FROM awcms_commerce_products p),
      'domainEvents', (SELECT count(*) FROM awcms_domain_events)
    )::text AS state
  `) as { state: string }[];
  return rows[0]!.state;
}

function returnOf(
  order: GatewayOrder,
  quantity: number,
  destination: "original_tender" | "store_credit"
) {
  const input: CreateReturnInput = {
    idempotencyKey: crypto.randomUUID(),
    kind: "return",
    lines: [
      {
        orderItemId: order.itemId,
        quantity,
        reason: "defective",
        disposition: "restock",
        note: null
      }
    ],
    note: null,
    refund: {
      destination,
      shippingRefund: null,
      registerSessionId: null,
      storeCreditAccountId: null
    },
    exchangeOrderId: null
  };
  return inTenant(TENANT_A, async (tx) => {
    const outcome = await createReturn(
      tx,
      TENANT_A,
      STAFF_A,
      order.id,
      input,
      NOW
    );
    if (outcome.kind !== "created") {
      throw new Error(`expected a return, got ${JSON.stringify(outcome)}`);
    }
    return outcome.body.return;
  });
}

/** Gives 2 of the 5 items back through the provider: one leg of 20,000. */
async function refundHere(order: GatewayOrder, gateway: FakePaymentGateway) {
  const ret = await returnOf(order, 2, "original_tender");
  return executeRefund(
    getRuntimeSql(),
    TENANT_A,
    {
      returnId: ret.id,
      refundId: ret.refunds[0]!.id,
      actorTenantUserId: STAFF_A,
      registerSessionId: null
    },
    { provider: gateway }
  );
}

const PART = {
  transaction_status: "partial_refund",
  refund_amount: "20000.00",
  refunds: [refundItem(1, "20000.00")]
};

async function openNoticeId(orderId: string): Promise<string> {
  const list = await inTenant(TENANT_A, (tx) =>
    listMoneyBackNoticesForOrder(tx, TENANT_A, orderId)
  );
  return list.find((notice) => notice.reviewedAt === null)!.id;
}

function review(
  orderId: string,
  noticeId: string,
  note = "Refund recorded.",
  tenantId = TENANT_A
) {
  return inTenant(tenantId, (tx) =>
    reviewMoneyBackNotice(tx, tenantId, {
      orderId,
      noticeId,
      note,
      actorTenantUserId: tenantId === TENANT_A ? STAFF_A : STAFF_B
    })
  );
}

// ---------------------------------------------------------------------------

suite("money that went back at the provider (Issue #712)", () => {
  beforeAll(async () => {
    stub = Bun.serve({
      port: 0,
      hostname: "127.0.0.1",
      fetch(request) {
        const ref = new URL(request.url).pathname.split("/")[2]!;
        return Response.json(statusAnswers.get(ref) ?? { status_code: "404" });
      }
    });
    await setupIntegrationDatabase();
  }, 120000);

  afterAll(async () => {
    stub.stop(true);
    await teardownIntegrationDatabase();
  }, 60000);

  beforeEach(async () => {
    statusAnswers.clear();
    resetProviderCircuitBreakersForTests();
    await resetDatabase();
    await seedTenant(TENANT_A, "mb-a", STAFF_A, CUSTOMER_A, PRODUCT_A);
    await seedTenant(TENANT_B, "mb-b", STAFF_B, CUSTOMER_B, PRODUCT_B);
  }, 60000);

  describe("one refund, one mark", () => {
    test("a full refund opens one mark, however often it is reported", async () => {
      const order = await seedPaidOrder();
      const before = await moneyAndOrderRows(order.id);

      expect(await deliver(order.ref, FULL)).toEqual({
        kind: "applied",
        orderAffected: false
      });
      expect(await deliver(order.ref, FULL)).toEqual({ kind: "replay" });
      // A day later the bank confirms it, in a notice of its own.
      expect(
        (
          await deliver(order.ref, {
            ...FULL,
            refunds: [refundItem(1, GROSS, true)]
          })
        ).kind
      ).toBe("applied");
      await checkStatus(order, FULL);

      expect(await notices(order.id)).toEqual([
        {
          kind: "refund",
          reported_total: GROSS,
          reported_via: "webhook",
          open: true
        }
      ]);
      expect(await moneyAndOrderRows(order.id)).toBe(before);
    });

    test("every partial refund opens a mark with the total so far, each once", async () => {
      const order = await seedPaidOrder();
      const before = await moneyAndOrderRows(order.id);
      const first = {
        transaction_status: "partial_refund",
        refund_amount: "5000.00",
        refunds: [refundItem(1, "5000.00")]
      };
      const second = {
        transaction_status: "partial_refund",
        refund_amount: "12000.00",
        refunds: [refundItem(1, "5000.00"), refundItem(2, "7000.00")]
      };

      await deliver(order.ref, first);
      await deliver(order.ref, second);
      await deliver(order.ref, first);
      await deliver(order.ref, second);

      expect(
        (await notices(order.id)).map((notice) => notice.reported_total)
      ).toEqual(["5000.00", "12000.00"]);
      expect(await moneyAndOrderRows(order.id)).toBe(before);
    });

    test("a report that overtook a newer one adds nothing", async () => {
      const order = await seedPaidOrder();
      await deliver(order.ref, {
        transaction_status: "partial_refund",
        refund_amount: "12000.00"
      });
      await deliver(order.ref, {
        transaction_status: "partial_refund",
        refund_amount: "5000.00"
      });
      expect(await notices(order.id)).toHaveLength(1);
    });

    test("two reports at the same moment open one mark", async () => {
      const order = await seedPaidOrder();
      await Promise.all([
        deliver(order.ref, FULL),
        deliver(order.ref, { ...FULL, refunds: [refundItem(1, GROSS, true)] }),
        checkStatus(order, FULL)
      ]);
      expect(await notices(order.id)).toHaveLength(1);
    });

    test("an amount the first report left out is added to the open mark", async () => {
      const order = await seedPaidOrder();
      await deliver(order.ref, { transaction_status: "partial_refund" });
      expect((await notices(order.id))[0]).toMatchObject({
        reported_total: null,
        open: true
      });

      await checkStatus(order, {
        transaction_status: "partial_refund",
        refund_amount: "5000.00"
      });
      expect(await notices(order.id)).toEqual([
        {
          kind: "partial_refund",
          reported_total: "5000.00",
          reported_via: "webhook",
          open: true
        }
      ]);
    });

    test("a status check alone finds a refund whose notice never arrived", async () => {
      // The two ways through the check: the payment page is closed, or still open.
      for (const pageClosesAt of [PAID_AT, IN_AN_HOUR]) {
        const order = await seedPaidOrder();
        await getAdminSql()`
          UPDATE awcms_commerce_payment_gateway_sessions
          SET expires_at = ${pageClosesAt} WHERE order_id = ${order.id}
        `;
        expect(await checkStatus(order, FULL)).toEqual({
          outcome: "checked",
          status: "refunded",
          providerStatus: "refunded"
        });
        expect(await notices(order.id)).toEqual([
          {
            kind: "refund",
            reported_total: GROSS,
            reported_via: "status_check",
            open: true
          }
        ]);
      }
    });

    test("a chargeback opens a mark too, reported or asked for", async () => {
      const chargeback = { transaction_status: "chargeback" };
      const reported = await seedPaidOrder();
      const asked = await seedPaidOrder();
      const before = [
        await moneyAndOrderRows(reported.id),
        await moneyAndOrderRows(asked.id)
      ];

      expect((await deliver(reported.ref, chargeback)).kind).toBe("applied");
      expect(await checkStatus(asked, chargeback)).toEqual({
        outcome: "checked",
        status: "refunded",
        providerStatus: "refunded"
      });

      const mark = { kind: "chargeback", reported_total: GROSS, open: true };
      expect(await notices(reported.id)).toEqual([
        { ...mark, reported_via: "webhook" }
      ]);
      expect(await notices(asked.id)).toEqual([
        { ...mark, reported_via: "status_check" }
      ]);
      expect([
        await moneyAndOrderRows(reported.id),
        await moneyAndOrderRows(asked.id)
      ]).toEqual(before);
    });

    test("a notice about money back changes no payment that is not recorded here", async () => {
      for (const session of [
        "created",
        "pending",
        "expired",
        "failed"
      ] as const) {
        const order = await seedOrder(TENANT_A, session);
        await deliver(order.ref, PART);
        expect(await notices(order.id)).toHaveLength(1);
        expect(await statusOf(order.id)).toEqual({
          order: "pending_payment",
          session
        });
      }
    });

    test("the job goes on asking about a payment that only a refund notice named", async () => {
      const order = await seedOrder(TENANT_A, "pending");
      // What the signature covers says "an open payment". The rest of the body
      // is not signed, so it does not take the payment out of the job's hands.
      await deliver(order.ref, { ...PART, status_code: "201" });
      expect(await notices(order.id)).toHaveLength(1);
      expect(await statusOf(order.id)).toEqual({
        order: "pending_payment",
        session: "pending"
      });

      providerAnswers(order, { transaction_status: "settlement" });
      const run = await reconcilePendingSessionsForTenant(
        getRuntimeSql(),
        TENANT_A,
        NOW,
        adapter(),
        "midtrans"
      );
      expect(run.markedPaid).toBe(1);
      expect(await statusOf(order.id)).toEqual({
        order: "paid",
        session: "paid"
      });
    });

    test("notices fill an order with a limited number of open marks, and a status check still gets through", async () => {
      const order = await seedPaidOrder();
      for (let part = 1; part <= MONEY_BACK_OPEN_LIMIT + 2; part += 1) {
        await deliver(order.ref, {
          transaction_status: "partial_refund",
          refund_amount: `${part}00.00`
        });
      }
      expect(await notices(order.id)).toHaveLength(MONEY_BACK_OPEN_LIMIT);

      await checkStatus(order, FULL);
      const marks = await notices(order.id);
      expect(marks).toHaveLength(MONEY_BACK_OPEN_LIMIT + 1);
      expect(
        marks.filter((mark) => mark.reported_via === "status_check")
      ).toEqual([
        {
          kind: "refund",
          reported_total: GROSS,
          reported_via: "status_check",
          open: true
        }
      ]);
    });

    test("an order whose total changed after the payment is marked too", async () => {
      const changeTotal = (order: GatewayOrder) => getAdminSql()`
        UPDATE awcms_commerce_orders SET total = 60000.00 WHERE id = ${order.id}
      `;
      const asked = await seedPaidOrder();
      await changeTotal(asked);
      await checkStatus(asked, FULL);
      expect(
        (await notices(asked.id)).map((notice) => notice.reported_via)
      ).toEqual(["status_check"]);

      const order = await seedPaidOrder();
      await changeTotal(order);
      // Two at once: this path writes no session row that would line them up.
      const results = await Promise.all([
        deliver(order.ref, FULL),
        deliver(order.ref, { ...FULL, refunds: [refundItem(1, GROSS, true)] })
      ]);
      expect(results.map((result) => result.kind)).toEqual([
        "amount_mismatch",
        "amount_mismatch"
      ]);
      expect(await notices(order.id)).toHaveLength(1);
    });
  });

  describe("a payment canceled at the provider after it was recorded here", () => {
    const mark = (reportedVia: string): StoredNotice => ({
      kind: "cancellation",
      reported_total: GROSS,
      reported_via: reportedVia,
      open: true
    });

    test("opens one mark and moves nothing else", async () => {
      for (const canceled of [CANCEL, DENY]) {
        const order = await seedOrderPaidByNotice();
        const before = await moneyAndOrderRows(order.id);
        const notice = { ...canceled, transaction_id: "t-1" };

        expect(await deliver(order.ref, notice)).toEqual({
          kind: "applied",
          orderAffected: false
        });
        expect(await deliver(order.ref, notice)).toEqual({ kind: "replay" });

        expect(await notices(order.id)).toEqual([mark("webhook")]);
        expect(await statusOf(order.id)).toEqual({
          order: "paid",
          session: "refunded"
        });
        expect(await moneyAndOrderRows(order.id)).toBe(before);
      }
    });

    test("is no repeat of an attempt that was denied before the payment", async () => {
      for (const code of ["202", PAYMENT_CODE]) {
        const order = await seedOrder(TENANT_A, "pending");
        const unpaid = { ...DENY, status_code: code };
        await deliver(order.ref, { ...unpaid, transaction_id: "t-0" });
        await deliver(order.ref, { ...CAPTURE, transaction_id: "t-1" });
        expect(await statusOf(order.id)).toEqual(PAID);
        expect(await notices(order.id)).toEqual([]);

        await deliver(order.ref, { ...CANCEL, transaction_id: "t-1" });
        expect(await notices(order.id)).toEqual([mark("webhook")]);
      }
    });

    test("is not what late news about another attempt says", async () => {
      for (const canceled of [CANCEL, DENY]) {
        const order = await seedOrderPaidByNotice();
        await deliver(order.ref, { ...canceled, transaction_id: "t-0" });
        expect(await notices(order.id)).toEqual([]);
        expect(await statusOf(order.id)).toEqual(PAID);
      }
    });

    test("is assumed when the provider left out the number", async () => {
      const order = await seedOrderPaidByNotice();
      await deliver(order.ref, CANCEL);
      expect(await notices(order.id)).toEqual([mark("webhook")]);
    });

    test("is compared with the number of the payment in both forms the row may hold", async () => {
      const answer = { transaction_id: "t-1" };
      for (const stored of [answer, JSON.stringify(answer)]) {
        const order = await seedPaidOrder();
        await getAdminSql()`
          UPDATE awcms_commerce_payment_gateway_sessions
          SET raw_status = ${stored}::jsonb WHERE order_id = ${order.id}
        `;
        await deliver(order.ref, { ...DENY, transaction_id: "t-0" });
        expect(await notices(order.id)).toEqual([]);
        await deliver(order.ref, { ...CANCEL, transaction_id: "t-1" });
        expect(await notices(order.id)).toEqual([mark("webhook")]);
      }
    });

    test("ends a payment that is not recorded here as it always did, without a mark", async () => {
      const order = await seedOrder(TENANT_A, "pending");
      expect(
        await deliver(order.ref, { ...CANCEL, transaction_id: "t-1" })
      ).toEqual({ kind: "applied", orderAffected: true });
      expect(await statusOf(order.id)).toEqual({
        order: "expired",
        session: "expired"
      });
      expect(await notices(order.id)).toEqual([]);
    });

    test("is also found when its notice overtook the one of the payment", async () => {
      for (const code of ["202", PAYMENT_CODE]) {
        const order = await seedOrder(TENANT_A, "pending");
        const canceled = { ...CANCEL, status_code: code };
        await deliver(order.ref, { ...canceled, transaction_id: "t-1" });
        await deliver(order.ref, { ...CAPTURE, transaction_id: "t-1" });
        expect(await notices(order.id)).toEqual([mark("webhook")]);
        expect(await statusOf(order.id)).toEqual({
          order: "expired",
          session: "refunded"
        });
      }
    });

    test("is found in that order too when an earlier attempt was denied", async () => {
      // Every attempt that ended has the same event key as the first one.
      for (const code of ["202", PAYMENT_CODE]) {
        const order = await seedOrder(TENANT_A, "pending");
        const canceled = {
          ...CANCEL,
          status_code: code,
          transaction_id: "t-1"
        };
        await deliver(order.ref, { ...DENY, transaction_id: "t-0" });
        await deliver(order.ref, canceled);
        await deliver(order.ref, canceled);
        const events = await paymentEvents(order.id);
        await deliver(order.ref, { ...CAPTURE, transaction_id: "t-1" });

        expect(await notices(order.id)).toEqual([mark("webhook")]);
        expect(await statusOf(order.id)).toEqual({
          order: "paid",
          session: "refunded"
        });
        expect(events).toEqual(["t-0 deny applied", "t-1 cancel ignored"]);

        await deliver(order.ref, canceled);
        expect(await notices(order.id)).toHaveLength(1);
      }
    });

    test("is no repeat of two attempts that were denied before the payment", async () => {
      const order = await seedOrder(TENANT_A, "pending");
      for (const denied of ["t-0", "t-1"]) {
        await deliver(order.ref, { ...DENY, transaction_id: denied });
      }
      await deliver(order.ref, { ...CAPTURE, transaction_id: "t-2" });
      expect(await statusOf(order.id)).toEqual(PAID);
      expect(await notices(order.id)).toEqual([]);

      await deliver(order.ref, { ...CANCEL, transaction_id: "t-2" });
      expect(await notices(order.id)).toEqual([mark("webhook")]);
    });

    test("is found when both notices arrive at the same moment", async () => {
      const order = await seedOrder(TENANT_A, "pending");
      await deliverTogether(
        order,
        { ...CAPTURE, transaction_id: "t-1" },
        { ...CANCEL, transaction_id: "t-1" }
      );
      expect(await notices(order.id)).toEqual([mark("webhook")]);
    });

    test("is found by a status check alone, while the payment page is open and after it closed", async () => {
      for (const pageClosesAt of [PAID_AT, IN_AN_HOUR]) {
        const order = await seedOrderPaidByNotice();
        const before = await moneyAndOrderRows(order.id);
        await getAdminSql()`
          UPDATE awcms_commerce_payment_gateway_sessions
          SET expires_at = ${pageClosesAt} WHERE order_id = ${order.id}
        `;
        await checkStatus(order, { ...DENY, transaction_id: "t-0" });
        expect(await notices(order.id)).toEqual([]);
        expect(await statusOf(order.id)).toEqual(PAID);

        expect(
          await checkStatus(order, { ...CANCEL, transaction_id: "t-1" })
        ).toEqual({
          outcome: "checked",
          status: "refunded",
          providerStatus: "canceled"
        });
        expect(await notices(order.id)).toEqual([mark("status_check")]);
        expect(await statusOf(order.id)).toEqual({
          order: "paid",
          session: "refunded"
        });
        expect(await moneyAndOrderRows(order.id)).toBe(before);
      }
    });
  });

  describe("a refund made in this system is no news", () => {
    test("when it is booked, and while the provider still works on it", async () => {
      const booked = await seedPaidOrder();
      expect((await refundHere(booked, new FakePaymentGateway())).kind).toBe(
        "settled"
      );
      await deliver(booked.ref, PART);
      expect(await notices(booked.id)).toEqual([]);

      const waiting = await seedPaidOrder();
      expect(
        (
          await refundHere(
            waiting,
            new FakePaymentGateway().script("refund", "accepted_pending")
          )
        ).kind
      ).toBe("processing");
      await deliver(waiting.ref, PART);
      expect(await notices(waiting.id)).toEqual([]);
    });

    test("but a refund that is booked as failed here and moved at the provider is", async () => {
      const order = await seedPaidOrder();
      expect(
        (
          await refundHere(
            order,
            new FakePaymentGateway().script("refund", "lost_ack")
          )
        ).kind
      ).toBe("failed");
      await deliver(order.ref, PART);
      expect(await notices(order.id)).toHaveLength(1);
    });

    test("and so is anything beyond what this system gave back", async () => {
      const order = await seedPaidOrder();
      await refundHere(order, new FakePaymentGateway());
      await deliver(order.ref, {
        transaction_status: "partial_refund",
        refund_amount: "30000.00",
        refunds: [refundItem(1, "20000.00"), refundItem(2, "10000.00")]
      });
      expect(
        (await notices(order.id)).map((notice) => notice.reported_total)
      ).toEqual(["30000.00"]);
    });

    test("a payment reversed by hand counts as given back", async () => {
      const order = await seedPaidOrder();
      await inTenant(TENANT_A, async (tx) => {
        const [allocation] = (await tx`
          SELECT id FROM awcms_commerce_payment_allocations WHERE order_id = ${order.id}
        `) as { id: string }[];
        const outcome = await recordPaymentReversal(tx, TENANT_A, {
          orderId: order.id,
          allocationId: allocation!.id,
          amount: null,
          note: "Refunded in the provider's dashboard",
          actor: { kind: "tenant_user", tenantUserId: STAFF_A },
          sourceKey: `test:${order.ref}`
        });
        expect(outcome.kind).toBe("recorded");
      });
      await deliver(order.ref, FULL);
      expect(await notices(order.id)).toEqual([]);
    });

    test("store credit given here is not money back at the provider", async () => {
      const order = await seedPaidOrder();
      await inTenant(TENANT_A, (tx) =>
        upsertStoredValueProgram(tx, TENANT_A, STAFF_A, "store_credit", {
          enabled: true,
          expiryDays: null,
          allowRefundToAccount: true,
          maxBalance: null
        })
      );
      await returnOf(order, 2, "store_credit");
      await deliver(order.ref, PART);
      expect(await notices(order.id)).toHaveLength(1);
    });
  });

  describe("closing a mark", () => {
    test("is done once, with a reason, by a person, and moves nothing", async () => {
      const order = await seedPaidOrder();
      await deliver(order.ref, FULL);
      const before = await moneyAndOrderRows(order.id);
      const noticeId = await openNoticeId(order.id);

      expect(await review(order.id, noticeId)).toEqual({ kind: "reviewed" });
      expect(await review(order.id, noticeId, "Again.")).toEqual({
        kind: "already_reviewed"
      });

      const [notice] = await inTenant(TENANT_A, (tx) =>
        listMoneyBackNoticesForOrder(tx, TENANT_A, order.id)
      );
      expect(notice).toMatchObject({
        id: noticeId,
        kind: "refund",
        reportedTotal: GROSS,
        recordedHere: "0.00",
        reviewNote: "Refund recorded."
      });
      expect(notice!.reviewedAt).not.toBeNull();
      expect(await moneyAndOrderRows(order.id)).toBe(before);

      const audit = (await getAdminSql()`
        SELECT actor_tenant_user_id, message FROM awcms_audit_events
        WHERE tenant_id = ${TENANT_A} AND resource_id = ${order.id}
          AND message LIKE '%money back%'
        ORDER BY created_at, id
      `) as { actor_tenant_user_id: string | null; message: string }[];
      expect(audit.map((row) => row.actor_tenant_user_id)).toEqual([
        null,
        STAFF_A
      ]);
      // The reason is a person's free text: it stays on the mark.
      expect(JSON.stringify(audit)).not.toContain("Refund recorded.");
    });

    test("a repeat does not open it again, a further refund opens a new one", async () => {
      const order = await seedPaidOrder();
      await deliver(order.ref, PART);
      await review(order.id, await openNoticeId(order.id));

      await checkStatus(order, PART);
      expect((await notices(order.id)).map((notice) => notice.open)).toEqual([
        false
      ]);

      await deliver(order.ref, FULL);
      expect((await notices(order.id)).map((notice) => notice.open)).toEqual([
        false,
        true
      ]);
    });

    test("the order shows the open marks first, the newest of them on top", async () => {
      const order = await seedPaidOrder();
      await deliver(order.ref, FULL);
      await review(order.id, await openNoticeId(order.id));
      await getAdminSql()`
        INSERT INTO awcms_commerce_money_back_notices
          (tenant_id, order_id, provider, provider_ref, kind, reported_total, reported_via, reported_at)
        VALUES
          (${TENANT_A}, ${order.id}, 'midtrans', 'other-1', 'partial_refund', 5000.00, 'webhook', ${PAID_AT}),
          (${TENANT_A}, ${order.id}, 'midtrans', 'other-1', 'partial_refund', 12000.00, 'webhook', ${PAID_AT}::timestamptz + interval '1 hour')
      `;
      const shown = await inTenant(TENANT_A, (tx) =>
        listMoneyBackNoticesForOrder(tx, TENANT_A, order.id)
      );
      expect(shown.map((notice) => notice.reportedTotal)).toEqual([
        "12000.00",
        "5000.00",
        GROSS
      ]);
    });

    test("finds only a mark of that order in that shop", async () => {
      const order = await seedPaidOrder();
      const other = await seedPaidOrder();
      const foreign = await seedPaidOrder(TENANT_B);
      await deliver(order.ref, FULL);
      const noticeId = await openNoticeId(order.id);

      expect(await review(other.id, noticeId)).toEqual({ kind: "not_found" });
      expect(await review(foreign.id, noticeId, "x", TENANT_B)).toEqual({
        kind: "not_found"
      });
      expect(await review(order.id, noticeId, "x", TENANT_B)).toEqual({
        kind: "not_found"
      });
      expect((await notices(order.id))[0]!.open).toBe(true);
    });

    test("the count is of orders, not of marks, and of one shop", async () => {
      const count = (tenantId: string) =>
        inTenant(tenantId, (tx) =>
          countOrdersWithOpenMoneyBackNotices(tx, tenantId)
        );
      const first = await seedPaidOrder();
      const second = await seedPaidOrder();
      expect(await count(TENANT_A)).toBe(0);

      await deliver(first.ref, PART);
      await deliver(first.ref, FULL);
      await deliver(second.ref, FULL);
      expect(await count(TENANT_A)).toBe(2);
      expect(await count(TENANT_B)).toBe(0);

      await review(second.id, await openNoticeId(second.id));
      expect(await count(TENANT_A)).toBe(1);

      const onDashboard = (tenantId: string) =>
        inTenant(tenantId, async (tx) => {
          const { actionItems } = await fetchDashboardSummary(tx, tenantId, {
            canReadReviews: false,
            canReadInbox: false,
            canReadAffiliates: false
          });
          return actionItems;
        });
      expect(await onDashboard(TENANT_A)).toEqual([
        {
          kind: "money_back",
          count: 1,
          href: "/admin/commerce-orders?moneyBack=open"
        }
      ]);
      expect(await onDashboard(TENANT_B)).toEqual([]);

      await getAdminSql()`
        UPDATE awcms_commerce_orders SET deleted_at = now() WHERE id = ${first.id}
      `;
      expect(await count(TENANT_A)).toBe(0);
    });

    test("the list of waiting orders goes on after its first page", async () => {
      // Every second order waits, and one more of them than a page holds.
      await getAdminSql()`
        WITH added AS (
          INSERT INTO awcms_commerce_orders
            (tenant_id, order_code, customer_id, status, payment_method,
             payment_status, shipping_method, subtotal, total, created_at)
          SELECT ${TENANT_A}::uuid, 'PAGE-' || n, ${CUSTOMER_A}::uuid, 'paid', 'gateway',
            'paid', 'self_pickup', ${GROSS}::numeric, ${GROSS}::numeric,
            ${NOW}::timestamptz - n * interval '1 minute'
          FROM generate_series(1, ${2 * ORDER_LIST_LIMIT + 2}::int) n
          RETURNING id, order_code, created_at
        )
        INSERT INTO awcms_commerce_money_back_notices
          (tenant_id, order_id, provider, provider_ref, kind, reported_total, reported_via)
        SELECT ${TENANT_A}::uuid, id, 'midtrans', order_code, 'refund', ${GROSS}::numeric, 'webhook'
        FROM (SELECT *, row_number() OVER (ORDER BY created_at) AS nth FROM added) numbered
        WHERE nth % 2 = 0
      `;
      const page = (cursor: string | null) =>
        inTenant(TENANT_A, (tx) =>
          listOrdersForAdmin(
            tx,
            TENANT_A,
            cursor === null ? null : decodeKeysetCursor(cursor),
            { moneyBackOpen: true }
          )
        );
      const first = await page(null);
      const second = await page(first.nextCursor);

      expect(first.items).toHaveLength(ORDER_LIST_LIMIT);
      expect(second.items).toHaveLength(1);
      expect(second.nextCursor).toBeNull();
      const shown = [...first.items, ...second.items];
      expect(new Set(shown.map((item) => item.id)).size).toBe(shown.length);
      expect(shown.every((item) => item.openMoneyBackNotices === 1)).toBe(true);
    });
  });

  describe("what the database itself refuses", () => {
    test("a notice for another shop's payment changes nothing there", async () => {
      const order = await seedPaidOrder();
      expect(await deliver(order.ref, FULL, TENANT_B)).toEqual({
        kind: "ignored"
      });
      expect(await notices(order.id)).toEqual([]);

      await deliver(order.ref, FULL);
      expect(
        await inTenant(TENANT_B, (tx) =>
          listMoneyBackNoticesForOrder(tx, TENANT_B, order.id)
        )
      ).toEqual([]);
    });

    test("the facts of a mark never change, and a closed one is final", async () => {
      const order = await seedPaidOrder();
      await deliver(order.ref, FULL);
      const noticeId = await openNoticeId(order.id);
      const admin = getAdminSql();

      await assertRejected(
        admin`UPDATE awcms_commerce_money_back_notices SET reported_total = 1.00 WHERE id = ${noticeId}`,
        "a different amount"
      );
      await assertRejected(
        admin`UPDATE awcms_commerce_money_back_notices SET kind = 'partial_refund' WHERE id = ${noticeId}`,
        "a different kind"
      );
      await assertRejected(
        admin`UPDATE awcms_commerce_money_back_notices SET reviewed_at = now() WHERE id = ${noticeId}`,
        "a review without a person and a reason"
      );
      await assertRejected(
        admin`DELETE FROM awcms_commerce_money_back_notices WHERE id = ${noticeId}`,
        "the loss of an open mark"
      );
      await review(order.id, noticeId);
      await assertRejected(
        admin`UPDATE awcms_commerce_money_back_notices SET review_note = 'other' WHERE id = ${noticeId}`,
        "a change of a closed mark"
      );
    });

    test("the web role cannot delete a mark, and the retention role can delete only a closed one", async () => {
      const order = await seedPaidOrder();
      await deliver(order.ref, FULL);
      const noticeId = await openNoticeId(order.id);
      const remove = (sql: Bun.SQL) =>
        withTenantOrThrow(
          sql,
          TENANT_A,
          (tx) =>
            tx`DELETE FROM awcms_commerce_money_back_notices WHERE id = ${noticeId}`
        );

      await assertRejected(remove(getWorkerRoleSql()), "an open mark");
      await review(order.id, noticeId);
      await assertRejected(remove(getRuntimeSql()), "a delete by the web role");
      expect(await notices(order.id)).toHaveLength(1);

      const waiting = await seedPaidOrder();
      await deliver(waiting.ref, FULL);
      const purged = await runGenericPurgePass(
        getWorkerRoleSql(),
        MONEY_BACK_DATA_LIFECYCLE[0]!,
        TENANT_A,
        IN_AN_HOUR,
        "issue-712-test"
      );
      expect(purged.count).toBe(1);
      expect(await notices(order.id)).toEqual([]);
      expect(await notices(waiting.id)).toHaveLength(1);
    });
  });
});
