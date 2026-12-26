/**
 * `commerce` entitlement directory integration (Issue #267, IRMbyDUS) —
 * exercised against a REAL migrated database through
 * `tests/integration/harness.ts`, the way `commerce-orders` (#29) already
 * is. Gated on `DATABASE_URL`; skips cleanly without one.
 *
 * Covers the properties only a real database can prove:
 *
 *   - `grantEntitlementsForPaidOrder` grants exactly one row per distinct
 *     product on a paid order;
 *   - the `commerce.order_paid_entitlement_grantor` consumer
 *     (`domain-event-runtime/infrastructure/consumer-registry.ts`) is
 *     idempotent: firing the SAME domain event through its own handler
 *     twice yields exactly one entitlement row per (order, product), never
 *     two (`applyConsumerEffectOnce` guarding the handler, `sql/936`'s
 *     unique index guarding the INSERT itself);
 *   - that consumer grants access when it connects as `awcms_worker`, the role
 *     `domain-events:dispatch` runs as, which may add an entitlement and not
 *     change one (Issue #683);
 *   - `commerce:entitlements:backfill` adds what paid orders miss, as the same
 *     role, and leaves refunded, canceled and revoked ones alone (Issue #683);
 *   - access follows the money held for the order: a deposit opens nothing, a
 *     cancellation or a full refund closes, a partial refund does not
 *     (ADR-0069);
 *   - `verifyEntitlement` returns the active row for an entitled pair and
 *     `null` otherwise, and reflects a revoke on the very next call (no
 *     cache);
 *   - `revokeEntitlementByAdmin` flips status/`revoked_at` exactly once
 *     (`not_found`/`already_revoked` on the paths that must not double-fire);
 *   - `listEntitlementsForCustomer` is owner-scoped;
 *   - RLS: tenant B cannot see tenant A's entitlement row even with the
 *     right id.
 */
import {
  afterAll,
  beforeAll,
  beforeEach,
  describe,
  expect,
  test
} from "bun:test";

import { withTenantOrThrow } from "../../src/lib/database/tenant-context";
import { backfillEntitlementsForTenant } from "../../src/modules/commerce/application/commerce-entitlement-backfill";
import {
  grantEntitlementsForPaidOrder,
  listEntitlementsForAdmin,
  listEntitlementsForCustomer,
  revokeEntitlementByAdmin,
  verifyEntitlement,
  type EntitlementAdminListFilter
} from "../../src/modules/commerce/application/commerce-entitlement-directory";
import { updateOrderStatusByAdmin } from "../../src/modules/commerce/application/order-directory";
import { recordPaymentAllocation } from "../../src/modules/commerce/application/payment-allocation-directory";
import {
  recordOwnerPayment,
  recordOwnerReversal
} from "../../src/modules/commerce/application/payment-recording";
import { decodeKeysetCursor } from "../../src/modules/_shared/keyset-pagination";
import { dispatchDomainEventsForTenant } from "../../src/modules/domain-event-runtime/application/dispatch-domain-events";
import { listDomainEventConsumers } from "../../src/modules/domain-event-runtime/infrastructure/consumer-registry";
import type { DomainEventForHandler } from "../../src/modules/domain-event-runtime/domain/consumer-types";
import {
  appRoleUrlForDatabase,
  assertRejected,
  EPHEMERAL_DATABASE_NAME,
  getAdminSql,
  getRuntimeSql,
  getWorkerRoleSql,
  integrationEnabled,
  resetDatabase,
  setupIntegrationDatabase,
  teardownIntegrationDatabase,
  workerRoleActivated
} from "./harness";

// ADR-0134: commerce declares its consumers in its own descriptor; look it up by name.
const orderPaidEntitlementGrantorConsumer = listDomainEventConsumers().find(
  (consumer) => consumer.name === "commerce.order_paid_entitlement_grantor"
)!;

const suite = integrationEnabled ? describe : describe.skip;

const TENANT_A = "11111111-1111-1111-1111-111111111111";
const TENANT_B = "22222222-2222-2222-2222-222222222222";
const ACTOR = "33333333-3333-3333-3333-333333333333";

const NOW = new Date("2026-09-29T10:00:00.000Z");

function inTenant<T>(
  tenantId: string,
  fn: (tx: Bun.TransactionSQL) => Promise<T>
): Promise<T> {
  return withTenantOrThrow(getRuntimeSql(), tenantId, fn);
}

async function seedTenant(id: string, code: string): Promise<void> {
  const admin = getAdminSql();
  await admin`
    INSERT INTO awcms_tenants
      (id, tenant_code, tenant_name, legal_name, status, default_locale, default_theme)
    VALUES (${id}, ${code}, ${code + " Name"}, ${code + " Legal"}, 'active', 'en', 'light')
    ON CONFLICT (id) DO NOTHING
  `;
}

