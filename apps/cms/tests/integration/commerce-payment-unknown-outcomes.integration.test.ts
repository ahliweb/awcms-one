/**
 * Unknown gateway outcomes: session creation, status polling and webhook
 * settlement under injected provider failure (issue #564, ADR-0017 D1,
 * ADR-0025, ADR-0041). Real PostgreSQL through `tests/integration/harness.ts`,
 * two tenants under FORCE RLS, a deterministic fake provider
 * (`tests/support/fake-payment-gateway.ts`) and, for the wire-level cases, the
 * REAL Midtrans adapter against a local `Bun.serve` stub. Gated on
 * `DATABASE_URL`; skips cleanly without one.
 *
 * The invariant every case ends on: ZERO double financial effects - at most
 * one live provider session per order, at most one pending/succeeded ledger
 * leg per provider reference, an order released once - and an outcome the
 * caller cannot see ends in a state somebody can reconcile, never in a silent
 * second charge.
 *
 * Failure matrix (case -> test):
 *
 *   createSession   timeout BEFORE acceptance ........ "A1"
 *                   timeout AFTER acceptance / lost ack  "A2" (+ A2b retry)
 *                   the orphan is stepped past ....... "A2c" (issue #569)
 *                   the orphan was PAID .............. "A2d" (issue #569)
 *                   429 / 5xx / malformed ............ "A3"
 *                   duplicate concurrent requests .... "A4", "A4b"
 *                   money lands while the call is in flight "A5"
 *                   real adapter: slow accept, 429, 5xx, malformed "H1".."H3"
 *   deposit/balance deposit lost ack, balance out of order "D1", "D2"
 *   webhook         late paid after expiry ........... "W1"
 *                   duplicate / reordered events ..... "W2", "W3", "W3b"
 *                   the paid session row survives it . "K2", "K3" (issue #568)
 *                   two sessions both paid ........... "W4"
 *                   amount mismatch then correct ..... "W5"
 *                   webhook racing reconcile ......... "W6"
 *   reconcile       fetchStatus failures ............. "R1"
 *                   admin 'check status' on a failing provider "R2"
 *                   the last look before expiry ...... "K1", "R3" (issue #567)
 *                   the same on the admin path ....... "R4", "R5"
 *                   a last look that was never sent .. "R6", "R7", "H4" (issue #683)
 *   tenancy / BOLA  cross-tenant webhook, reconcile, session, ledger "T1".."T3"
 */
import {
  afterAll,
  afterEach,
  beforeAll,
  beforeEach,
  describe,
  expect,
  spyOn,
  test
} from "bun:test";

import { resetProviderCircuitBreakersForTests } from "../../src/lib/database/circuit-breaker";
import { withTenantOrThrow } from "../../src/lib/database/tenant-context";
import { createProduct } from "../../src/modules/commerce/application/product-directory";
import { createOrderFromCart } from "../../src/modules/commerce/application/order-directory";
import {
  createGatewaySession,
  type CreateGatewaySessionAuth,
  type CreateGatewaySessionOutcome
} from "../../src/modules/commerce/application/payment-gateway-directory";
import { applyVerifiedWebhookEvent } from "../../src/modules/commerce/application/payment-webhook-intake";
import {
  reconcileOneOrderPaymentSession,
  reconcilePendingSessionsForTenant
} from "../../src/modules/commerce/application/payment-reconcile";
import { fetchOrderPaymentSummary } from "../../src/modules/commerce/application/payment-allocation-directory";
import { recordOwnerPayment } from "../../src/modules/commerce/application/payment-recording";
import { saveStoreSettings } from "../../src/modules/commerce/application/store-settings-directory";
import { validateStoreSettingsInput } from "../../src/modules/commerce/domain/store-settings-validation";
import { createMidtransProvider } from "../../src/modules/commerce/infrastructure/midtrans-provider";
import type { CreateOrderInput } from "../../src/modules/commerce/domain/order-request-validation";
import type { CreateProductInput } from "../../src/modules/commerce/domain/product-validation";
import { mediaLibraryPortAdapter } from "../../src/modules/media-library/application/media-library-port-adapter";
import { FakePaymentGateway } from "../support/fake-payment-gateway";
import { LOCAL_PROVIDER_ENV } from "../support/local-provider-env";
import {
  getAdminSql,
  getRuntimeSql,
  integrationEnabled,
  resetDatabase,
  setupIntegrationDatabase,
  teardownIntegrationDatabase
} from "./harness";

const suite = integrationEnabled ? describe : describe.skip;
const TENANT_A = "56400000-0564-4000-8000-00000000000a";
const TENANT_B = "56400000-0564-4000-8000-00000000000b";
const STAFF_A = "56400000-0564-4000-8000-0000000000a1";
const STAFF_B = "56400000-0564-4000-8000-0000000000b1";
const PHONE = "081311112222";
const OTHER_PHONE = "081399998888";
const AUTH: CreateGatewaySessionAuth = { kind: "phone", phone: PHONE };
const NOW = new Date();
/** Far enough ahead that every fake session (60 minutes) is past `expires_at`. */
const LATER = new Date(NOW.getTime() + 3 * 60 * 60_000);
const PROVIDER_KEY = "midtrans" as const;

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
  staffId: string
): Promise<void> {
  const admin = getAdminSql();
  await admin`
    INSERT INTO awcms_tenants
      (id, tenant_code, tenant_name, legal_name, status, default_locale, default_theme)
    VALUES (${id}, ${code}, ${code + " Name"}, ${code + " Legal"}, 'active', 'en', 'light')
    ON CONFLICT (id) DO NOTHING
  `;
  const profile = (await admin`
    INSERT INTO awcms_profiles (tenant_id, profile_type, display_name)
    VALUES (${id}, 'person', 'Unknown Outcome Staff')
    RETURNING id
  `) as { id: string }[];
  const identity = (await admin`
    INSERT INTO awcms_identities (tenant_id, profile_id, login_identifier, password_hash)
    VALUES (${id}, ${profile[0]!.id}, ${`uo-${code}@example.test`}, 'x')
    RETURNING id
  `) as { id: string }[];
  await admin`
    INSERT INTO awcms_tenant_users (id, tenant_id, identity_id)
    VALUES (${staffId}, ${id}, ${identity[0]!.id})
    ON CONFLICT (id) DO NOTHING
  `;
  const validated = validateStoreSettingsInput({
    storeName: `Toko ${code}`,
    shipping: { selfPickup: true },
    payment: {
      manualQris: { active: true, mediaObjectId: null },
      gateway: { enabled: true },
      downPayment: { active: true, percent: 30 }
    }
  });
  if (!validated.valid) throw new Error(JSON.stringify(validated.errors));
  await inTenant(id, (tx) =>
    saveStoreSettings(tx, id, staffId, validated.value)
  );
}

const BASE_PRODUCT: CreateProductInput = {
  categoryId: null,
  type: "physical",
  sku: "SKU-UO",
  name: "Mie Gacoan",
  slug: "mie-gacoan-uo",
  description: null,
  digitalNote: null,
  price: "10000.00",
  discountPercent: 0,
  stock: 50,
  label: null,
  labelColor: null,
  priceLevel2: null,
  priceLevel3: null,
  priceLevel4: null,
  costPrice: null,
  minPurchase: 1,
  weightGrams: 350,
  manualRating: null,
  manualSoldCount: 0,
  withInsurance: false,
  insuranceRequired: false,
  insuranceFee: null,
  promoBannerShow: false,
  promoBannerTitle: null,
  promoBannerSubtitle: null,
  promoBannerBadge: null,
  promoBannerIcon: null,
  promoBannerColor: null,
  sizeChartType: "none",
  sizeChartMediaId: null,
  sizeChartDetails: null,
  serviceForm: null,
  subscriptionPeriod: null,
  downloadLink: null,
  allowDp: true,
  allowFreeShipping: true,
  variantAttributes: null,
  isFeatured: false,
  isRecommended: false
};

const productIds = new Map<string, string>();

async function seedProduct(tenantId: string, staffId: string): Promise<void> {
  const product = await inTenant(tenantId, (tx) =>
    createProduct(tx, tenantId, staffId, BASE_PRODUCT)
  );
  await inTenant(
    tenantId,
    (tx) =>
      tx`UPDATE awcms_commerce_products SET status = 'active' WHERE id = ${product.id}`
  );
  productIds.set(tenantId, product.id);
}

