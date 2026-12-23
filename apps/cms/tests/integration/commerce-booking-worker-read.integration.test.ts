/**
 * The booking half of `commerce` as the database role `awcms_worker` (Issue #684,
 * ADR-0045, ADR-0052), against a real, migrated PostgreSQL.
 *
 * The seven booking consumers, a campaign and a loyalty program all read a
 * Booking reservation, and upstream keeps `awcms_booking_reservations` away from
 * the worker. Their own suites connect as `awcms_app`, where that is invisible.
 * This suite runs each of them as the role that production uses, and holds
 * `sql/1077` to its promise:
 *
 *   - every consumer, a campaign aimed at a booking segment and a program
 *     restricted to one do their work as the worker;
 *   - a no-show keeps the same amount whoever records it, the request role or
 *     the worker, also when the night count or the root of a reschedule chain
 *     decides it;
 *   - the worker still reads neither the reservations nor their items. The
 *     function answers for the session's tenant only, never names a customer,
 *     leaves out what belongs to no order, and its owner role holds exactly the
 *     columns that it returns or filters on.
 */
import {
  afterAll,
  beforeAll,
  beforeEach,
  describe,
  expect,
  test
} from "bun:test";

import { composedBookingPort } from "../../src/lib/composition/booking-port";
import {
  emitReaperExpiredEvents,
  expireDueHolds
} from "../../src/modules/booking/application/booking-hold-expiry";
import { createCampaign } from "../../src/modules/commerce/application/campaign-directory";
import { dispatchCampaignQueue } from "../../src/modules/commerce/application/campaign-dispatch";
import {
  activateLoyaltyProgram,
  createLoyaltyProgram
} from "../../src/modules/commerce/application/loyalty-program-directory";
import { reconcileBookingOrders } from "../../src/modules/commerce/application/booking-reservation-reads";
import { updateOrderStatusByAdmin } from "../../src/modules/commerce/application/order-directory";
import { recordPaymentAllocation } from "../../src/modules/commerce/application/payment-allocation-directory";
import { createSegment } from "../../src/modules/commerce/application/segment-directory";
import { validateCreateSegmentInput } from "../../src/modules/commerce/domain/segment";
import type { DomainEventForHandler } from "../../src/modules/domain-event-runtime/domain/consumer-types";
import { replayDomainEventDelivery } from "../../src/modules/domain-event-runtime/application/delivery-replay";
import { dispatchDomainEventsForTenant } from "../../src/modules/domain-event-runtime/application/dispatch-domain-events";
import { listDomainEventConsumers } from "../../src/modules/domain-event-runtime/infrastructure/consumer-registry";
import { updateModuleSettings } from "../../src/modules/module-management/application/module-settings";
import { createAdapterFixtures, D } from "./booking-adapter-fixtures";
import {
  assertRejected,
  getAdminSql,
  getRuntimeSql,
  getWorkerRoleSql,
  integrationEnabled,
  resetDatabase,
  setupIntegrationDatabase,
  teardownIntegrationDatabase,
  workerRoleActivated
} from "./harness";

const suite = integrationEnabled ? describe : describe.skip;

const TENANT_A = "68400000-0684-4000-8000-0000000000a1";
const TENANT_B = "68400000-0684-4000-8000-0000000000a2";
const STAFF = "68400000-0684-4000-8000-0000000000c1";
const MANAGER = "68400000-0684-4000-8000-0000000000c2";
const SERVICE = "68400000-0684-4000-8000-0000000000c3";
const STAFF_B = "68400000-0684-4000-8000-0000000000c4";
const SERVICE_B = "68400000-0684-4000-8000-0000000000c5";

const FUNCTION = "awcms_commerce_booking_reservation_facts";
const OWNER_ROLE = "awcms_commerce_booking_reader";

const fx = createAdapterFixtures({
  tenantA: TENANT_A,
  tenantB: TENANT_B,
  staff: STAFF,
  manager: MANAGER,
  service: SERVICE,
  staffB: STAFF_B,
  serviceB: SERVICE_B,
  keyPrefix: "w684"
});
const {
  inTenant,
  newFixture,
  newSlotFixture,
  slotAt,
  book,
  pay,
  bookedAndPaid,
  dispatch,
  reservationStatus,
  orderStatus,
  policy,
  arrivedHoursAgo,
  tamperReservation
} = fx;

/**
 * A plain transaction as `role`. The tenant helper counts a refused statement as
 * an outage, which would hide the reason of the next failure. `null` leaves the
 * tenant setting out.
 */
function as<T>(
  role: Bun.SQL,
  tenantId: string | null,
  run: (tx: Bun.TransactionSQL) => Promise<T>
): Promise<T> {
  return role.begin(async (tx) => {
    if (tenantId !== null) {
      await tx`SELECT set_config('app.current_tenant_id', ${tenantId}, true)`;
    }
    return run(tx);
  }) as Promise<T>;
}

/**
 * Hands the newest event that `consumerName` takes from `aggregateId` to its
 * handler, as `role`. `occurredAt` replaces the time of the event, for a delivery
 * that is replayed long after it.
 */