async function seedCustomer(tenantId: string, phone: string): Promise<string> {
  const rows = (await inTenant(
    tenantId,
    (tx) => tx`
      INSERT INTO awcms_commerce_customers (tenant_id, name, phone)
      VALUES (${tenantId}, 'Siti', ${phone})
      RETURNING id
    `
  )) as { id: string }[];
  return rows[0]!.id;
}

async function seedProduct(tenantId: string, sku: string): Promise<string> {
  const rows = (await inTenant(
    tenantId,
    (tx) => tx`
      INSERT INTO awcms_commerce_products
        (tenant_id, type, sku, name, slug, price, stock, status, min_purchase, weight_grams)
      VALUES
        (${tenantId}, 'digital', ${sku}, ${"Product " + sku}, ${sku.toLowerCase()}, '10000.00', 100, 'active', 1, 0)
      RETURNING id
    `
  )) as { id: string }[];
  return rows[0]!.id;
}

/** A `paid` order with one item per `productIds` entry — inserted directly (order-creation itself is Issue #29's own suite). */
async function seedPaidOrder(
  tenantId: string,
  customerId: string,
  productIds: string[]
): Promise<string> {
  return inTenant(tenantId, async (tx) => {
    const orderRows = (await tx`
      INSERT INTO awcms_commerce_orders
        (tenant_id, order_code, customer_id, status, payment_method, payment_status,
         shipping_method, subtotal, total, paid_at)
      VALUES
        (${tenantId}, ${"ORD-" + Math.random().toString(36).slice(2, 8)}, ${customerId},
         'paid', 'manual_qris', 'paid', 'self_pickup', '10000.00', '10000.00', ${NOW})
      RETURNING id
    `) as { id: string }[];
    const orderId = orderRows[0]!.id;

    for (const productId of productIds) {
      await tx`
        INSERT INTO awcms_commerce_order_items
          (tenant_id, order_id, product_id, name, unit_price, quantity, line_total)
        VALUES
          (${tenantId}, ${orderId}, ${productId}, 'Item', '10000.00', 1, '10000.00')
      `;
    }

    return orderId;
  });
}

async function countEntitlements(
  tenantId: string,
  orderId: string
): Promise<number> {
  const rows = (await inTenant(
    tenantId,
    (tx) => tx`
      SELECT count(*)::int AS n FROM awcms_commerce_entitlements
      WHERE tenant_id = ${tenantId} AND source_order_id = ${orderId}
    `
  )) as { n: number }[];
  return rows[0]!.n;
}

async function setOrder(
  orderId: string,
  values: {
    status?: string;
    paymentStatus?: string;
    createdAt?: Date;
    deletedAt?: Date;
  }
): Promise<void> {
  await getAdminSql()`
    UPDATE awcms_commerce_orders SET
      status = coalesce(${values.status ?? null}, status),
      payment_status = coalesce(${values.paymentStatus ?? null}, payment_status),
      created_at = coalesce(${values.createdAt ?? null}::timestamptz, created_at),
      deleted_at = coalesce(${values.deletedAt ?? null}::timestamptz, deleted_at)
    WHERE id = ${orderId}
  `;
}

type Purchase = { customerId: string; productId: string; orderId: string };

/** One product for 10000.00, not paid yet; with `deposit`, a deposit order. */
async function buy(
  customerId: string,
  productId: string,
  deposit: string | null = null
): Promise<Purchase> {
  const orderId = await seedPaidOrder(TENANT_A, customerId, [productId]);
  await getAdminSql()`
    UPDATE awcms_commerce_orders SET
      status = 'pending_payment',
      payment_status = 'unpaid',
      paid_at = NULL,
      payment_method = ${deposit ? "dp" : "manual_bank"},
      dp_amount = ${deposit}
    WHERE id = ${orderId}
  `;
  return { customerId, productId, orderId };
}

async function firstPurchase(deposit: string | null = null): Promise<Purchase> {
  return buy(
    await seedCustomer(TENANT_A, "0812-0000-0020"),
    await seedProduct(TENANT_A, "SKU-M"),
    deposit
  );
}

/** Returns the id of the payment. */
async function pay(
  { orderId }: Purchase,
  amount = "10000.00"
): Promise<string> {
  const outcome = await inTenant(TENANT_A, (tx) =>
    recordOwnerPayment(tx, TENANT_A, ACTOR, orderId, {
      idempotencyKey: crypto.randomUUID(),
      tenderType: "manual_bank_transfer",
      amount,
      reference: null,
      note: null
    })
  );
  if (outcome.kind !== "created") throw new Error(outcome.kind);
  return outcome.body.payment.id;
}