async function placeOrder(
  tenantId: string,
  method: "dp" | "gateway",
  phone = "0813-1111-2222"
): Promise<{ orderCode: string; orderId: string }> {
  const input: CreateOrderInput = {
    idempotencyKey: crypto.randomUUID(),
    customer: { name: "Budi", phone, email: null },
    address: null,
    lines: [
      {
        productId: productIds.get(tenantId)!,
        variantId: null,
        quantity: 1,
        serviceFormValues: null
      }
    ],
    shipping: { method: "self_pickup" },
    payment: { method },
    voucherCode: null,
    insurance: false,
    notes: null,
    affiliateCode: null
  };
  const result = await inTenant(tenantId, (tx) =>
    createOrderFromCart(tx, tenantId, mediaLibraryPortAdapter, input, NOW)
  );
  if (result.kind !== "created") {
    throw new Error(`expected order creation, got ${JSON.stringify(result)}`);
  }
  const rows = (await inTenant(
    tenantId,
    (tx) =>
      tx`SELECT id FROM awcms_commerce_orders WHERE order_code = ${result.order.orderCode}`
  )) as { id: string }[];
  return { orderCode: result.order.orderCode, orderId: rows[0]!.id };
}

// ---------------------------------------------------------------------------
// Drivers and observers
// ---------------------------------------------------------------------------

function create(
  orderCode: string,
  provider: FakePaymentGateway | ReturnType<typeof createMidtransProvider>,
  purpose: "full" | "deposit" | "balance" = "full",
  tenantId = TENANT_A,
  auth: CreateGatewaySessionAuth = AUTH
): Promise<CreateGatewaySessionOutcome> {
  return createGatewaySession(
    getRuntimeSql(),
    tenantId,
    orderCode,
    auth,
    provider,
    PROVIDER_KEY,
    purpose
  );
}

async function createdSession(
  orderCode: string,
  provider: FakePaymentGateway,
  purpose: "full" | "deposit" | "balance" = "full"
) {
  const outcome = await create(orderCode, provider, purpose);
  if (outcome.kind !== "created") {
    throw new Error(`expected created, got ${JSON.stringify(outcome)}`);
  }
  return outcome.session;
}

function webhook(
  providerRef: string,
  status: "paid" | "pending" | "expired" | "failed",
  options: { grossAmount?: string; eventKey?: string; tenantId?: string } = {}
) {
  return applyVerifiedWebhookEvent(
    getRuntimeSql(),
    options.tenantId ?? TENANT_A,
    {
      provider: PROVIDER_KEY,
      eventKey: options.eventKey ?? `${providerRef}:${status}`,
      providerRef,
      status,
      grossAmount: options.grossAmount,
      payload: { fixture: status, gross_amount: options.grossAmount }
    }
  );
}

/** Age every session of the tenant past the reconcile age threshold. */
async function ageSessions(tenantId: string): Promise<void> {
  await inTenant(
    tenantId,
    (tx) =>
      tx`UPDATE awcms_commerce_payment_gateway_sessions
         SET created_at = created_at - interval '5 minutes'`
  );
}

function reconcile(
  gateway: FakePaymentGateway,
  now = new Date(NOW.getTime() + 5 * 60_000),
  tenantId = TENANT_A
) {
  return reconcilePendingSessionsForTenant(
    getRuntimeSql(),
    tenantId,
    now,
    gateway,
    PROVIDER_KEY,
    "uo-correlation"
  );
}

/** The admin's "check status" on one order. */
function checkStatus(
  orderId: string,
  gateway: FakePaymentGateway,
  tenantId = TENANT_A
) {
  return reconcileOneOrderPaymentSession(
    getRuntimeSql(),
    tenantId,
    orderId,
    gateway,
    PROVIDER_KEY
  );
}

/** The time of the payment page is over. */
async function endSessionTime(sessionId: string): Promise<void> {
  await inTenant(
    TENANT_A,
    (tx) =>
      tx`UPDATE awcms_commerce_payment_gateway_sessions
         SET expires_at = now() - interval '1 minute' WHERE id = ${sessionId}`
  );
}

async function legs(orderId: string, tenantId = TENANT_A) {
  return (await inTenant(
    tenantId,
    (tx) => tx`
      SELECT kind, tender_type, amount::text AS amount, status, source, source_key, provider_reference
      FROM awcms_commerce_payment_allocations
      WHERE order_id = ${orderId}
      ORDER BY entry_seq
    `
  )) as {
    kind: string;
    tender_type: string;
    amount: string;
    status: string;
    source: string;
    source_key: string;
    provider_reference: string | null;
  }[];
}

async function sessionsOf(orderId: string, tenantId = TENANT_A) {
  return (await inTenant(
    tenantId,
    (tx) => tx`
      SELECT provider_ref, status, purpose, expected_amount::text AS expected_amount
      FROM awcms_commerce_payment_gateway_sessions
      WHERE order_id = ${orderId}
      ORDER BY created_at, provider_ref
    `
  )) as {
    provider_ref: string;
    status: string;
    purpose: string;
    expected_amount: string | null;
  }[];
}

async function orderRow(orderId: string, tenantId = TENANT_A) {
  const rows = (await inTenant(
    tenantId,
    (tx) =>
      tx`SELECT status, payment_status FROM awcms_commerce_orders WHERE id = ${orderId}`
  )) as { status: string; payment_status: string }[];
  return rows[0]!;
}

async function transitionsTo(orderId: string, toStatus: string) {
  const rows = (await inTenant(
    TENANT_A,
    (tx) =>
      tx`SELECT count(*)::int AS n FROM awcms_commerce_order_events
         WHERE order_id = ${orderId} AND to_status = ${toStatus}`
  )) as { n: number }[];
  return rows[0]!.n;
}

async function summary(orderId: string) {
  const result = await inTenant(TENANT_A, (tx) =>
    fetchOrderPaymentSummary(tx, TENANT_A, orderId)
  );
  return result!.settlement;
}

function succeededCredits(
  ledger: Awaited<ReturnType<typeof legs>>
): typeof ledger {
  return ledger.filter((l) => l.kind === "payment" && l.status === "succeeded");
}

async function payCash(orderId: string, amount: string) {
  return inTenant(TENANT_A, (tx) =>
    recordOwnerPayment(tx, TENANT_A, STAFF_A, orderId, {
      idempotencyKey: crypto.randomUUID(),
      tenderType: "cash",
      amount,
      reference: null,
      note: null
    })
  );
}

// ---------------------------------------------------------------------------

/** `gateway` is only an offered payment method while a provider is configured; the tests pass their own provider objects, this just opens the method. */
const savedEnv = {
  gateway: process.env.COMMERCE_PAYMENT_GATEWAY,
  url: process.env.COMMERCE_STOREFRONT_PUBLIC_URL
};
function configureGatewayEnv(): void {
  process.env.COMMERCE_PAYMENT_GATEWAY = "log";
  process.env.COMMERCE_STOREFRONT_PUBLIC_URL = "https://toko.example.com";
}
function restoreGatewayEnv(): void {
  for (const [key, value] of [
    ["COMMERCE_PAYMENT_GATEWAY", savedEnv.gateway],
    ["COMMERCE_STOREFRONT_PUBLIC_URL", savedEnv.url]
  ] as const) {
    if (value === undefined) delete process.env[key];
    else process.env[key] = value;
  }
}