async function handle(
  role: Bun.SQL,
  consumerName: string,
  aggregateId: string,
  occurredAt?: Date
): Promise<void> {
  const consumer = listDomainEventConsumers().find(
    (entry) => entry.name === consumerName
  );
  if (!consumer) throw new Error(`no consumer ${consumerName}`);
  const rows = (await getAdminSql()`
    SELECT id, event_type, event_version, aggregate_type, order_key,
           producer_module, payload, occurred_at, recorded_at
    FROM awcms_domain_events
    WHERE aggregate_id = ${aggregateId}
      AND event_type = ANY(${getAdminSql().array([...consumer.eventTypes], "text")}::text[])
    ORDER BY event_sequence DESC LIMIT 1
  `) as Record<string, unknown>[];
  const row = rows[0];
  if (!row) throw new Error(`no event for ${consumerName}`);
  const event = {
    // Fresh, so the effect marker of an earlier delivery does not skip it.
    id: crypto.randomUUID(),
    eventType: row.event_type,
    eventVersion: row.event_version,
    aggregateType: row.aggregate_type,
    aggregateId,
    orderKey: row.order_key,
    correlationId: null,
    causationId: null,
    producerModule: row.producer_module,
    payload: row.payload,
    occurredAt: occurredAt ?? row.occurred_at,
    recordedAt: row.recorded_at
  } as DomainEventForHandler;

  await as(role, TENANT_A, (tx) =>
    consumer.handler(tx, event, {
      tenantId: TENANT_A,
      correlationId: crypto.randomUUID()
    })
  );
}

const handleAsWorker = (consumerName: string, aggregateId: string) =>
  handle(getWorkerRoleSql(), consumerName, aggregateId);

type LinkRow = {
  id: string;
  reservation_id: string;
  status: string;
  supersedes_link_id: string | null;
  attention_reason: string | null;
};

async function linksOf(orderId: string): Promise<LinkRow[]> {
  return (await getAdminSql()`
    SELECT id, reservation_id, status, supersedes_link_id, attention_reason
    FROM awcms_commerce_booking_reservation_links
    WHERE order_id = ${orderId} ORDER BY created_at, id
  `) as LinkRow[];
}

async function customerOf(orderId: string): Promise<string> {
  const rows = (await getAdminSql()`
    SELECT customer_id FROM awcms_commerce_orders WHERE id = ${orderId}
  `) as { customer_id: string }[];
  return rows[0]!.customer_id;
}

/** Lets the hold lapse and runs Booking's own sweep, which publishes `expired`. */
async function lapseHold(reservationId: string): Promise<void> {
  await tamperReservation(
    reservationId,
    "hold_expires_at = clock_timestamp() - interval '2 seconds'"
  );
  await as(getWorkerRoleSql(), TENANT_A, async (tx) => {
    const outcome = await expireDueHolds(tx, TENANT_A);
    await emitReaperExpiredEvents(tx, TENANT_A, outcome, crypto.randomUUID());
  });
}

/** What a person does in Booking's own screens, around the adapter. */
const inBookingItself = {
  cancel: (reservationId: string) =>
    inTenant(async (tx) =>
      (await composedBookingPort()).cancel(tx, {
        tenantId: TENANT_A,
        reservationId,
        idempotencyKey: `cancel-${reservationId}`,
        correlationId: crypto.randomUUID(),
        actorTenantUserId: STAFF,
        reasonCode: "guest_request"
      })
    ),
  markNoShow: async (reservationId: string): Promise<void> => {
    const marked = await inTenant(async (tx) =>
      (await composedBookingPort()).markNoShow(tx, {
        tenantId: TENANT_A,
        reservationId,
        idempotencyKey: `no-show-${reservationId}`,
        correlationId: crypto.randomUUID(),
        actorTenantUserId: STAFF
      })
    );
    if (!marked.ok) throw new Error(`no-show refused: ${marked.reason}`);
  },
  reschedule: async (
    reservationId: string,
    checkInDate: string,
    checkOutDate: string
  ): Promise<string> => {
    const moved = await inTenant(async (tx) =>
      (await composedBookingPort()).reschedule(tx, {
        tenantId: TENANT_A,
        reservationId,
        stay: { checkInDate, checkOutDate },
        idempotencyKey: `move-${reservationId}`,
        correlationId: crypto.randomUUID(),
        actorTenantUserId: STAFF
      })
    );
    if (!moved.ok) throw new Error(`reschedule refused: ${moved.reason}`);
    return moved.reservationId;
  }
};

async function setFeatures(features: Record<string, boolean>): Promise<void> {
  await inTenant((tx) =>
    updateModuleSettings(
      tx,
      TENANT_A,
      "commerce",
      { features: { booking: true, campaigns: true, pos: true, ...features } },
      STAFF
    )
  );
}

/** Shoppers with a confirmed, paid booking. */
async function bookersSegment(): Promise<{ id: string; version: number }> {
  const parsed = validateCreateSegmentInput({
    name: "Booked before",
    rules: { field: "booking_count", op: "gte", value: 1 }
  });
  if (!parsed.valid) throw new Error(JSON.stringify(parsed.errors));
  const created = await inTenant((tx) =>
    createSegment(tx, TENANT_A, STAFF, parsed.value)
  );
  if (created.kind !== "created") throw new Error(created.kind);
  return { id: created.segment.id, version: created.segment.latestVersion };
}

let productOrders = 0;