/** A payment that a provider reports is recorded, wanted or not. */
async function payAgainAtProvider({ orderId }: Purchase): Promise<string> {
  const outcome = await inTenant(TENANT_A, (tx) =>
    recordPaymentAllocation(tx, TENANT_A, {
      orderId,
      tenderType: "gateway",
      amount: "10000.00",
      provider: "midtrans",
      providerReference: crypto.randomUUID(),
      source: "gateway_webhook",
      sourceKey: crypto.randomUUID(),
      actor: { kind: "system" },
      enforceNoOverpayment: false,
      allowedOrderStatuses: null,
      release: null,
      releaseNote: ""
    })
  );
  if (outcome.kind !== "recorded") throw new Error(outcome.kind);
  return outcome.allocation.id;
}

/** Without an amount, all that is left of the payment. Returns when. */
async function giveBack(
  { orderId }: Purchase,
  paymentId: string,
  amount: string | null = null
): Promise<Date> {
  const outcome = await inTenant(TENANT_A, (tx) =>
    recordOwnerReversal(tx, TENANT_A, ACTOR, orderId, paymentId, {
      idempotencyKey: crypto.randomUUID(),
      amount,
      note: "Refund"
    })
  );
  if (outcome.kind !== "created") throw new Error(outcome.kind);
  return new Date(outcome.body.payment.settledAt!);
}

/** What a release before ADR-0069 did when the deposit arrived. */
async function grantAtDeposit(purchase: Purchase): Promise<void> {
  await getAdminSql()`
    INSERT INTO awcms_commerce_entitlements
      (tenant_id, owner_customer_id, product_id, source_order_id, status)
    VALUES (${TENANT_A}, ${purchase.customerId}, ${purchase.productId},
            ${purchase.orderId}, 'active')
  `;
}

function fakeOrderPaidEvent(
  orderId: string,
  eventId: string
): DomainEventForHandler {
  return {
    id: eventId,
    eventType: "awcms.commerce.order.paid",
    eventVersion: "1.0",
    aggregateType: "commerce.order",
    aggregateId: orderId,
    eventSequence: "1",
    orderKey: `commerce.order:${orderId}`,
    correlationId: null,
    causationId: null,
    producerModule: "commerce",
    payload: {
      orderId,
      orderCode: "ORD-TEST",
      from: "pending_payment",
      to: "paid"
    },
    occurredAt: NOW,
    recordedAt: NOW
  };
}