suite("commerce payment unknown outcomes (Issue #564)", () => {
  beforeAll(async () => {
    configureGatewayEnv();
    await setupIntegrationDatabase();
  }, 120000);

  afterAll(async () => {
    await teardownIntegrationDatabase();
    restoreGatewayEnv();
  }, 60000);

  beforeEach(async () => {
    resetProviderCircuitBreakersForTests();
    await resetDatabase();
    await seedTenant(TENANT_A, "uo-a", STAFF_A);
    await seedTenant(TENANT_B, "uo-b", STAFF_B);
    await seedProduct(TENANT_A, STAFF_A);
    await seedProduct(TENANT_B, STAFF_B);
  }, 60000);

  // =========================================================================
  describe("createSession under failure", () => {
    test("A1 a timeout BEFORE the provider accepted leaves no trace, and the retry creates exactly one session", async () => {
      const gateway = new FakePaymentGateway().script(
        "createSession",
        "timeout_before"
      );
      const { orderCode, orderId } = await placeOrder(TENANT_A, "gateway");

      expect((await create(orderCode, gateway)).kind).toBe(
        "gateway_unavailable"
      );
      expect(gateway.sessions.size).toBe(0);
      expect(await sessionsOf(orderId)).toEqual([]);
      expect(await legs(orderId)).toEqual([]);

      const retry = await create(orderCode, gateway);
      expect(retry.kind).toBe("created");
      expect(gateway.sessions.size).toBe(1);
      expect(await sessionsOf(orderId)).toHaveLength(1);
      expect(await legs(orderId)).toHaveLength(1);
      expect((await legs(orderId))[0]).toMatchObject({
        status: "pending",
        amount: "10000.00"
      });
    });

    test("A2 a lost acknowledgement AFTER the provider created the session: nothing persisted, no second provider session, no ledger leg", async () => {
      const gateway = new FakePaymentGateway().script(
        "createSession",
        "lost_ack"
      );
      const { orderCode, orderId } = await placeOrder(TENANT_A, "gateway");

      expect((await create(orderCode, gateway)).kind).toBe(
        "gateway_unavailable"
      );
      // The unknown outcome: the provider holds a session this deployment
      // never learned of. Nothing was credited and nothing was stored.
      expect([...gateway.sessions.keys()]).toEqual([`${orderCode}-1`]);
      expect(await sessionsOf(orderId)).toEqual([]);
      expect(await legs(orderId)).toEqual([]);
      expect((await orderRow(orderId)).status).toBe("pending_payment");

      // Issue #569: the retry now WORKS against a provider that rejects a
      // repeated order_id (Midtrans Snap). It asks the provider which
      // references it is holding, finds `${orderCode}-1` pending, and asks for
      // the next attempt instead of being refused for ever. A2c states that
      // liveness property on its own; what matters here is that the attempt
      // ADVANCED, which it could not do while it was derived from stored rows.
      expect((await create(orderCode, gateway)).kind).toBe("created");
      expect(gateway.calls.createSession.map((c) => c.attempt)).toEqual([1, 2]);
      expect(await sessionsOf(orderId)).toHaveLength(1);
      expect((await sessionsOf(orderId))[0]!.provider_ref).toBe(
        `${orderCode}-2`
      );
      // The orphan is left alone at the provider: never stored, never credited.
      // Nobody can reach it either - its redirect URL was in the response that
      // was lost - and it will lapse at the provider on its own expiry.
      expect([...gateway.sessions.keys()].sort()).toEqual([
        `${orderCode}-1`,
        `${orderCode}-2`
      ]);
      expect(succeededCredits(await legs(orderId))).toHaveLength(0);
    });

    test("A2b the same retry against a provider that is idempotent on order_id converges on one session and one pending leg", async () => {
      const gateway = new FakePaymentGateway().script(
        "createSession",
        "lost_ack"
      );
      gateway.duplicateOrderId = "reuse";
      const { orderCode, orderId } = await placeOrder(TENANT_A, "gateway");

      expect((await create(orderCode, gateway)).kind).toBe(
        "gateway_unavailable"
      );
      const retry = await create(orderCode, gateway);
      expect(retry.kind).toBe("created");
      // Issue #569: the retry no longer DEPENDS on the provider being
      // idempotent on order_id. It steps past the orphan either way, so this
      // provider behaves exactly like the one that rejects a repeat (A2), and
      // the orphan stays at the provider rather than being reused.
      expect(gateway.sessions.size).toBe(2);
      expect(await sessionsOf(orderId)).toHaveLength(1);
      expect(await legs(orderId)).toHaveLength(1);
      // And a third call reuses the stored session without touching the provider.
      const calls = gateway.calls.createSession.length;
      expect((await create(orderCode, gateway)).kind).toBe("reused");
      expect(gateway.calls.createSession).toHaveLength(calls);
    });

    test("A2c LIVENESS: after a lost acknowledgement against a provider that rejects a repeated order_id, the order still obtains a working session (Issue #569)", async () => {
      // The defect this replaces: `countPriorAttempts` derives the attempt from
      // STORED session rows, and a lost acknowledgement stores none, so the
      // attempt stayed at 1 while the provider kept `${orderCode}-1`. Midtrans
      // Snap refuses a repeated order_id, so EVERY retry was refused and the
      // order could never be paid by gateway again - permanently, not until
      // some timeout.
      const gateway = new FakePaymentGateway().script(
        "createSession",
        "lost_ack"
      );
      expect(gateway.duplicateOrderId).toBe("reject"); // the Midtrans behaviour
      const { orderCode, orderId } = await placeOrder(TENANT_A, "gateway");

      expect((await create(orderCode, gateway)).kind).toBe(
        "gateway_unavailable"
      );
      expect(await sessionsOf(orderId)).toEqual([]);

      // The shopper tries again, and gets a usable payment page.
      const retry = await create(orderCode, gateway);
      expect(retry.kind).toBe("created");
      if (retry.kind !== "created") throw new Error("unreachable");
      expect(retry.session.redirectUrl).toContain(`${orderCode}-2`);

      // Exactly one live session and one pending leg: stepping past the orphan
      // did not duplicate the order's own state.
      const live = (await sessionsOf(orderId)).filter((s) =>
        ["created", "pending"].includes(s.status)
      );
      expect(live).toHaveLength(1);
      expect(await legs(orderId)).toHaveLength(1);
      expect(succeededCredits(await legs(orderId))).toHaveLength(0);
      expect((await orderRow(orderId)).status).toBe("pending_payment");

      // And the probe is what made it possible: the provider was asked about
      // the reference it was holding before a new one was requested.
      expect(gateway.calls.fetchStatus).toContain(`${orderCode}-1`);
    });

    test("A2d a lost acknowledgement whose orphan the provider reports PAID refuses a second payment page, and says so (Issue #569)", async () => {
      const gateway = new FakePaymentGateway().script(
        "createSession",
        "lost_ack"
      );
      const { orderCode, orderId } = await placeOrder(TENANT_A, "gateway");
      expect((await create(orderCode, gateway)).kind).toBe(
        "gateway_unavailable"
      );
      // The shopper had in fact paid the page the provider minted before the
      // acknowledgement was lost.
      gateway.setProviderStatus(`${orderCode}-1`, "paid", "10000.00");

      const second = await create(orderCode, gateway);
      expect(second).toEqual({
        kind: "payment_awaiting_reconciliation",
        providerRef: `${orderCode}-1`,
        providerStatus: "paid"
      });
      // No second payment page, and NO money claimed: nothing here can credit a
      // reference with no session row, so the outcome reports and audits it
      // instead of pretending the ledger knows.
      expect(await sessionsOf(orderId)).toEqual([]);
      expect(await legs(orderId)).toEqual([]);
      expect((await orderRow(orderId)).status).toBe("pending_payment");
      expect(gateway.sessions.size).toBe(1);

      const audited = (await inTenant(
        TENANT_A,
        (tx) =>
          tx`SELECT count(*)::int AS n FROM awcms_audit_events
             WHERE tenant_id = ${TENANT_A} AND resource_id = ${orderId}
               AND message LIKE '%awaits manual settlement%'`
      )) as { n: number }[];
      expect(audited[0]!.n).toBe(1);
    });

    for (const fault of ["http429", "http500", "malformed"] as const) {
      test(`A3 ${fault}: gateway_unavailable, nothing persisted; a malformed answer after acceptance still leaves no leg; the retry works`, async () => {
        const gateway = new FakePaymentGateway().script("createSession", fault);
        gateway.duplicateOrderId = "reuse";
        const { orderCode, orderId } = await placeOrder(TENANT_A, "gateway");

        expect((await create(orderCode, gateway)).kind).toBe(
          "gateway_unavailable"
        );
        expect(await sessionsOf(orderId)).toEqual([]);
        expect(await legs(orderId)).toEqual([]);

        expect((await create(orderCode, gateway)).kind).toBe("created");
        expect(await sessionsOf(orderId)).toHaveLength(1);
        expect(succeededCredits(await legs(orderId))).toHaveLength(0);
        expect(await legs(orderId)).toHaveLength(1);
      });
    }

    test("A4 duplicate concurrent requests (both pass validation, both call the provider): one live session, one pending leg", async () => {
      for (const duplicateOrderId of ["reuse", "reject"] as const) {
        await resetDatabase();
        await seedTenant(TENANT_A, "uo-a", STAFF_A);
        await seedProduct(TENANT_A, STAFF_A);
        const gateway = new FakePaymentGateway();
        gateway.duplicateOrderId = duplicateOrderId;
        let entered = 0;
        gateway.onCreateSession = async () => {
          entered += 1;
          // Hold both calls inside the provider until both have been validated.
          while (entered < 2) await new Promise((r) => setTimeout(r, 5));
        };
        const { orderCode, orderId } = await placeOrder(TENANT_A, "gateway");

        const outcomes = await Promise.all([
          create(orderCode, gateway),
          create(orderCode, gateway)
        ]);
        expect(gateway.calls.createSession).toHaveLength(2);
        // Whatever each caller was told, the ledger and the session table say one.
        expect(outcomes.map((o) => o.kind)).toContain("created");
        const live = (await sessionsOf(orderId)).filter((s) =>
          ["created", "pending"].includes(s.status)
        );
        expect(live).toHaveLength(1);
        expect(await legs(orderId)).toHaveLength(1);
        expect(succeededCredits(await legs(orderId))).toHaveLength(0);
        // Both fake sessions had the same provider order_id (the attempt did not advance).
        expect(gateway.sessions.size).toBe(1);
      }
    });

    test("A4b the same race against a provider that mints a fresh reference per call (no unique-key collision to save us): the order-level guard keeps one live session and one pending leg", async () => {
      const gateway = new FakePaymentGateway();
      gateway.distinctRefPerCall = true;
      let entered = 0;
      gateway.onCreateSession = async () => {
        entered += 1;
        while (entered < 2) await new Promise((r) => setTimeout(r, 5));
      };
      const { orderCode, orderId } = await placeOrder(TENANT_A, "gateway");

      const outcomes = await Promise.all([
        create(orderCode, gateway),
        create(orderCode, gateway)
      ]);
      expect(gateway.calls.createSession).toHaveLength(2);
      expect(outcomes.map((o) => o.kind).sort()).toEqual(["created", "reused"]);
      // The loser's provider session is orphaned (never used, never credited).
      expect(gateway.sessions.size).toBe(2);
      expect(await sessionsOf(orderId)).toHaveLength(1);
      expect(await legs(orderId)).toHaveLength(1);
      expect(succeededCredits(await legs(orderId))).toHaveLength(0);
    });

    test("A5 money that lands while the provider call is in flight: nothing is inserted, the ledger holds only the cash", async () => {
      const gateway = new FakePaymentGateway();
      const { orderCode, orderId } = await placeOrder(TENANT_A, "gateway");
      gateway.onCreateSession = async () => {
        const paid = await payCash(orderId, "2000.00");
        expect(paid.kind).toBe("created");
      };

      const outcome = await create(orderCode, gateway);
      expect(outcome.kind).toBe("partially_settled");
      // The provider-side session is orphaned and never used.
      expect(gateway.sessions.size).toBe(1);
      expect(await sessionsOf(orderId)).toEqual([]);
      const ledger = await legs(orderId);
      expect(ledger).toHaveLength(1);
      expect(ledger[0]).toMatchObject({
        tender_type: "cash",
        amount: "2000.00"
      });
      // And a fresh request is refused before the provider is called at all.
      const calls = gateway.calls.createSession.length;
      expect((await create(orderCode, gateway)).kind).toBe("partially_settled");
      expect(gateway.calls.createSession).toHaveLength(calls);
    });
  });

  // =========================================================================
  describe("deposit and balance sessions under failure", () => {
    test("D1 a deposit session with a lost acknowledgement credits nothing; the deposit then settles once at the server's amount", async () => {
      const gateway = new FakePaymentGateway().script(
        "createSession",
        "lost_ack"
      );
      gateway.duplicateOrderId = "reuse";
      const { orderCode, orderId } = await placeOrder(TENANT_A, "dp");

      expect((await create(orderCode, gateway, "deposit")).kind).toBe(
        "gateway_unavailable"
      );
      expect(await legs(orderId)).toEqual([]);
      const session = await createdSession(orderCode, gateway, "deposit");
      expect(session.expectedAmount).toBe("3000.00");
      // Issue #569: as in A2b, the retry steps past the orphaned
      // `${orderCode}-1` instead of being handed it back by a provider that is
      // idempotent on order_id, so the provider now holds two sessions: the
      // unreachable orphan and the stored one. Only the stored one is credited.
      expect(gateway.sessions.size).toBe(2);
      expect(session.providerRef).toBe(`${orderCode}-2`);

      expect(
        (await webhook(session.providerRef, "paid", { grossAmount: "3000.00" }))
          .kind
      ).toBe("applied");
      expect(succeededCredits(await legs(orderId))).toHaveLength(1);
      const settled = await summary(orderId);
      expect(settled.settled).toBe("3000.00");
      expect(settled.outstanding).toBe("7000.00");
      // The deposit is the release threshold (ADR-0041): the order is released once.
      expect((await orderRow(orderId)).status).toBe("paid");
      expect(await transitionsTo(orderId, "paid")).toBe(1);
    });

    test("D2 a balance session cannot start before the deposit is in, and the provider is never called for it; the order is released exactly once at full settlement", async () => {
      const gateway = new FakePaymentGateway();
      const { orderCode, orderId } = await placeOrder(TENANT_A, "dp");

      const early = await create(orderCode, gateway, "balance");
      expect(early.kind).toBe("purpose_not_allowed");
      expect(gateway.calls.createSession).toHaveLength(0);

      const deposit = await createdSession(orderCode, gateway, "deposit");
      await webhook(deposit.providerRef, "paid", { grossAmount: "3000.00" });
      // A second deposit is refused (one deposit per order).
      expect((await create(orderCode, gateway, "deposit")).kind).toBe(
        "purpose_not_allowed"
      );

      const balance = await createdSession(orderCode, gateway, "balance");
      expect(balance.expectedAmount).toBe("7000.00");
      // A paid event for the balance replayed under three different event keys.
      await webhook(balance.providerRef, "paid", { grossAmount: "7000.00" });
      await webhook(balance.providerRef, "paid", {
        grossAmount: "7000.00",
        eventKey: `${balance.providerRef}:paid:again`
      });
      await webhook(balance.providerRef, "paid", {
        grossAmount: "7000.00",
        eventKey: `${balance.providerRef}:paid:third`
      });

      const credits = succeededCredits(await legs(orderId));
      expect(credits.map((c) => c.amount).sort()).toEqual([
        "3000.00",
        "7000.00"
      ]);
      expect((await orderRow(orderId)).status).toBe("paid");
      expect(await transitionsTo(orderId, "paid")).toBe(1);
    });
  });

  // =========================================================================
  describe("webhook settlement under duplication, reordering and lateness", () => {
    test("W1 a paid webhook AFTER the session and order expired: the money is recorded once as a late leg, the order is left expired, replays add nothing", async () => {
      const gateway = new FakePaymentGateway();
      const { orderCode, orderId } = await placeOrder(TENANT_A, "gateway");
      const session = await createdSession(orderCode, gateway);

      // The reconcile tick past expires_at expires the session and the order
      // without asking the provider (see K1).
      await ageSessions(TENANT_A);
      const tick = await reconcile(gateway, LATER);
      expect(tick.expiredSessions).toBe(1);
      expect(tick.expiredOrders).toBeGreaterThanOrEqual(1);
      expect((await orderRow(orderId)).status).toBe("expired");
      expect((await legs(orderId)).map((l) => l.status)).toEqual(["failed"]);

      const late = await webhook(session.providerRef, "paid", {
        grossAmount: "10000.00"
      });
      expect(late.kind).toBe("applied");
      const afterLate = await legs(orderId);
      expect(afterLate.map((l) => l.status).sort()).toEqual([
        "failed",
        "succeeded"
      ]);
      expect(succeededCredits(afterLate)).toHaveLength(1);
      expect(succeededCredits(afterLate)[0]!.source_key).toBe(
        `gateway:${PROVIDER_KEY}:${session.providerRef}:late`
      );
      // The order does not come back to life; the received money is on the
      // ledger for an operator (overpaid against an order that is not payable).
      expect((await orderRow(orderId)).status).toBe("expired");
      expect((await summary(orderId)).settled).toBe("10000.00");
      expect(await transitionsTo(orderId, "paid")).toBe(0);

      // Replay (same event key) and a re-delivery under a new key: no new leg.
      expect(
        (
          await webhook(session.providerRef, "paid", {
            grossAmount: "10000.00"
          })
        ).kind
      ).toBe("replay");
      await webhook(session.providerRef, "paid", {
        grossAmount: "10000.00",
        eventKey: `${session.providerRef}:paid:redelivered`
      });
      expect(await legs(orderId)).toHaveLength(2);
      expect(succeededCredits(await legs(orderId))).toHaveLength(1);
    });

    test("W2 duplicate and reordered events on a paid order: 'expired' and 'pending' arriving after 'paid' move no money and do not un-pay the order", async () => {
      const gateway = new FakePaymentGateway();
      const { orderCode, orderId } = await placeOrder(TENANT_A, "gateway");
      const session = await createdSession(orderCode, gateway);

      await webhook(session.providerRef, "paid", { grossAmount: "10000.00" });
      expect((await orderRow(orderId)).status).toBe("paid");

      await webhook(session.providerRef, "expired");
      await webhook(session.providerRef, "pending");
      await webhook(session.providerRef, "paid", {
        grossAmount: "10000.00",
        eventKey: `${session.providerRef}:paid:dup`
      });

      expect((await orderRow(orderId)).status).toBe("paid");
      const ledger = await legs(orderId);
      expect(succeededCredits(ledger)).toHaveLength(1);
      expect(ledger.filter((l) => l.status === "failed")).toHaveLength(0);
      expect(ledger).toHaveLength(1);
      expect(await transitionsTo(orderId, "paid")).toBe(1);
    });

    test("W3 a late 'pending' after 'paid' moves no money and does not un-pay the order", async () => {
      const gateway = new FakePaymentGateway();
      const { orderCode, orderId } = await placeOrder(TENANT_A, "gateway");
      const session = await createdSession(orderCode, gateway);
      await webhook(session.providerRef, "paid", { grossAmount: "10000.00" });
      await webhook(session.providerRef, "pending");

      expect(succeededCredits(await legs(orderId))).toHaveLength(1);
      expect(
        (await legs(orderId)).filter((l) => l.status !== "succeeded")
      ).toEqual([]);
      expect((await orderRow(orderId)).status).toBe("paid");
      expect(await transitionsTo(orderId, "paid")).toBe(1);
    });

    test("W3b a late 'pending' leaves a paid deposit session paid, and a reconcile tick over it adds no second credit", async () => {
      // Issue #568: the late `pending` is refused outright, so there is nothing
      // for the tick to heal — it finds no `pending` and no expired session to
      // act on. Before that fix this test proved the HEALING; it now proves
      // there is nothing to heal, which is why the tick is still driven here.
      const gateway = new FakePaymentGateway();
      const { orderCode, orderId } = await placeOrder(TENANT_A, "dp");
      const deposit = await createdSession(orderCode, gateway, "deposit");
      gateway.setProviderStatus(deposit.providerRef, "paid");
      await webhook(deposit.providerRef, "paid", { grossAmount: "3000.00" });
      await webhook(deposit.providerRef, "pending");

      await ageSessions(TENANT_A);
      await reconcile(gateway);
      expect((await sessionsOf(orderId))[0]!.status).toBe("paid");
      expect(
        succeededCredits(await legs(orderId)).map((c) => c.amount)
      ).toEqual(["3000.00"]);
      expect((await create(orderCode, gateway, "balance")).kind).toBe(
        "created"
      );
    });

    test("K2 a late 'pending' event after 'paid' does not regress the paid session row (Issue #568)", async () => {
      const gateway = new FakePaymentGateway();
      const { orderCode, orderId } = await placeOrder(TENANT_A, "gateway");
      const session = await createdSession(orderCode, gateway);
      await webhook(session.providerRef, "paid", { grossAmount: "10000.00" });
      await webhook(session.providerRef, "pending");
      expect((await sessionsOf(orderId))[0]!.status).toBe("paid");
    });

    test("K3 the same event does not block the balance session of a deposit order (Issue #568)", async () => {
      const gateway = new FakePaymentGateway();
      const { orderCode } = await placeOrder(TENANT_A, "dp");
      const deposit = await createdSession(orderCode, gateway, "deposit");
      await webhook(deposit.providerRef, "paid", { grossAmount: "3000.00" });
      await webhook(deposit.providerRef, "pending");
      // The regressed row used to read as LIVE, so `fetchLiveSession` answered
      // `session_in_progress` and the shopper could not pay the balance.
      expect((await create(orderCode, gateway, "balance")).kind).toBe(
        "created"
      );
    });

    test("W4 two sessions for one order both end up paid (a late first, a second): both are on the ledger, the order is released once, the excess is overpaid", async () => {
      const gateway = new FakePaymentGateway();
      const { orderCode, orderId } = await placeOrder(TENANT_A, "gateway");
      const first = await createdSession(orderCode, gateway);
      // The first session ends (failed) without the order expiring, so the shopper may try again.
      await webhook(first.providerRef, "failed");
      const second = await createdSession(orderCode, gateway);
      expect(second.providerRef).not.toBe(first.providerRef);

      await webhook(second.providerRef, "paid", { grossAmount: "10000.00" });
      expect((await orderRow(orderId)).status).toBe("paid");
      // The provider then reports the FIRST session paid after all.
      await webhook(first.providerRef, "paid", { grossAmount: "10000.00" });

      const credits = succeededCredits(await legs(orderId));
      expect(credits).toHaveLength(2);
      expect(new Set(credits.map((c) => c.provider_reference)).size).toBe(2);
      expect(await transitionsTo(orderId, "paid")).toBe(1);
      const view = await summary(orderId);
      expect(view.settled).toBe("20000.00");
      expect(view.overpaid).toBe("10000.00");
    });

    test("W5 amount mismatch: neither the webhook nor reconcile credits it; the correct figure then settles exactly once", async () => {
      const gateway = new FakePaymentGateway();
      const { orderCode, orderId } = await placeOrder(TENANT_A, "gateway");
      const session = await createdSession(orderCode, gateway);

      expect(
        (await webhook(session.providerRef, "paid", { grossAmount: "1.00" }))
          .kind
      ).toBe("amount_mismatch");
      gateway.setProviderStatus(session.providerRef, "paid", "9999.00");
      await ageSessions(TENANT_A);
      const wrong = await reconcile(gateway);
      expect(wrong.markedPaid).toBe(0);
      expect(succeededCredits(await legs(orderId))).toHaveLength(0);
      expect((await orderRow(orderId)).status).toBe("pending_payment");
      // Whoever looks into it finds both amounts (Issue #721).
      expect(
        await inTenant(
          TENANT_A,
          (tx) => tx`
            SELECT payload->>'gross_amount' AS reported
            FROM awcms_commerce_payment_events
            WHERE order_id = ${orderId}
            ORDER BY received_at
          `
        )
      ).toEqual([{ reported: "1.00" }, { reported: "9999.00" }]);

      gateway.setProviderStatus(session.providerRef, "paid", "10000.00");
      const right = await reconcile(gateway);
      expect(right.markedPaid).toBe(1);
      // A webhook for the same payment arrives afterwards: still one credit.
      await webhook(session.providerRef, "paid", {
        grossAmount: "10000.00",
        eventKey: `${session.providerRef}:paid:after`
      });
      expect(succeededCredits(await legs(orderId))).toHaveLength(1);
      expect(await transitionsTo(orderId, "paid")).toBe(1);
    });

    test("W6 a webhook racing the reconcile tick credits the payment once", async () => {
      const gateway = new FakePaymentGateway();
      const { orderCode, orderId } = await placeOrder(TENANT_A, "gateway");
      const session = await createdSession(orderCode, gateway);
      gateway.setProviderStatus(session.providerRef, "paid");
      await ageSessions(TENANT_A);

      await Promise.all([
        webhook(session.providerRef, "paid", { grossAmount: "10000.00" }),
        reconcile(gateway)
      ]);
      expect(succeededCredits(await legs(orderId))).toHaveLength(1);
      expect((await legs(orderId)).length).toBe(1);
      expect(await transitionsTo(orderId, "paid")).toBe(1);
    });
  });

  // =========================================================================
  describe("reconcile polling under failure", () => {
    test("R1 fetchStatus 429/5xx/timeout/malformed leave the session pending and credit nothing; the next tick settles it once", async () => {
      const gateway = new FakePaymentGateway();
      const { orderCode, orderId } = await placeOrder(TENANT_A, "gateway");
      const session = await createdSession(orderCode, gateway);
      gateway.setProviderStatus(session.providerRef, "paid");
      gateway.script(
        "fetchStatus",
        "http429",
        "http500",
        "timeout_before",
        "malformed"
      );
      await ageSessions(TENANT_A);

      for (let i = 0; i < 4; i += 1) {
        const tick = await reconcile(gateway);
        expect(tick.fetchFailures).toBe(1);
        expect(tick.markedPaid).toBe(0);
        expect((await sessionsOf(orderId))[0]!.status).toBe("pending");
        expect(succeededCredits(await legs(orderId))).toHaveLength(0);
      }
      const ok = await reconcile(gateway);
      expect(ok.markedPaid).toBe(1);
      // A further tick finds nothing pending: no second credit.
      const again = await reconcile(gateway);
      expect(again.checked).toBe(0);
      expect(succeededCredits(await legs(orderId))).toHaveLength(1);
    });

    test("R2 the admin 'check status' path on a failing provider reports pending and changes nothing", async () => {
      const gateway = new FakePaymentGateway();
      const { orderCode, orderId } = await placeOrder(TENANT_A, "gateway");
      const session = await createdSession(orderCode, gateway);
      gateway.setProviderStatus(session.providerRef, "paid");
      gateway.script("fetchStatus", "http500");

      const failed = await reconcileOneOrderPaymentSession(
        getRuntimeSql(),
        TENANT_A,
        orderId,
        gateway,
        PROVIDER_KEY
      );
      expect(failed).toEqual({
        outcome: "checked",
        status: "pending",
        providerStatus: null
      });
      expect(succeededCredits(await legs(orderId))).toHaveLength(0);
      const ok = await reconcileOneOrderPaymentSession(
        getRuntimeSql(),
        TENANT_A,
        orderId,
        gateway,
        PROVIDER_KEY
      );
      expect(ok).toEqual({
        outcome: "checked",
        status: "paid",
        providerStatus: "paid"
      });
      expect(succeededCredits(await legs(orderId))).toHaveLength(1);
    });

    test("K1 a session the provider has PAID is asked one last time before it is expired, so a lost webhook still reaches the ledger (Issue #567)", async () => {
      const gateway = new FakePaymentGateway();
      const { orderCode, orderId } = await placeOrder(TENANT_A, "gateway");
      const session = await createdSession(orderCode, gateway);
      // The shopper paid at the provider in the last minute; the webhook was lost.
      gateway.setProviderStatus(session.providerRef, "paid", "10000.00");

      await ageSessions(TENANT_A);
      const tick = await reconcile(gateway, LATER); // step 1, past expires_at
      await reconcile(gateway, LATER); // nothing left to do

      // The captured money is on the ledger, and the session says so, instead
      // of both the session and the order being destroyed unasked.
      expect(gateway.calls.fetchStatus).toContain(session.providerRef);
      expect(succeededCredits(await legs(orderId))).toHaveLength(1);
      expect((await sessionsOf(orderId))[0]!.status).toBe("paid");
      expect((await orderRow(orderId)).status).toBe("paid");
      expect(tick.markedPaid).toBe(1);
      expect(tick.expiredSessions).toBe(0);
      expect(tick.expiredOrders).toBe(0);
      expect(tick.expiryProbeFailures).toBe(0);
      expect(await transitionsTo(orderId, "paid")).toBe(1);
    });

    test("K4 a payment page that ends on an order that holds money ends alone, and no door says that the order expired (Issue #740)", async () => {
      const gateway = new FakePaymentGateway();
      const partPaid = async () => {
        const { orderCode, orderId } = await placeOrder(TENANT_A, "gateway");
        const { providerRef } = await createdSession(orderCode, gateway);
        await payCash(orderId, "4000.00");
        gateway.setProviderStatus(providerRef, "expired");
        return { orderId, providerRef };
      };

      // The provider's notice, the provider's answer to a question, and the last
      // look at a page that is past its own end.
      const noticed = await partPaid();
      const notice = await webhook(noticed.providerRef, "expired");
      const asked = await partPaid();
      await ageSessions(TENANT_A);
      const answer = await reconcile(gateway);
      const seenLast = await partPaid();
      await ageSessions(TENANT_A);
      const lastLook = await reconcile(gateway, LATER);
      expect({
        notice,
        answer: { orders: answer.expiredOrders },
        lastLook: {
          sessions: lastLook.expiredSessions,
          orders: lastLook.expiredOrders
        }
      }).toEqual({
        notice: { kind: "applied", orderAffected: false },
        answer: { orders: 0 },
        lastLook: { sessions: 1, orders: 0 }
      });

      for (const { orderId } of [noticed, asked, seenLast]) {
        expect((await sessionsOf(orderId))[0]!.status).toBe("expired");
        expect((await orderRow(orderId)).status).toBe("pending_payment");
      }
    });

    test("R3 a last-look probe the provider never answers expires the session but leaves the order pending_payment, and the order can start again (Issue #567, ADR-0059 D2)", async () => {
      const gateway = new FakePaymentGateway();
      const { orderCode, orderId } = await placeOrder(TENANT_A, "gateway");
      const session = await createdSession(orderCode, gateway);
      gateway.setProviderStatus(session.providerRef, "paid", "10000.00");
      gateway.script("fetchStatus", "http500");

      await ageSessions(TENANT_A);
      const tick = await reconcile(gateway, LATER);
      expect(tick.expiryProbeFailures).toBe(1);
      expect(tick.fetchFailures).toBe(0); // a different signal, counted apart
      expect(tick.expiredSessions).toBe(1);
      // Unknown is not `expired`: the dead payment page goes, the money claim stays.
      expect(tick.expiredOrders).toBe(0);
      expect((await sessionsOf(orderId))[0]!.status).toBe("expired");
      expect((await orderRow(orderId)).status).toBe("pending_payment");

      // The order is payable again, and the money the provider did take still
      // lands when it is finally learned (issue #568 admits `expired -> paid`).
      const second = await create(orderCode, gateway);
      expect(second.kind).toBe("created");
      const late = await webhook(session.providerRef, "paid", {
        grossAmount: "10000.00"
      });
      expect(late.kind).toBe("applied");
      expect(succeededCredits(await legs(orderId))).toHaveLength(1);
    });

    test("R4 the admin 'check status' path asks the provider before expiring too, and reports what it learned (Issue #567)", async () => {
      const gateway = new FakePaymentGateway();
      const { orderCode, orderId } = await placeOrder(TENANT_A, "gateway");
      const session = await createdSession(orderCode, gateway);
      gateway.setProviderStatus(session.providerRef, "paid", "10000.00");
      // Past its own expires_at, which is the branch that used to answer
      // `expired` without a single provider call.
      await inTenant(
        TENANT_A,
        (tx) =>
          tx`UPDATE awcms_commerce_payment_gateway_sessions
             SET expires_at = now() - interval '1 minute' WHERE id = ${session.id}`
      );

      const checked = await reconcileOneOrderPaymentSession(
        getRuntimeSql(),
        TENANT_A,
        orderId,
        gateway,
        PROVIDER_KEY
      );
      expect(checked).toEqual({
        outcome: "checked",
        status: "paid",
        providerStatus: "paid"
      });
      expect(gateway.calls.fetchStatus).toContain(session.providerRef);
      expect(succeededCredits(await legs(orderId))).toHaveLength(1);
      expect((await orderRow(orderId)).status).toBe("paid");
    });

    test("R5 the same admin path on an unanswerable provider expires the session only (Issue #567)", async () => {
      const gateway = new FakePaymentGateway();
      const { orderCode, orderId } = await placeOrder(TENANT_A, "gateway");
      const session = await createdSession(orderCode, gateway);
      gateway.script("fetchStatus", "http500");
      await inTenant(
        TENANT_A,
        (tx) =>
          tx`UPDATE awcms_commerce_payment_gateway_sessions
             SET expires_at = now() - interval '1 minute' WHERE id = ${session.id}`
      );

      const checked = await reconcileOneOrderPaymentSession(
        getRuntimeSql(),
        TENANT_A,
        orderId,
        gateway,
        PROVIDER_KEY
      );
      // The session IS expired, so that is what the operator is told; the
      // order is what the unknown outcome protects.
      expect(checked).toEqual({
        outcome: "checked",
        status: "expired",
        providerStatus: null
      });
      expect((await sessionsOf(orderId))[0]!.status).toBe("expired");
      expect((await orderRow(orderId)).status).toBe("pending_payment");
      expect(succeededCredits(await legs(orderId))).toHaveLength(0);
    });

    test("R6 a last look that was never sent changes nothing, and the next tick settles the payment (Issue #683)", async () => {
      const gateway = new FakePaymentGateway();
      const { orderCode, orderId } = await placeOrder(TENANT_A, "gateway");
      const session = await createdSession(orderCode, gateway);
      gateway.setProviderStatus(session.providerRef, "paid", "10000.00");
      gateway.script("fetchStatus", "not_sent");

      await ageSessions(TENANT_A);
      const held = await reconcile(gateway, LATER);
      expect(held.expiryDeferred).toBe(1);
      expect(held.expiryProbeFailures).toBe(0); // nobody asked, so nobody was silent
      expect(held.expiredSessions).toBe(0);
      // One question per session and tick: step 2 does not pick it up again.
      expect(held.checked).toBe(0);
      expect((await sessionsOf(orderId))[0]!.status).toBe("pending");
      expect((await orderRow(orderId)).status).toBe("pending_payment");

      const next = await reconcile(gateway, LATER);
      expect(next.expiryDeferred).toBe(0);
      expect(next.markedPaid).toBe(1);
      expect((await sessionsOf(orderId))[0]!.status).toBe("paid");
      expect((await orderRow(orderId)).status).toBe("paid");
      expect(succeededCredits(await legs(orderId))).toHaveLength(1);
    });

    test("R7 the admin path leaves an expired session alone too when the question was never sent (Issue #683)", async () => {
      const gateway = new FakePaymentGateway();
      const { orderCode, orderId } = await placeOrder(TENANT_A, "gateway");
      const session = await createdSession(orderCode, gateway);
      gateway.script("fetchStatus", "not_sent");
      await inTenant(
        TENANT_A,
        (tx) =>
          tx`UPDATE awcms_commerce_payment_gateway_sessions
             SET expires_at = now() - interval '1 minute' WHERE id = ${session.id}`
      );

      const checked = await reconcileOneOrderPaymentSession(
        getRuntimeSql(),
        TENANT_A,
        orderId,
        gateway,
        PROVIDER_KEY
      );
      expect(checked).toEqual({
        outcome: "checked",
        status: "pending",
        providerStatus: null
      });
      expect((await sessionsOf(orderId))[0]!.status).toBe("pending");
      expect((await orderRow(orderId)).status).toBe("pending_payment");
    });

    test("R8 the admin path keeps the provider's own word apart from what the store does with it", async () => {
      const gateway = new FakePaymentGateway();
      const { orderCode, orderId } = await placeOrder(TENANT_A, "gateway");
      const session = await createdSession(orderCode, gateway);

      expect(await checkStatus(orderId, gateway)).toEqual({
        outcome: "checked",
        status: "pending",
        providerStatus: "pending"
      });

      await endSessionTime(session.id);
      expect(await checkStatus(orderId, gateway)).toEqual({
        outcome: "checked",
        status: "expired",
        providerStatus: "pending"
      });
    });

    for (const fault of ["http500", "not_sent"] as const) {
      test(`R9 a paid order stays paid in the answer when the provider gives none (${fault})`, async () => {
        const gateway = new FakePaymentGateway();
        const { orderCode, orderId } = await placeOrder(TENANT_A, "gateway");
        const session = await createdSession(orderCode, gateway);
        gateway.setProviderStatus(session.providerRef, "paid", "10000.00");
        await checkStatus(orderId, gateway);
        await endSessionTime(session.id);
        gateway.script("fetchStatus", fault);

        expect(await checkStatus(orderId, gateway)).toEqual({
          outcome: "checked",
          status: "paid",
          providerStatus: null
        });
        expect((await sessionsOf(orderId))[0]!.status).toBe("paid");
        expect((await orderRow(orderId)).status).toBe("paid");
      });
    }
  });

  // =========================================================================
  describe("tenancy and object-level authorisation", () => {
    test("T1 tenant B can neither settle, poll nor see tenant A's session", async () => {
      const gateway = new FakePaymentGateway();
      const { orderCode, orderId } = await placeOrder(TENANT_A, "gateway");
      const session = await createdSession(orderCode, gateway);
      gateway.setProviderStatus(session.providerRef, "paid");

      // Tenant B's context, tenant A's provider reference.
      const crossWebhook = await webhook(session.providerRef, "paid", {
        grossAmount: "10000.00",
        tenantId: TENANT_B
      });
      expect(crossWebhook).toEqual({ kind: "ignored" });

      await ageSessions(TENANT_A);
      // Issue #569: the session create above now probes the provider once, so
      // the assertion is that tenant B's tick adds NO call of its own — the
      // same statement as the `toHaveLength(0)` it replaces.
      const callsBefore = gateway.calls.fetchStatus.length;
      const crossTick = await reconcile(gateway, undefined, TENANT_B);
      expect(crossTick.checked).toBe(0);
      expect(gateway.calls.fetchStatus).toHaveLength(callsBefore);
      expect(
        await reconcileOneOrderPaymentSession(
          getRuntimeSql(),
          TENANT_B,
          orderId,
          gateway,
          PROVIDER_KEY
        )
      ).toEqual({ outcome: "no_session" });

      expect(succeededCredits(await legs(orderId))).toHaveLength(0);
      expect((await orderRow(orderId)).status).toBe("pending_payment");
      // FORCE RLS: B reads none of A's rows and cannot write one for A.
      const seen = (await inTenant(
        TENANT_B,
        (tx) =>
          tx`SELECT count(*)::int AS n FROM awcms_commerce_payment_allocations`
      )) as { n: number }[];
      expect(seen[0]!.n).toBe(0);
      let rejected = false;
      try {
        await inTenant(
          TENANT_B,
          (tx) => tx`
            INSERT INTO awcms_commerce_payment_allocations
              (tenant_id, order_id, kind, tender_type, amount, status, provider,
               provider_reference, source, source_key, actor_kind, settled_at)
            VALUES (${TENANT_A}, ${orderId}, 'payment', 'gateway', 10000.00, 'succeeded',
              ${PROVIDER_KEY}, ${session.providerRef}, 'gateway_webhook', 'planted', 'system', now())
          `
        );
      } catch {
        rejected = true;
      }
      expect(rejected).toBe(true);
      expect(succeededCredits(await legs(orderId))).toHaveLength(0);
    });

    test("T2 a session cannot be created for another tenant's order, or for another customer's order in the same tenant; the provider is never called", async () => {
      const gateway = new FakePaymentGateway();
      const { orderCode } = await placeOrder(TENANT_A, "gateway");
      const before = gateway.calls.createSession.length;

      expect((await create(orderCode, gateway, "full", TENANT_B)).kind).toBe(
        "not_found"
      );
      expect(
        (
          await create(orderCode, gateway, "full", TENANT_A, {
            kind: "phone",
            phone: OTHER_PHONE
          })
        ).kind
      ).toBe("not_found");
      expect(gateway.calls.createSession).toHaveLength(before);
    });

    test("T3 a tenant-B order's references stay separate: the same provider order code in two tenants never merges ledgers", async () => {
      const gateway = new FakePaymentGateway();
      const a = await placeOrder(TENANT_A, "gateway");
      const b = await placeOrder(TENANT_B, "gateway");
      const sessionA = await createdSession(a.orderCode, gateway);
      const outcomeB = await create(b.orderCode, gateway, "full", TENANT_B);
      expect(outcomeB.kind).toBe("created");

      await webhook(sessionA.providerRef, "paid", { grossAmount: "10000.00" });
      expect(succeededCredits(await legs(a.orderId))).toHaveLength(1);
      expect(succeededCredits(await legs(b.orderId, TENANT_B))).toHaveLength(0);
      expect((await orderRow(b.orderId, TENANT_B)).status).toBe(
        "pending_payment"
      );
    });
  });
});