/** A paid product order of `customerId`, or of a new customer who never booked. */
async function paidProductOrder(customerId?: string): Promise<string> {
  const admin = getAdminSql();
  productOrders += 1;
  let buyer = customerId;
  if (buyer === undefined) {
    const rows = (await admin`
      INSERT INTO awcms_commerce_customers (tenant_id, name, phone)
      VALUES (${TENANT_A}, 'No Booking', '+6281300006842')
      RETURNING id
    `) as { id: string }[];
    buyer = rows[0]!.id;
  }
  const order = (await admin`
    INSERT INTO awcms_commerce_orders
      (tenant_id, order_code, customer_id, status, payment_method,
       payment_status, shipping_method, subtotal, total, paid_at)
    VALUES (${TENANT_A}, ${`W684-${productOrders}`}, ${buyer}, 'paid',
      'manual_qris', 'paid', 'self_pickup', '1000000.00', '1000000.00', now())
    RETURNING id
  `) as { id: string }[];
  return order[0]!.id;
}

type Facts = Record<string, unknown>;

function readFacts(
  tx: Bun.SQL,
  tenantId: string | null,
  ids: string[] | null,
  withNights?: boolean
): Promise<Facts[]> {
  const list =
    ids === null ? tx`NULL::uuid[]` : tx`${tx.array(ids, "uuid")}::uuid[]`;
  return (
    withNights === undefined
      ? tx`SELECT * FROM awcms_commerce_booking_reservation_facts(
             ${tenantId}::uuid, ${list})`
      : tx`SELECT * FROM awcms_commerce_booking_reservation_facts(
             ${tenantId}::uuid, ${list}, ${withNights}::boolean)`
  ) as Promise<Facts[]>;
}

/** Every privilege `grantee` holds on tables and columns whose name matches. */
async function privilegesOf(
  grantee: string,
  tablePattern: string
): Promise<string[]> {
  const rows = (await getAdminSql()`
    SELECT c.relname || ' ' || x.privilege_type AS privilege
    FROM pg_class c
    CROSS JOIN LATERAL aclexplode(c.relacl) x
    WHERE x.grantee = ${grantee}::regrole AND c.relname ~ ${tablePattern}
    UNION ALL
    SELECT c.relname || ' ' || x.privilege_type || ' ('
             || string_agg(a.attname, ', ' ORDER BY a.attname) || ')'
    FROM pg_attribute a
    JOIN pg_class c ON c.oid = a.attrelid
    CROSS JOIN LATERAL aclexplode(a.attacl) x
    WHERE a.attacl IS NOT NULL AND x.grantee = ${grantee}::regrole
      AND c.relname ~ ${tablePattern}
    GROUP BY c.relname, x.privilege_type
    ORDER BY 1
  `) as { privilege: string }[];
  return rows.map((row) => row.privilege);
}