suite(
  "commerce entitlement directory integration (Issue #267, IRMbyDUS)",
  () => {
    beforeAll(async () => {
      await setupIntegrationDatabase();
    }, 120000);

    afterAll(async () => {
      await teardownIntegrationDatabase();
    }, 60000);

    beforeEach(async () => {
      await resetDatabase();
      await seedTenant(TENANT_A, "TENA");
      await seedTenant(TENANT_B, "TENB");
    });

    test("grantEntitlementsForPaidOrder grants exactly one row per distinct product, and is a no-op if called again for the same order", async () => {
      const customerId = await seedCustomer(TENANT_A, "0812-0000-0001");
      const productA = await seedProduct(TENANT_A, "SKU-A");
      const productB = await seedProduct(TENANT_A, "SKU-B");
      const orderId = await seedPaidOrder(TENANT_A, customerId, [
        productA,
        productB
      ]);

      const firstPass = await inTenant(TENANT_A, (tx) =>
        grantEntitlementsForPaidOrder(tx, TENANT_A, orderId)
      );
      expect(firstPass.length).toBe(2);
      expect(await countEntitlements(TENANT_A, orderId)).toBe(2);

      // Calling it again for the SAME order must not duplicate — the
      // `ON CONFLICT (tenant_id, source_order_id, product_id) DO NOTHING`
      // row-level guard (sql/936).
      const secondPass = await inTenant(TENANT_A, (tx) =>
        grantEntitlementsForPaidOrder(tx, TENANT_A, orderId)
      );
      expect(secondPass.length).toBe(0);
      expect(await countEntitlements(TENANT_A, orderId)).toBe(2);

      const entitlement = await inTenant(TENANT_A, (tx) =>
        verifyEntitlement(tx, TENANT_A, customerId, productA)
      );
      expect(entitlement?.status).toBe("active");
      expect(entitlement?.sourceOrderId).toBe(orderId);

      const audit = (await inTenant(
        TENANT_A,
        (tx) => tx`
        SELECT count(*)::int AS n FROM awcms_audit_events
        WHERE tenant_id = ${TENANT_A} AND action = 'commerce.entitlement.granted'
      `
      )) as { n: number }[];
      expect(audit[0]!.n).toBe(2);
    });

    test("the order_paid_entitlement_grantor consumer is idempotent: firing the same event twice yields exactly one entitlement row per product", async () => {
      const customerId = await seedCustomer(TENANT_A, "0812-0000-0002");
      const productId = await seedProduct(TENANT_A, "SKU-C");
      const orderId = await seedPaidOrder(TENANT_A, customerId, [productId]);
      const event = fakeOrderPaidEvent(
        orderId,
        "99999999-9999-4999-8999-999999999999"
      );
      const ctx = { tenantId: TENANT_A, correlationId: "test-correlation" };

      await inTenant(TENANT_A, (tx) =>
        orderPaidEntitlementGrantorConsumer.handler(tx, event, ctx)
      );
      await inTenant(TENANT_A, (tx) =>
        orderPaidEntitlementGrantorConsumer.handler(tx, event, ctx)
      );

      expect(await countEntitlements(TENANT_A, orderId)).toBe(1);
    });

    test("the consumer grants access as awcms_worker, which cannot change an entitlement (Issue #683)", async () => {
      expect(workerRoleActivated).toBe(true);
      const customerId = await seedCustomer(TENANT_A, "0812-0000-0009");
      const productId = await seedProduct(TENANT_A, "SKU-W");
      const orderId = await seedPaidOrder(TENANT_A, customerId, [productId]);
      const event = fakeOrderPaidEvent(orderId, crypto.randomUUID());
      const ctx = { tenantId: TENANT_A, correlationId: "test-correlation" };

      await withTenantOrThrow(getWorkerRoleSql(), TENANT_A, (tx) =>
        orderPaidEntitlementGrantorConsumer.handler(tx, event, ctx)
      );

      expect(await countEntitlements(TENANT_A, orderId)).toBe(1);
      // A plain transaction: the tenant helper counts a refusal as an outage.
      const refusal = await assertRejected(
        getWorkerRoleSql().begin(async (tx) => {
          await tx`SELECT set_config('app.current_tenant_id', ${TENANT_A}, true)`;
          await tx`UPDATE awcms_commerce_entitlements SET status = 'revoked'`;
        }),
        "awcms_worker revoked an entitlement"
      );
      expect(String(refusal)).toContain(
        "permission denied for table awcms_commerce_entitlements"
      );
    });

    test("a late delivery still grants access, unless the order was canceled, refunded or deleted (Issue #683)", async () => {
      const customerId = await seedCustomer(TENANT_A, "0812-0000-0010");
      const productId = await seedProduct(TENANT_A, "SKU-L");
      const granted: Record<string, number> = {};

      for (const [name, values] of Object.entries({
        processing: { status: "processing" },
        shipped: { status: "shipped" },
        completed: { status: "completed" },
        cancelled: { status: "cancelled" },
        refunded: { status: "completed", paymentStatus: "refunded" },
        deleted: { deletedAt: NOW }
      })) {
        const orderId = await seedPaidOrder(TENANT_A, customerId, [productId]);
        await setOrder(orderId, values);
        await inTenant(TENANT_A, (tx) =>
          grantEntitlementsForPaidOrder(tx, TENANT_A, orderId)
        );
        granted[name] = await countEntitlements(TENANT_A, orderId);
      }

      expect(granted).toEqual({
        processing: 1,
        shipped: 1,
        completed: 1,
        cancelled: 0,
        refunded: 0,
        deleted: 0
      });
    });

    describe("access follows the money (ADR-0069)", () => {
      const setStatus = ({ orderId }: Purchase, status: "paid" | "cancelled") =>
        inTenant(TENANT_A, (tx) =>
          updateOrderStatusByAdmin(tx, TENANT_A, ACTOR, orderId, status, null)
        );
      const cancel = (purchase: Purchase) => setStatus(purchase, "cancelled");

      /** The dispatcher in its own role, until nothing is due. */
      async function dispatch(): Promise<void> {
        let claimed: number;
        do {
          claimed = (
            await dispatchDomainEventsForTenant(getWorkerRoleSql(), TENANT_A)
          ).count;
        } while (claimed > 0);
      }

      const mine = async ({ customerId }: Purchase) =>
        (
          await inTenant(TENANT_A, (tx) =>
            listEntitlementsForCustomer(tx, TENANT_A, customerId, null)
          )
        ).items;

      /** What decides a download, and what the shopper's own list says. */
      const access = async (purchase: Purchase) => ({
        open:
          (await inTenant(TENANT_A, (tx) =>
            verifyEntitlement(
              tx,
              TENANT_A,
              purchase.customerId,
              purchase.productId
            )
          )) !== null,
        listed: (await mine(purchase)).map(({ status }) => status)
      });

      type Access = Awaited<ReturnType<typeof access>>;
      const OPEN: Access = { open: true, listed: ["active"] };
      const CLOSED: Access = { open: false, listed: ["revoked"] };
      const NOT_PAID_IN_FULL: Access = { open: false, listed: [] };

      test("a deposit opens nothing, the rest of the money does", async () => {
        const order = await firstPurchase("4000.00");

        await pay(order, "4000.00");
        await dispatch();
        expect(await access(order)).toEqual(NOT_PAID_IN_FULL);

        await pay(order, "6000.00");
        await dispatch();
        expect(await access(order)).toEqual(OPEN);
      });

      test("a partial refund closes nothing, a full refund does, and then only the full price opens again", async () => {
        const order = await firstPurchase();
        const first = await pay(order, "6000.00");
        await dispatch();
        expect(await access(order)).toEqual(NOT_PAID_IN_FULL);

        const second = await pay(order, "4000.00");
        await dispatch();
        expect(await access(order)).toEqual(OPEN);

        await giveBack(order, first, "5999.99");
        expect(await access(order)).toEqual(OPEN);
        await giveBack(order, first);
        expect(await access(order)).toEqual(OPEN);

        const refundedAt = await giveBack(order, second);
        expect(await access(order)).toEqual(CLOSED);
        expect((await mine(order))[0]!.revokedAt).toEqual(refundedAt as never);

        await pay(order, "9999.99");
        expect(await access(order)).toEqual(NOT_PAID_IN_FULL);
        await pay(order, "0.01");
        expect(await access(order)).toEqual(OPEN);
      });

      test("canceling the order closes, although no money went back", async () => {
        const order = await firstPurchase();
        await pay(order);
        await dispatch();
        expect(await access(order)).toEqual(OPEN);

        await cancel(order);
        expect(await access(order)).toEqual(CLOSED);

        const [canceled] = (await getAdminSql()`
          SELECT cancelled_at FROM awcms_commerce_orders
          WHERE id = ${order.orderId}
        `) as { cancelled_at: Date }[];
        expect((await mine(order))[0]!.revokedAt).toEqual(
          canceled!.cancelled_at as never
        );
      });

      test("an order paid twice stays open when one payment goes back, and closes with the other", async () => {
        const order = await firstPurchase();
        const transfer = await pay(order);
        await dispatch();
        const second = await payAgainAtProvider(order);
        expect(await access(order)).toEqual(OPEN);

        await giveBack(order, transfer);
        expect(await access(order)).toEqual(OPEN);
        await giveBack(order, second);
        expect(await access(order)).toEqual(CLOSED);
      });

      test("an order that costs nothing opens without a payment, and canceling it closes", async () => {
        const order = await firstPurchase();
        await getAdminSql()`
          UPDATE awcms_commerce_orders
          SET voucher_discount = subtotal, total = 0
          WHERE id = ${order.orderId}
        `;

        await setStatus(order, "paid");
        await dispatch();
        expect(await access(order)).toEqual(OPEN);
        await cancel(order);
        expect(await access(order)).toEqual(CLOSED);
      });

      test("an event delivered late gives access, unless all the money went back or the order was canceled", async () => {
        const { customerId, productId } = await firstPurchase();
        const meanwhile: Record<
          string,
          (purchase: Purchase, paymentId: string) => Promise<unknown>
        > = {
          partlyRefunded: (purchase, id) => giveBack(purchase, id, "9999.99"),
          refunded: (purchase, id) => giveBack(purchase, id),
          canceled: (purchase) => cancel(purchase)
        };
        const granted: Record<string, number> = {};

        for (const [name, happens] of Object.entries(meanwhile)) {
          const purchase = await buy(customerId, productId);
          await happens(purchase, await pay(purchase));
          await dispatch();
          granted[name] = await countEntitlements(TENANT_A, purchase.orderId);
        }

        expect(granted).toEqual({
          partlyRefunded: 1,
          refunded: 0,
          canceled: 0
        });
      });

      test("another order for the same product keeps the access", async () => {
        const older = await firstPurchase();
        const newer = await buy(older.customerId, older.productId);
        for (const order of [older, newer]) {
          await pay(order);
          await dispatch();
        }

        // The older one must be found behind the newer.
        await cancel(newer);
        expect(await access(older)).toEqual({
          open: true,
          listed: ["revoked", "active"]
        });

        await cancel(older);
        expect(await access(older)).toEqual({
          open: false,
          listed: ["revoked", "revoked"]
        });
      });

      test("an administrator's revoke outlasts a refund and a new payment", async () => {
        const order = await firstPurchase();
        const payment = await pay(order);
        await dispatch();
        const [entitlement] = await mine(order);
        const revoked = await inTenant(TENANT_A, (tx) =>
          revokeEntitlementByAdmin(tx, TENANT_A, entitlement!.id, ACTOR)
        );
        expect(revoked.kind).toBe("revoked");

        await giveBack(order, payment);
        await pay(order);
        expect(await access(order)).toEqual(CLOSED);
      });

      test("access that an earlier release gave at the deposit waits for the rest of the money", async () => {
        const order = await firstPurchase("4000.00");
        await pay(order, "4000.00");
        await grantAtDeposit(order);
        expect(await access(order)).toEqual(NOT_PAID_IN_FULL);

        // No dispatch: the row is there already.
        await pay(order, "6000.00");
        expect(await access(order)).toEqual(OPEN);
      });

      test("the admin list filters and pages by the access an order gives now", async () => {
        const open = await firstPurchase();
        const again = (deposit?: string) =>
          buy(open.customerId, open.productId, deposit);
        const refunded = await again();
        const canceled = await again();
        const byAdmin = await again();
        const payments: string[] = [];
        for (const order of [open, refunded, canceled, byAdmin]) {
          payments.push(await pay(order));
          await dispatch();
        }
        await giveBack(refunded, payments[1]!);
        await cancel(canceled);
        const [newest] = await mine(open);
        await inTenant(TENANT_A, (tx) =>
          revokeEntitlementByAdmin(tx, TENANT_A, newest!.id, ACTOR)
        );
        const deposit = await again("4000.00");
        await pay(deposit, "4000.00");
        await grantAtDeposit(deposit);

        /** Order ids as the list has them, read `limit` rows at a time. */
        const list = async (
          filter: EntitlementAdminListFilter,
          limit?: number
        ) => {
          const seen: string[] = [];
          let cursor: string | null = null;
          do {
            const page = await inTenant(TENANT_A, (tx) =>
              listEntitlementsForAdmin(
                tx,
                TENANT_A,
                filter,
                cursor ? decodeKeysetCursor(cursor) : null,
                limit
              )
            );
            seen.push(...page.items.map((item) => item.sourceOrderId));
            cursor = page.nextCursor;
          } while (cursor);
          return seen;
        };

        const closed = [byAdmin, canceled, refunded].map((o) => o.orderId);
        expect(await list({ status: "active" })).toEqual([open.orderId]);
        expect(await list({ status: "revoked" })).toEqual(closed);
        expect(await list({})).toEqual([...closed, open.orderId]);
        expect(await list({ status: "revoked" }, 1)).toEqual(closed);
        expect(await list({}, 1)).toEqual([...closed, open.orderId]);
      });
    });

    describe("commerce:entitlements:backfill (Issue #683)", () => {
      /** Seven orders of tenant A, three of which miss four entitlements. */
      async function seedBacklog() {
        const customerId = await seedCustomer(TENANT_A, "0812-0000-0011");
        const [one, two] = [
          await seedProduct(TENANT_A, "SKU-1"),
          await seedProduct(TENANT_A, "SKU-2")
        ];
        const order = (products: string[]) =>
          seedPaidOrder(TENANT_A, customerId, products);

        const orders = {
          paid: await order([one, two]),
          completed: await order([one]),
          halfDone: await order([one, two]),
          done: await order([one]),
          revoked: await order([one]),
          cancelled: await order([one]),
          refunded: await order([one])
        };

        for (const id of [orders.done, orders.revoked]) {
          await inTenant(TENANT_A, (tx) =>
            grantEntitlementsForPaidOrder(tx, TENANT_A, id)
          );
        }
        await getAdminSql()`
          INSERT INTO awcms_commerce_entitlements
            (tenant_id, owner_customer_id, product_id, source_order_id, status)
          VALUES (${TENANT_A}, ${customerId}, ${one}, ${orders.halfDone}, 'active')
        `;
        await getAdminSql()`
          UPDATE awcms_commerce_entitlements
          SET status = 'revoked', revoked_at = ${NOW}
          WHERE source_order_id = ${orders.revoked}
        `;
        await setOrder(orders.completed, {
          status: "completed",
          createdAt: new Date("2026-01-05T00:00:00.000Z")
        });
        await setOrder(orders.cancelled, { status: "cancelled" });
        await setOrder(orders.refunded, { paymentStatus: "refunded" });

        return orders;
      }

      const backfill = (
        tenantId: string,
        options: { commit: boolean; since?: string }
      ) =>
        backfillEntitlementsForTenant(getWorkerRoleSql(), tenantId, {
          since: null,
          correlationId: "backfill-test",
          ...options
        });

      const totalRows = async () =>
        (
          (await getAdminSql()`
            SELECT count(*)::int AS n FROM awcms_commerce_entitlements
          `) as { n: number }[]
        )[0]!.n;

      test("counts first, then adds as awcms_worker, once", async () => {
        const orders = await seedBacklog();
        const before = await totalRows();

        const report = await backfill(TENANT_A, { commit: false });
        expect(report).toEqual({
          orders: 3,
          missing: 4,
          granted: 0,
          oldestOrderAt: new Date("2026-01-05T00:00:00.000Z")
        });
        expect(await totalRows()).toBe(before);

        const run = await backfill(TENANT_A, { commit: true });
        expect(run).toEqual({ ...report, granted: 4 });
        expect(await totalRows()).toBe(before + 4);
        expect(await countEntitlements(TENANT_A, orders.paid)).toBe(2);
        expect(await countEntitlements(TENANT_A, orders.halfDone)).toBe(2);
        expect(await countEntitlements(TENANT_A, orders.cancelled)).toBe(0);
        expect(await countEntitlements(TENANT_A, orders.refunded)).toBe(0);

        const [revoked] = (await getAdminSql()`
          SELECT status FROM awcms_commerce_entitlements
          WHERE source_order_id = ${orders.revoked}
        `) as { status: string }[];
        expect(revoked!.status).toBe("revoked");

        const [audit] = (await getAdminSql()`
          SELECT count(*)::int AS n FROM awcms_audit_events
          WHERE action = 'commerce.entitlement.granted'
            AND correlation_id = 'backfill-test'
        `) as { n: number }[];
        expect(audit!.n).toBe(4);

        expect(await backfill(TENANT_A, { commit: true })).toEqual({
          orders: 0,
          missing: 0,
          granted: 0,
          oldestOrderAt: null
        });
      });

      test("--since leaves older orders out, and another tenant sees none", async () => {
        await seedBacklog();

        expect(
          await backfill(TENANT_A, { commit: false, since: "2026-01-06" })
        ).toMatchObject({ orders: 2, missing: 3 });
        expect(
          await backfill(TENANT_A, { commit: false, since: "2026-01-05" })
        ).toMatchObject({ orders: 3, missing: 4 });
        expect(await backfill(TENANT_B, { commit: true })).toMatchObject({
          orders: 0,
          granted: 0
        });
      });

      test("adds for an order that was partly refunded, not for one that has paid only its deposit (ADR-0069)", async () => {
        const deposit = await firstPurchase("4000.00");
        await pay(deposit, "4000.00");
        const partlyRefunded = await buy(deposit.customerId, deposit.productId);
        await giveBack(partlyRefunded, await pay(partlyRefunded), "9999.99");

        expect(await backfill(TENANT_A, { commit: true })).toMatchObject({
          orders: 1,
          missing: 1,
          granted: 1
        });
        expect(await countEntitlements(TENANT_A, deposit.orderId)).toBe(0);
        expect(await countEntitlements(TENANT_A, partlyRefunded.orderId)).toBe(
          1
        );
      });

      test("works through more orders than one page holds", async () => {
        const customerId = await seedCustomer(TENANT_A, "0812-0000-0012");
        const productId = await seedProduct(TENANT_A, "SKU-P");
        await getAdminSql()`
          WITH added AS (
            INSERT INTO awcms_commerce_orders
              (tenant_id, order_code, customer_id, status, payment_method,
               payment_status, shipping_method, subtotal, total, paid_at)
            SELECT ${TENANT_A}::uuid, 'ORD-P' || n, ${customerId}::uuid, 'paid',
                   'manual_qris', 'paid', 'self_pickup', '10000.00', '10000.00',
                   ${NOW}::timestamptz
            FROM generate_series(1, 230) AS n
            RETURNING id
          )
          INSERT INTO awcms_commerce_order_items
            (tenant_id, order_id, product_id, name, unit_price, quantity, line_total)
          SELECT ${TENANT_A}::uuid, id, ${productId}::uuid, 'Item', '10000.00', 1, '10000.00'
          FROM added
        `;

        expect(await backfill(TENANT_A, { commit: true })).toMatchObject({
          orders: 230,
          missing: 230,
          granted: 230
        });
        expect(await totalRows()).toBe(230);
      });

      test("the command reports by default and needs --commit to write", async () => {
        await seedBacklog();
        const before = await totalRows();
        const worker = getWorkerRoleSql().options;
        const workerUrl = new URL(
          appRoleUrlForDatabase(EPHEMERAL_DATABASE_NAME)
        );
        workerUrl.username = String(worker.username);
        workerUrl.password = String(worker.password);

        const run = async (...args: string[]) => {
          const child = Bun.spawn(
            ["bun", "scripts/commerce-entitlements-backfill.ts", ...args],
            {
              cwd: new URL("../..", import.meta.url).pathname,
              env: {
                ...process.env,
                DATABASE_URL: "",
                WORKER_DATABASE_URL: workerUrl.toString()
              },
              stdout: "pipe",
              stderr: "pipe"
            }
          );
          const [stdout, stderr] = await Promise.all([
            new Response(child.stdout).text(),
            new Response(child.stderr).text()
          ]);

          return { code: await child.exited, stdout, stderr };
        };

        const report = await run();
        expect(report).toMatchObject({ code: 0, stderr: "" });
        expect(report.stdout).toContain(
          `tenant=${TENANT_A} orders=3 missing=4 granted=0 oldestOrder=2026-01-05`
        );
        expect(report.stdout).toContain("Nothing was changed.");
        expect(await totalRows()).toBe(before);

        const unknown = await run("--tenant", crypto.randomUUID());
        expect(unknown.code).toBe(1);
        expect(unknown.stderr).toContain("No active tenant has the id");

        const commit = await run("--tenant", TENANT_A, "--commit");
        expect(commit).toMatchObject({ code: 0, stderr: "" });
        expect(commit.stdout).toContain(
          "tenants=1 orders=3 missing=4 granted=4"
        );
        expect(await totalRows()).toBe(before + 4);
        // Starts three processes of its own, one after the other: on a busy host
        // that takes longer than a minute.
      }, 300_000);
    });

    test("verifyEntitlement is null for an unentitled pair, and revokeEntitlementByAdmin is reflected on the very next call (no cache)", async () => {
      const customerId = await seedCustomer(TENANT_A, "0812-0000-0003");
      const productId = await seedProduct(TENANT_A, "SKU-D");
      const otherProductId = await seedProduct(TENANT_A, "SKU-E");
      const orderId = await seedPaidOrder(TENANT_A, customerId, [productId]);

      await inTenant(TENANT_A, (tx) =>
        grantEntitlementsForPaidOrder(tx, TENANT_A, orderId)
      );

      expect(
        await inTenant(TENANT_A, (tx) =>
          verifyEntitlement(tx, TENANT_A, customerId, otherProductId)
        )
      ).toBeNull();

      const active = await inTenant(TENANT_A, (tx) =>
        verifyEntitlement(tx, TENANT_A, customerId, productId)
      );
      expect(active).not.toBeNull();

      const revoked = await inTenant(TENANT_A, (tx) =>
        revokeEntitlementByAdmin(tx, TENANT_A, active!.id, ACTOR)
      );
      expect(revoked.kind).toBe("revoked");

      expect(
        await inTenant(TENANT_A, (tx) =>
          verifyEntitlement(tx, TENANT_A, customerId, productId)
        )
      ).toBeNull();

      const secondRevoke = await inTenant(TENANT_A, (tx) =>
        revokeEntitlementByAdmin(tx, TENANT_A, active!.id, ACTOR)
      );
      expect(secondRevoke.kind).toBe("already_revoked");

      const notFound = await inTenant(TENANT_A, (tx) =>
        revokeEntitlementByAdmin(
          tx,
          TENANT_A,
          "44444444-4444-4444-4444-444444444444",
          ACTOR
        )
      );
      expect(notFound.kind).toBe("not_found");

      const audit = (await inTenant(
        TENANT_A,
        (tx) => tx`
        SELECT count(*)::int AS n FROM awcms_audit_events
        WHERE tenant_id = ${TENANT_A} AND action = 'commerce.entitlement.revoked'
      `
      )) as { n: number }[];
      expect(audit[0]!.n).toBe(1);
    });

    test("listEntitlementsForCustomer is owner-scoped, and RLS hides tenant A's rows from tenant B", async () => {
      const customerId = await seedCustomer(TENANT_A, "0812-0000-0004");
      const otherCustomerId = await seedCustomer(TENANT_A, "0812-0000-0005");
      const productId = await seedProduct(TENANT_A, "SKU-F");

      const orderId = await seedPaidOrder(TENANT_A, customerId, [productId]);
      await seedPaidOrder(TENANT_A, otherCustomerId, [productId]);

      await inTenant(TENANT_A, (tx) =>
        grantEntitlementsForPaidOrder(tx, TENANT_A, orderId)
      );

      const page = await inTenant(TENANT_A, (tx) =>
        listEntitlementsForCustomer(tx, TENANT_A, customerId, null)
      );
      expect(page.items.length).toBe(1);
      expect(page.items[0]!.ownerCustomerId).toBe(customerId);

      const entitlementId = page.items[0]!.id;
      const crossTenantRead = (await inTenant(
        TENANT_B,
        (tx) =>
          tx`SELECT id FROM awcms_commerce_entitlements WHERE id = ${entitlementId}`
      )) as { id: string }[];
      expect(crossTenantRead.length).toBe(0);
    });
  }
);