// ---------------------------------------------------------------------------
// The real Midtrans adapter against a local stub (wire-level reality).
// ---------------------------------------------------------------------------

suite(
  "commerce payment unknown outcomes - the real Midtrans adapter (Issue #564)",
  () => {
    /** For a call that waits for an answer; a loaded CI host must not cut it off. */
    const ANSWER_TIMEOUT_MS = 10_000;
    /**
     * Only for the case that wants the call to run out of time. The request has
     * to arrive before the client gives up, also on a busy server.
     */
    const SHORT_TIMEOUT_MS = 3_000;

    type Behaviour =
      | { kind: "ok" }
      | { kind: "slow_accept" }
      | { kind: "status"; status: number }
      | { kind: "malformed" };

    let server: ReturnType<typeof Bun.serve>;
    let behaviour: Behaviour = { kind: "ok" };
    let accepted: string[] = [];
    /** How the status API answers: it has never seen the reference, it is down, or the money arrived. */
    let statusApi: "unknown" | "down" | "settled" = "unknown";
    let asked: string[] = [];

    /** Holds the late answer back until the test releases it. */
    function hold() {
      let release!: () => void;
      let markAnswered!: () => void;
      const released = new Promise<void>((resolve) => {
        release = resolve;
      });
      const answered = new Promise<void>((resolve) => {
        markAnswered = resolve;
      });
      return { released, release, answered, markAnswered };
    }

    let held = hold();

    function adapter(timeoutMs = ANSWER_TIMEOUT_MS) {
      return createMidtransProvider({
        serverKey: "SB-Mid-server-test",
        isProduction: false,
        snapBaseUrl: `http://127.0.0.1:${server.port}`,
        statusBaseUrl: `http://127.0.0.1:${server.port}`,
        timeoutMs,
        env: LOCAL_PROVIDER_ENV
      });
    }

    beforeAll(async () => {
      server = Bun.serve({
        port: 0,
        hostname: "127.0.0.1",
        async fetch(request) {
          // Issue #569: every create first asks the status API whether the
          // provider already holds the reference it is about to use. These
          // tests are about the CREATE call, so the probe gets Midtrans's
          // answer for a transaction it has never seen (HTTP 404 carrying
          // `status_code: "404"`), whatever `behaviour` scripts for the create.
          if (request.method === "GET") {
            const reference = new URL(request.url).pathname.split("/")[2]!;
            asked.push(reference);
            if (statusApi === "down")
              return new Response("{}", { status: 500 });
            if (statusApi === "settled") {
              return Response.json({
                status_code: "200",
                order_id: reference,
                transaction_status: "settlement",
                gross_amount: "10000.00"
              });
            }
            return Response.json(
              {
                status_code: "404",
                status_message: "Transaction doesn't exist."
              },
              { status: 404 }
            );
          }
          const body = (await request.json()) as {
            transaction_details?: { order_id?: string };
          };
          const orderId = body.transaction_details?.order_id ?? "?";
          const mode = behaviour;
          if (mode.kind === "status") {
            return new Response("{}", { status: mode.status });
          }
          if (mode.kind === "slow_accept") {
            // The provider ACCEPTS (records the session) and answers late.
            accepted.push(orderId);
            await held.released;
            held.markAnswered();
            return Response.json({
              token: "tok",
              redirect_url: "https://pay.example.test/x"
            });
          }
          accepted.push(orderId);
          if (mode.kind === "malformed") {
            return new Response("<html>not json", { status: 200 });
          }
          return Response.json({
            token: "tok",
            redirect_url: "https://pay.example.test/x"
          });
        }
      });
      configureGatewayEnv();
      await setupIntegrationDatabase();
    }, 120000);

    afterAll(async () => {
      server.stop(true);
      await teardownIntegrationDatabase();
      restoreGatewayEnv();
    }, 60000);

    beforeEach(async () => {
      resetProviderCircuitBreakersForTests();
      behaviour = { kind: "ok" };
      accepted = [];
      statusApi = "unknown";
      asked = [];
      await resetDatabase();
      await seedTenant(TENANT_A, "uo-a", STAFF_A);
      await seedProduct(TENANT_A, STAFF_A);
    }, 60000);

    afterEach(() => {
      behaviour = { kind: "ok" };
      held.release();
    });

    test("H1 a timeout does not abort the remote call: the provider accepted AFTER the caller gave up, and the caller stored nothing", async () => {
      behaviour = { kind: "slow_accept" };
      held = hold();
      const { orderCode, orderId } = await placeOrder(TENANT_A, "gateway");

      const outcome = await create(orderCode, adapter(SHORT_TIMEOUT_MS));
      expect(outcome.kind).toBe("gateway_unavailable");
      // timeout != no provider side effect: the stub recorded the session.
      expect(accepted).toEqual([`${orderCode}-1`]);
      expect(await sessionsOf(orderId)).toEqual([]);
      expect(await legs(orderId)).toEqual([]);
      held.release();
      await held.answered;
      expect(accepted).toEqual([`${orderCode}-1`]);
    });

    for (const status of [429, 500, 503]) {
      test(`H2 HTTP ${status} from the provider: gateway_unavailable, nothing persisted`, async () => {
        behaviour = { kind: "status", status };
        const { orderCode, orderId } = await placeOrder(TENANT_A, "gateway");
        expect((await create(orderCode, adapter())).kind).toBe(
          "gateway_unavailable"
        );
        expect(await sessionsOf(orderId)).toEqual([]);
        expect(await legs(orderId)).toEqual([]);
      });
    }

    test("H3 a malformed 200 body after the provider recorded the session: gateway_unavailable, nothing persisted", async () => {
      behaviour = { kind: "malformed" };
      const { orderCode, orderId } = await placeOrder(TENANT_A, "gateway");
      expect((await create(orderCode, adapter())).kind).toBe(
        "gateway_unavailable"
      );
      expect(accepted).toEqual([`${orderCode}-1`]);
      expect(await sessionsOf(orderId)).toEqual([]);
      expect(await legs(orderId)).toEqual([]);
    });

    test("H4 an outage retires only the sessions that were asked about; the open breaker keeps the others for the next run (Issue #683)", async () => {
      const orders: { orderCode: string; orderId: string }[] = [];
      for (let i = 0; i < 8; i += 1) {
        const order = await placeOrder(TENANT_A, "gateway");
        expect((await create(order.orderCode, adapter())).kind).toBe("created");
        orders.push(order);
      }
      await ageSessions(TENANT_A);
      const tick = () =>
        reconcilePendingSessionsForTenant(
          getRuntimeSql(),
          TENANT_A,
          LATER,
          adapter(),
          PROVIDER_KEY
        );
      const withSession = async (status: string) => {
        const found: string[] = [];
        for (const { orderCode, orderId } of orders) {
          const [session] = await sessionsOf(orderId);
          if (session!.status === status) found.push(orderCode);
        }
        return found.sort();
      };
      const codesOf = (references: string[]) =>
        references.map((reference) => reference.replace(/-1$/, "")).sort();

      statusApi = "down";
      asked = [];
      const lines: string[] = [];
      const spy = spyOn(console, "log").mockImplementation((...args) => {
        lines.push(args.join(" "));
      });
      const outage = await tick().finally(() => spy.mockRestore());
      const unanswered = codesOf(asked);

      expect(unanswered.length).toBeGreaterThan(0);
      expect(unanswered.length).toBeLessThan(orders.length);
      expect(outage).toMatchObject({
        expiryProbeFailures: unanswered.length,
        expiredSessions: unanswered.length,
        expiryDeferred: orders.length - unanswered.length,
        expiredOrders: 0,
        checked: 0,
        fetchFailures: 0
      });
      expect(await withSession("expired")).toEqual(unanswered);
      // Only the log says which orders lost their session without an answer.
      const named = lines
        .filter((line) =>
          line.includes("payments.reconcile.expiry_unconfirmed")
        )
        .map((line) => (JSON.parse(line) as { orderId: string }).orderId);
      expect(named.sort()).toEqual(
        orders
          .filter(({ orderCode }) => unanswered.includes(orderCode))
          .map(({ orderId }) => orderId)
          .sort()
      );

      // The next run is a new process, so its breaker starts closed.
      resetProviderCircuitBreakersForTests();
      statusApi = "settled";
      const next = await tick();
      expect(next).toMatchObject({
        markedPaid: orders.length - unanswered.length,
        expiryDeferred: 0,
        expiryProbeFailures: 0
      });
      expect(await withSession("expired")).toEqual(unanswered);
      expect(await withSession("paid")).toHaveLength(
        orders.length - unanswered.length
      );
    }, 60000);
  }
);