suite("booking consumers and segments as awcms_worker (Issue #684)", () => {
  beforeAll(async () => {
    await setupIntegrationDatabase();
  }, 120000);

  afterAll(async () => {
    await teardownIntegrationDatabase();
  }, 60000);

  beforeEach(async () => {
    expect(workerRoleActivated).toBe(true);
    await resetDatabase();
    await fx.seedTenant(TENANT_A, "tenant-w684-a", [
      [STAFF, "w684-staff"],
      [MANAGER, "w684-manager"],
      [SERVICE, "w684-service"]
    ]);
    await fx.seedTenant(TENANT_B, "tenant-w684-b", [
      [STAFF_B, "w684-staff-b"],
      [SERVICE_B, "w684-service-b"]
    ]);
    await fx.configureTenant(TENANT_A, STAFF, SERVICE);
    await fx.configureTenant(TENANT_B, STAFF_B, SERVICE_B);
  }, 60000);

  // ---------------------------------------------------------------------------
  describe("the seven booking consumers", () => {
    test("commerce.booking_order_paid_confirmer confirms the held reservation", async () => {
      const view = await book(await newFixture());
      await pay(view.orderId, "1000000.00");

      await handleAsWorker(
        "commerce.booking_order_paid_confirmer",
        view.orderId
      );

      expect(await reservationStatus(view.reservationId)).toBe("confirmed");
      expect((await linksOf(view.orderId))[0]!.attention_reason).toBeNull();
    });

    test("commerce.booking_order_paid_confirmer flags a payment that came after the hold lapsed", async () => {
      const view = await book(await newFixture());
      await lapseHold(view.reservationId);
      await pay(view.orderId, "1000000.00");

      await handleAsWorker(
        "commerce.booking_order_paid_confirmer",
        view.orderId
      );

      expect((await linksOf(view.orderId))[0]!.attention_reason).toBe(
        "deposit_after_expiry"
      );
    });

    test("commerce.booking_expired_order_canceller closes the unpaid order and flags the paid one", async () => {
      const unpaid = await book(await newFixture());
      const paid = await book(await newFixture());
      await lapseHold(unpaid.reservationId);
      await lapseHold(paid.reservationId);
      await pay(paid.orderId, "1000000.00");

      for (const view of [unpaid, paid]) {
        await handleAsWorker(
          "commerce.booking_expired_order_canceller",
          view.reservationId
        );
      }

      expect(await orderStatus(unpaid.orderId)).toBe("expired");
      expect(await orderStatus(paid.orderId)).toBe("paid");
      expect((await linksOf(paid.orderId))[0]!.attention_reason).toBe(
        "deposit_after_expiry"
      );
    });

    test("commerce.booking_cancelled_order_canceller cancels the unpaid order and voids its commission", async () => {
      const view = await book(await newFixture());
      const admin = getAdminSql();
      const affiliate = (await admin`
        INSERT INTO awcms_commerce_affiliates
          (tenant_id, customer_id, code, commission_rate)
        VALUES (${TENANT_A}, ${await customerOf(view.orderId)}, 'W684', 10)
        RETURNING id
      `) as { id: string }[];
      await admin`
        INSERT INTO awcms_commerce_affiliate_commissions
          (tenant_id, affiliate_id, order_id, base_amount, rate, amount)
        VALUES (${TENANT_A}, ${affiliate[0]!.id}, ${view.orderId}, 1000000, 10, 100000)
      `;
      await inBookingItself.cancel(view.reservationId);

      await handleAsWorker(
        "commerce.booking_cancelled_order_canceller",
        view.reservationId
      );

      expect(await orderStatus(view.orderId)).toBe("cancelled");
      const commissions = (await admin`
        SELECT status, voided_at IS NOT NULL AS voided
        FROM awcms_commerce_affiliate_commissions WHERE order_id = ${view.orderId}
      `) as { status: string; voided: boolean }[];
      expect(commissions).toEqual([{ status: "void", voided: true }]);
    });

    test("commerce.booking_order_cancelled_hold_releaser frees the hold of a canceled order", async () => {
      const view = await book(await newFixture());
      await inTenant((tx) =>
        updateOrderStatusByAdmin(
          tx,
          TENANT_A,
          STAFF,
          view.orderId,
          "cancelled",
          "changed my mind"
        )
      );

      await handleAsWorker(
        "commerce.booking_order_cancelled_hold_releaser",
        view.orderId
      );

      expect(await reservationStatus(view.reservationId)).toBe("cancelled");
    });

    test("commerce.booking_late_payment_flagger flags money on a dead reservation", async () => {
      const view = await book(await newFixture());
      await lapseHold(view.reservationId);
      await dispatch();
      expect(await orderStatus(view.orderId)).toBe("expired");
      const leg = await inTenant((tx) =>
        recordPaymentAllocation(tx, TENANT_A, {
          orderId: view.orderId,
          tenderType: "gateway",
          amount: "1000000.00",
          provider: "log",
          providerReference: `late-${view.orderId}`,
          source: "gateway_webhook",
          sourceKey: `late:${view.orderId}`,
          actor: { kind: "system" },
          enforceNoOverpayment: false,
          allowedOrderStatuses: null,
          release: null,
          releaseNote: ""
        })
      );
      expect(leg.kind).toBe("recorded");

      await handleAsWorker(
        "commerce.booking_late_payment_flagger",
        view.orderId
      );

      expect((await linksOf(view.orderId))[0]!.attention_reason).toBe(
        "deposit_after_expiry"
      );
    });

    test("commerce.booking_rescheduled_link_reconciler gives the order its second reference", async () => {
      const view = await bookedAndPaid(await newFixture());
      const replacement = await inBookingItself.reschedule(
        view.reservationId,
        D(20),
        D(22)
      );

      await handleAsWorker(
        "commerce.booking_rescheduled_link_reconciler",
        view.reservationId
      );

      const links = await linksOf(view.orderId);
      expect(links).toHaveLength(2);
      expect(links[0]).toMatchObject({
        reservation_id: view.reservationId,
        status: "superseded"
      });
      expect(links[1]).toMatchObject({
        reservation_id: replacement,
        status: "active",
        supersedes_link_id: links[0]!.id,
        attention_reason: "rescheduled_externally"
      });
    });

    /** Dispatches as the worker and returns the deliveries that did not arrive. */
    async function undelivered(): Promise<Record<string, unknown>[]> {
      for (let pass = 0; pass < 4; pass += 1) {
        await dispatchDomainEventsForTenant(getWorkerRoleSql(), TENANT_A, {
          limit: 200
        });
      }
      return (await getAdminSql()`
        SELECT consumer_name, last_error_message
        FROM awcms_domain_event_deliveries
        WHERE tenant_id = ${TENANT_A} AND status <> 'delivered'
      `) as Record<string, unknown>[];
    }

    test("the dispatcher delivers the events of a paid booking without a refused statement", async () => {
      const view = await book(await newFixture());
      await pay(view.orderId, "1000000.00");

      expect(await undelivered()).toEqual([]);
      expect(await reservationStatus(view.reservationId)).toBe("confirmed");
    });

    test("the dispatcher delivers the events of a canceled booking without a refused statement", async () => {
      const view = await book(await newFixture());
      await inBookingItself.cancel(view.reservationId);

      expect(await undelivered()).toEqual([]);
      expect(await orderStatus(view.orderId)).toBe("cancelled");
    });
  });

  // ---------------------------------------------------------------------------
  // The recovery that docs/deployment.md describes for the bookings of an earlier
  // release: replay what gave up, the moves first, one after the other.
  describe("deliveries that gave up before the upgrade", () => {
    /** Failed and not replayed yet, in the order of the guide. */
    async function failedDeliveries(): Promise<string[]> {
      const rows = (await getAdminSql()`
        SELECT d.id FROM awcms_domain_event_deliveries d
        WHERE d.tenant_id = ${TENANT_A} AND d.status = 'dead_letter'
          AND d.consumer_name LIKE 'commerce.booking_%'
          AND NOT EXISTS (
            SELECT 1 FROM awcms_domain_event_deliveries r
            WHERE r.tenant_id = d.tenant_id AND r.replay_of_delivery_id = d.id
          )
        ORDER BY
          d.consumer_name <> 'commerce.booking_rescheduled_link_reconciler',
          d.event_sequence
      `) as { id: string }[];
      return rows.map((row) => row.id);
    }

    test("a replay confirms the paid stay and follows the guest who moved twice", async () => {
      const moved = await bookedAndPaid(await newFixture());
      const second = await inBookingItself.reschedule(
        moved.reservationId,
        D(20),
        D(22)
      );
      const third = await inBookingItself.reschedule(second, D(30), D(32));
      const paid = await book(await newFixture());
      await pay(paid.orderId, "1000000.00");
      await getAdminSql()`
        UPDATE awcms_domain_event_deliveries
        SET status = 'dead_letter', dead_letter_at = now(),
            attempt_count = max_attempts
        WHERE tenant_id = ${TENANT_A} AND status = 'pending'
          AND consumer_name LIKE 'commerce.booking_%'
      `;
      const failed = await failedDeliveries();
      expect(failed.length).toBeGreaterThanOrEqual(3);

      for (const deliveryId of failed) {
        await inTenant((tx) =>
          replayDomainEventDelivery(
            tx,
            TENANT_A,
            STAFF,
            deliveryId,
            "Failed before the upgrade."
          )
        );
        await dispatchDomainEventsForTenant(getWorkerRoleSql(), TENANT_A, {
          limit: 200
        });
      }

      expect(await failedDeliveries()).toEqual([]);
      expect(await reservationStatus(paid.reservationId)).toBe("confirmed");
      const links = await linksOf(moved.orderId);
      expect(links.map((link) => [link.reservation_id, link.status])).toEqual([
        [moved.reservationId, "superseded"],
        [second, "superseded"],
        [third, "active"]
      ]);
      const report = await inTenant((tx) =>
        reconcileBookingOrders(tx, TENANT_A)
      );
      expect(report.items).toEqual([]);
    });
  });

  // ---------------------------------------------------------------------------
  describe("commerce.booking_no_show_decision_recorder keeps the same amount as either role", () => {
    const roles: [string, () => Bun.SQL][] = [
      ["awcms_app", getRuntimeSql],
      ["awcms_worker", getWorkerRoleSql]
    ];

    async function decisionOf(orderId: string) {
      const rows = (await getAdminSql()`
        SELECT trigger_kind, actor_kind, amount_paid, retained_amount,
               hours_before_start
        FROM awcms_commerce_booking_refund_decisions WHERE order_id = ${orderId}
      `) as Record<string, unknown>[];
      expect(rows).toHaveLength(1);
      return rows[0]!;
    }

    // Each night is judged by its own start. Three hours after arrival the fourth
    // night is 69 hours away, so the 48-hour window gives half of it back. With
    // one night assumed, the whole 2,000,000 would stay.
    for (const [role, connect] of roles) {
      test(`${role}: a stay of four nights under a per_night policy`, async () => {
        const f = await newFixture();
        await policy(f.productId, undefined, {
          basis: "per_night",
          retention: "refund_per_windows"
        });
        const view = await bookedAndPaid(f, { nights: 4 });
        await arrivedHoursAgo(view.reservationId, 3);
        await inBookingItself.markNoShow(view.reservationId);

        await handle(
          connect(),
          "commerce.booking_no_show_decision_recorder",
          view.reservationId
        );

        expect(await decisionOf(view.orderId)).toMatchObject({
          trigger_kind: "no_show",
          actor_kind: "system",
          amount_paid: "2000000.00",
          retained_amount: "1750000.00"
        });
        expect((await linksOf(view.orderId))[0]!.status).toBe("released");
      });
    }

    // The first reservation of the chain is weeks away, so the policy gives
    // everything back; judged by the replacement, nothing would come back.
    for (const [role, connect] of roles) {
      test(`${role}: a rescheduled stay is judged by the original arrival`, async () => {
        const f = await newFixture();
        await policy(f.productId, undefined, {
          retention: "refund_per_windows"
        });
        const view = await bookedAndPaid(f);
        const replacement = await inBookingItself.reschedule(
          view.reservationId,
          D(20),
          D(22)
        );
        await handle(
          connect(),
          "commerce.booking_rescheduled_link_reconciler",
          view.reservationId
        );
        await arrivedHoursAgo(replacement, 3);
        await inBookingItself.markNoShow(replacement);

        await handle(
          connect(),
          "commerce.booking_no_show_decision_recorder",
          replacement
        );

        const decision = await decisionOf(view.orderId);
        expect(decision).toMatchObject({
          amount_paid: "1000000.00",
          retained_amount: "0.00"
        });
        expect(Number(decision.hours_before_start)).toBeGreaterThan(168);
      });
    }

    // Marked three hours after arrival, handled 30 days later. By then every
    // night has passed, so the clock of the replay would keep the whole amount.
    test("a delivery replayed a month later is judged by the moment the no-show was marked", async () => {
      const f = await newFixture();
      await policy(f.productId, undefined, {
        basis: "per_night",
        retention: "refund_per_windows"
      });
      const view = await bookedAndPaid(f, { nights: 4 });
      await arrivedHoursAgo(view.reservationId, 3);
      await inBookingItself.markNoShow(view.reservationId);
      const monthInHours = 30 * 24;
      await arrivedHoursAgo(view.reservationId, monthInHours + 3);

      await handle(
        getWorkerRoleSql(),
        "commerce.booking_no_show_decision_recorder",
        view.reservationId,
        new Date(Date.now() - monthInHours * 3_600_000)
      );

      const decision = await decisionOf(view.orderId);
      expect(decision).toMatchObject({
        amount_paid: "2000000.00",
        retained_amount: "1750000.00"
      });
      expect(Number(decision.hours_before_start)).toBeGreaterThan(-24);
    });
  });

  // ---------------------------------------------------------------------------
  describe("booking segments", () => {
    test("a campaign aimed at a booking segment reaches the shoppers who booked", async () => {
      const view = await bookedAndPaid(await newFixture());
      const booker = await customerOf(view.orderId);
      const other = await customerOf(await paidProductOrder());
      for (const [customerId, email] of [
        [booker, "booker@example.test"],
        [other, "other@example.test"]
      ]) {
        await getAdminSql()`
          INSERT INTO awcms_commerce_customer_accounts
            (tenant_id, customer_id, email_normalized, history_from, status,
             marketing_consent_at)
          VALUES (${TENANT_A}, ${customerId}, ${email}, now(), 'active', now())
        `;
      }
      await setFeatures({ segments: true, campaignSegmentAudience: true });
      const segment = await bookersSegment();
      const campaign = await inTenant(async (tx) => {
        const created = await createCampaign(
          tx,
          TENANT_A,
          STAFF,
          {
            channel: "email",
            audience: { levels: [], hasAccount: null, lastOrderSince: null },
            subject: "Hello {{name}}",
            body: "Welcome back, {{name}}!"
          },
          "w684-campaign",
          { segmentId: segment.id, version: segment.version }
        );
        await tx`
          UPDATE awcms_commerce_campaigns
          SET status = 'scheduled', scheduled_at = now()
          WHERE tenant_id = ${TENANT_A} AND id = ${created.id}
        `;
        return created;
      });

      const result = await dispatchCampaignQueue(getWorkerRoleSql(), TENANT_A, {
        correlationId: "w684-dispatch"
      });

      expect(result).toMatchObject({ claimed: 1, sent: 1 });
      const recipients = (await getAdminSql()`
        SELECT customer_id FROM awcms_commerce_campaign_recipients
        WHERE campaign_id = ${campaign.id}
      `) as { customer_id: string }[];
      expect(recipients).toEqual([{ customer_id: booker }]);
    });

    test("a loyalty program restricted to a booking segment rewards the shoppers who booked", async () => {
      const view = await bookedAndPaid(await newFixture());
      const booker = await customerOf(view.orderId);
      const orders = [await paidProductOrder(booker), await paidProductOrder()];
      await setFeatures({
        segments: true,
        loyalty: true,
        loyaltySegments: true
      });
      const segment = await bookersSegment();
      await inTenant(async (tx) => {
        const draft = await createLoyaltyProgram(tx, TENANT_A, STAFF, {
          name: "Points for guests",
          earnUnitAmount: "10000.00",
          earnPointsPerUnit: 1,
          minOrderAmount: "0.00",
          maxPointsPerOrder: null,
          expiryDays: null,
          notes: null,
          eligibilitySegmentId: segment.id,
          eligibilitySegmentVersion: segment.version
        });
        const activated = await activateLoyaltyProgram(
          tx,
          TENANT_A,
          STAFF,
          draft.id,
          new Date(Date.now() - 86_400_000)
        );
        if (activated.kind !== "activated") throw new Error(activated.kind);
      });

      const earner = listDomainEventConsumers().find(
        (entry) => entry.name === "commerce.order_paid_loyalty_earner"
      )!;
      for (const orderId of orders) {
        await as(getWorkerRoleSql(), TENANT_A, (tx) =>
          earner.handler(
            tx,
            {
              id: crypto.randomUUID(),
              eventType: "awcms.commerce.order.paid",
              eventVersion: "1.0",
              aggregateType: "commerce.order",
              aggregateId: orderId,
              orderKey: `commerce.order:${orderId}`,
              eventSequence: "1",
              correlationId: null,
              causationId: null,
              producerModule: "commerce",
              payload: { orderId },
              occurredAt: new Date(),
              recordedAt: new Date()
            },
            { tenantId: TENANT_A, correlationId: crypto.randomUUID() }
          )
        );
      }

      const ledger = (await getAdminSql()`
        SELECT a.customer_id, l.kind, l.points::int AS points
        FROM awcms_commerce_loyalty_ledger l
        JOIN awcms_commerce_loyalty_accounts a ON a.id = l.account_id
        WHERE l.tenant_id = ${TENANT_A}
      `) as Record<string, unknown>[];
      expect(ledger).toEqual([
        { customer_id: booker, kind: "earn", points: 100 }
      ]);
    });
  });

  // ---------------------------------------------------------------------------
  describe("the read function (sql/1077)", () => {
    test("answers both roles with the reservation, without a trace of the customer", async () => {
      const view = await bookedAndPaid(await newFixture());
      const marker = "PERSON-684";
      await tamperReservation(
        view.reservationId,
        `external_customer_ref = '${marker}', customer_note = '${marker}'`
      );

      for (const role of [getWorkerRoleSql(), getRuntimeSql()]) {
        const rows = await as(role, TENANT_A, (tx) =>
          readFacts(tx, TENANT_A, [view.reservationId])
        );
        expect(rows).toHaveLength(1);
        expect(Object.keys(rows[0]!).sort()).toEqual([
          "ends_at",
          "external_ref",
          "external_ref_type",
          "hold_expires_at",
          "nights",
          "reservation_id",
          "reservation_no",
          "starts_at",
          "status"
        ]);
        expect(rows[0]).toMatchObject({
          reservation_id: view.reservationId,
          status: "confirmed",
          external_ref: view.orderId
        });
        expect(JSON.stringify(rows)).not.toContain(marker);
      }
    });

    test("counts the nights only when it is asked to", async () => {
      const stay = await book(await newFixture(), {
        req: { stay: { checkInDate: D(10), checkOutDate: D(14) } }
      });
      const slot = await book(await newSlotFixture(), {
        req: { startsAt: slotAt(1), stay: null }
      });
      const nights = (withNights?: boolean) =>
        as(getWorkerRoleSql(), TENANT_A, async (tx) => {
          const rows = await readFacts(
            tx,
            TENANT_A,
            [stay.reservationId, slot.reservationId],
            withNights
          );
          return Object.fromEntries(
            rows.map((row) => [row.reservation_id, row.nights])
          );
        });

      expect(await nights()).toEqual({
        [stay.reservationId]: null,
        [slot.reservationId]: null
      });
      expect(await nights(false)).toEqual(await nights());
      expect(await nights(true)).toEqual({
        [stay.reservationId]: 4,
        [slot.reservationId]: 0
      });
    });

    test("without ids it returns the reservations that an order points to now, and no other", async () => {
      const kept = await book(await newFixture());
      const moved = await bookedAndPaid(await newFixture());
      // The replacement has no link until the consumer runs.
      const replacement = await inBookingItself.reschedule(
        moved.reservationId,
        D(20),
        D(22)
      );
      const all = () =>
        as(getWorkerRoleSql(), TENANT_A, async (tx) =>
          (await readFacts(tx, TENANT_A, null))
            .map((row) => String(row.reservation_id))
            .sort()
        );

      expect(await all()).toEqual(
        [kept.reservationId, moved.reservationId].sort()
      );
      await dispatch();
      expect(await all()).toEqual([kept.reservationId, replacement].sort());
      expect(
        await as(getWorkerRoleSql(), TENANT_A, (tx) =>
          readFacts(tx, TENANT_A, [])
        )
      ).toEqual([]);
    });

    test("another tenant's reservation is not returned", async () => {
      const foreign = await book(await newFixture(TENANT_B, STAFF_B), {
        tenantId: TENANT_B,
        staffId: STAFF_B
      });

      for (const ids of [[foreign.reservationId], null]) {
        for (const role of [getWorkerRoleSql(), getRuntimeSql()]) {
          expect(
            await as(role, TENANT_A, (tx) => readFacts(tx, TENANT_A, ids, true))
          ).toEqual([]);
        }
      }
    });

    test("a reservation that belongs to no order is not returned, not even by id", async () => {
      const linked = await book(await newFixture());
      // A restore can lose the reference to the order. The link still counts.
      await tamperReservation(
        linked.reservationId,
        "external_ref_type = NULL, external_ref = NULL"
      );
      const others = (await getAdminSql()`
        INSERT INTO awcms_booking_reservations
          (tenant_id, status, starts_at, ends_at, external_ref_type, external_ref)
        SELECT ${TENANT_A}::uuid, 'confirmed', now(), now() + interval '2 days',
               v.ref_type, v.ref
        FROM (VALUES (NULL::text, NULL::text), ('front_desk', 'walk-in-7'))
          AS v (ref_type, ref)
        RETURNING id
      `) as { id: string }[];
      expect(others).toHaveLength(2);

      for (const role of [getWorkerRoleSql(), getRuntimeSql()]) {
        const rows = await as(role, TENANT_A, (tx) =>
          readFacts(tx, TENANT_A, [
            linked.reservationId,
            ...others.map((row) => row.id)
          ])
        );
        expect(rows.map((row) => row.reservation_id)).toEqual([
          linked.reservationId
        ]);
      }
    });

    test("a tenant argument that is not the session's tenant is refused", async () => {
      const foreign = await book(await newFixture(TENANT_B, STAFF_B), {
        tenantId: TENANT_B,
        staffId: STAFF_B
      });

      for (const [session, argument] of [
        [TENANT_A, TENANT_B],
        [TENANT_A, null],
        [null, TENANT_B],
        ["", TENANT_B]
      ] as const) {
        for (const role of [getWorkerRoleSql(), getRuntimeSql()]) {
          for (const ids of [[foreign.reservationId], null]) {
            const refusal = await assertRejected(
              as(role, session, (tx) => readFacts(tx, argument, ids)),
              `tenant ${argument} from a session of ${session}`
            );
            expect(String(refusal)).toContain(
              "the tenant argument must match the session tenant context"
            );
          }
        }
      }
    });

    test("the worker reaches neither the reservations nor their items, and writes only the columns its consumers write", async () => {
      const view = await bookedAndPaid(await newFixture());
      for (const statement of [
        "SELECT id FROM awcms_booking_reservations",
        "SELECT status FROM awcms_booking_reservations",
        "SELECT nights FROM awcms_booking_reservation_items",
        "UPDATE awcms_booking_reservations SET status = 'confirmed'",
        `UPDATE awcms_commerce_booking_reservation_links SET order_id = '${view.orderId}'`,
        "UPDATE awcms_commerce_booking_refund_decisions SET return_id = NULL",
        "UPDATE awcms_commerce_affiliate_commissions SET amount = 0",
        "UPDATE awcms_commerce_affiliate_commissions SET paid_at = now()"
      ]) {
        const refusal = await assertRejected(
          as(getWorkerRoleSql(), TENANT_A, (tx) => tx.unsafe(statement)),
          statement
        );
        expect(String(refusal), statement).toContain("permission denied");
      }

      expect(
        await privilegesOf(
          "awcms_worker",
          "^awcms_booking_reservation(s|_items)$"
        )
      ).toEqual([]);
      expect(
        await privilegesOf(
          "awcms_worker",
          "^awcms_commerce_(booking_reservation_links|booking_refund_decisions|affiliate_commissions)$"
        )
      ).toEqual([
        "awcms_commerce_affiliate_commissions DELETE",
        "awcms_commerce_affiliate_commissions SELECT",
        "awcms_commerce_affiliate_commissions UPDATE (status, updated_at, voided_at)",
        "awcms_commerce_booking_refund_decisions DELETE",
        "awcms_commerce_booking_refund_decisions INSERT (actor_kind, actor_tenant_user_id, amount_paid, client_key, computed_refund, final_refund, hours_before_start, order_id, policy_id, policy_source, refundable_percent, request_hash, reservation_link_id, retained_amount, source_key, tenant_id, trigger_kind)",
        "awcms_commerce_booking_refund_decisions SELECT",
        "awcms_commerce_booking_reservation_links DELETE",
        "awcms_commerce_booking_reservation_links INSERT (client_key, offering_link_id, order_id, order_item_id, request_hash, reservation_id, supersedes_link_id, tenant_id)",
        "awcms_commerce_booking_reservation_links SELECT",
        "awcms_commerce_booking_reservation_links UPDATE (attention_at, attention_reason, attention_resolved_at, status, updated_at)"
      ]);
    });

    test("its owner cannot log in, has no members, bypasses nothing and reads only the columns the function needs", async () => {
      const admin = getAdminSql();
      const role = (await admin`
        SELECT rolcanlogin, rolsuper, rolbypassrls, rolcreatedb, rolcreaterole,
               (SELECT count(*)::int FROM pg_auth_members m
                WHERE m.roleid = r.oid OR m.member = r.oid) AS memberships
        FROM pg_roles r WHERE rolname = ${OWNER_ROLE}
      `) as Record<string, unknown>[];
      expect(role).toEqual([
        {
          rolcanlogin: false,
          rolsuper: false,
          rolbypassrls: false,
          rolcreatedb: false,
          rolcreaterole: false,
          memberships: 0
        }
      ]);

      // The complete set, on every relation: a wider grant must change this pin.
      expect(await privilegesOf(OWNER_ROLE, ".")).toEqual([
        "awcms_booking_reservation_items SELECT (granularity, nights, reservation_id, tenant_id)",
        "awcms_booking_reservations SELECT (ends_at, external_ref, external_ref_type, hold_expires_at, id, reservation_no, starts_at, status, tenant_id)",
        "awcms_commerce_booking_reservation_links SELECT (deleted_at, reservation_id, status, tenant_id)"
      ]);
      expect(
        (await admin`
          SELECT polname FROM pg_policy
          WHERE ${OWNER_ROLE}::regrole = ANY(polroles)
        `) as unknown[]
      ).toHaveLength(0);

      const functions = (await admin`
        SELECT p.proname, p.prosecdef, p.provolatile::text AS volatility,
               p.proconfig::text AS config,
               (SELECT array_agg(x.grantee::regrole::text
                       ORDER BY x.grantee::regrole::text COLLATE "C")::text
                FROM aclexplode(p.proacl) x
                WHERE x.privilege_type = 'EXECUTE') AS execute
        FROM pg_proc p
        WHERE p.proowner = ${OWNER_ROLE}::regrole OR p.proname = ${FUNCTION}
      `) as Record<string, unknown>[];
      expect(functions).toEqual([
        {
          proname: FUNCTION,
          prosecdef: true,
          volatility: "s",
          config: '{"search_path=public, pg_temp"}',
          execute: `{awcms_app,${OWNER_ROLE},awcms_worker}`
        }
      ]);
    });
  });
});
