/**
 * The answers of the store's reports beside their contract (issue #724). Every
 * report is asked three times through the real handlers: with its feature
 * switched off, with the feature on and nothing to report, and with rows.
 *
 * Reports are read from tables that a job fills; the rows are written here as
 * the existing report tests write them. The booking hold and its payment go
 * through the real handlers.
 */
import { afterAll, beforeAll, describe, expect, test } from "bun:test";
import type { APIRoute } from "astro";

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
  headers,
  paidBooking,
  putSettings,
  seedFixture,
  type Principal
} from "./booking-route-fixtures";
import { responseExample } from "../support/commerce-request-conformance";
import { assertResponseConforms } from "../support/contract-conformance";
import { resetRateLimitForTests } from "../../src/lib/security/rate-limit";
import {
  addCohortMonths,
  cohortMonthOf
} from "../../src/modules/commerce/domain/retention";
import { resolveSalesReportDay } from "../../src/modules/commerce/domain/sales-report-deltas";
import { SALES_REPORT_UNCATEGORISED_ID } from "../../src/modules/commerce/domain/sales-report-deltas";
import { PATCH as patchModuleSettings } from "../../src/pages/api/v1/tenant/modules/[moduleKey]/settings";
import { PUT as putProgram } from "../../src/pages/api/v1/commerce/stored-value/programs/[kind]";
import { POST as issueAccount } from "../../src/pages/api/v1/commerce/stored-value/accounts/index";
import * as pipeline from "../../src/pages/api/v1/reports/commerce/booking-pipeline";
import * as revenue from "../../src/pages/api/v1/reports/commerce/booking-revenue";
import * as revenueCash from "../../src/pages/api/v1/reports/commerce/booking-revenue-cash";
import * as revenueCsv from "../../src/pages/api/v1/reports/commerce/booking-revenue.csv";
import * as cashUps from "../../src/pages/api/v1/reports/commerce/operational-cash-ups";
import * as cashUpsCsv from "../../src/pages/api/v1/reports/commerce/operational-cash-ups.csv";
import * as expensesReport from "../../src/pages/api/v1/reports/commerce/operational-expenses";
import * as expensesCsv from "../../src/pages/api/v1/reports/commerce/operational-expenses.csv";
import * as loyalty from "../../src/pages/api/v1/reports/commerce/operational-loyalty";
import * as loyaltyCsv from "../../src/pages/api/v1/reports/commerce/operational-loyalty.csv";
import * as returns from "../../src/pages/api/v1/reports/commerce/operational-returns";
import * as returnsCsv from "../../src/pages/api/v1/reports/commerce/operational-returns.csv";
import * as storedDaily from "../../src/pages/api/v1/reports/commerce/operational-stored-value";
import * as storedDailyCsv from "../../src/pages/api/v1/reports/commerce/operational-stored-value.csv";
import * as tenders from "../../src/pages/api/v1/reports/commerce/operational-tenders";
import * as tendersCsv from "../../src/pages/api/v1/reports/commerce/operational-tenders.csv";
import * as balances from "../../src/pages/api/v1/reports/commerce/outstanding-balances";
import * as retention from "../../src/pages/api/v1/reports/commerce/retention";
import * as retentionCsv from "../../src/pages/api/v1/reports/commerce/retention.csv";
import * as byCategory from "../../src/pages/api/v1/reports/commerce/sales-by-category";
import * as byProduct from "../../src/pages/api/v1/reports/commerce/sales-by-product";
import * as daily from "../../src/pages/api/v1/reports/commerce/sales-daily";
import * as storedValue from "../../src/pages/api/v1/reports/commerce/stored-value";
import * as tenderMix from "../../src/pages/api/v1/reports/commerce/tender-mix";

const BASE = "/api/v1/reports/commerce";
/** The days of the seeded rows. */
const RANGE = "?from=2026-09-01&to=2026-09-30";

const OPERATIONS = {
  getReportsCommerceBookingPipeline: ["booking-pipeline", pipeline.GET],
  getReportsCommerceBookingRevenue: ["booking-revenue", revenue.GET],
  getReportsCommerceBookingRevenueCash: [
    "booking-revenue-cash",
    revenueCash.GET
  ],
  exportReportsCommerceBookingRevenueCsv: [
    "booking-revenue.csv",
    revenueCsv.GET
  ],
  getReportsCommerceOperationalCashUps: ["operational-cash-ups", cashUps.GET],
  exportReportsCommerceOperationalCashUpsCsv: [
    "operational-cash-ups.csv",
    cashUpsCsv.GET
  ],
  getReportsCommerceOperationalExpenses: [
    "operational-expenses",
    expensesReport.GET
  ],
  exportReportsCommerceOperationalExpensesCsv: [
    "operational-expenses.csv",
    expensesCsv.GET
  ],
  getReportsCommerceOperationalLoyalty: ["operational-loyalty", loyalty.GET],
  exportReportsCommerceOperationalLoyaltyCsv: [
    "operational-loyalty.csv",
    loyaltyCsv.GET
  ],
  getReportsCommerceOperationalReturns: ["operational-returns", returns.GET],
  exportReportsCommerceOperationalReturnsCsv: [
    "operational-returns.csv",
    returnsCsv.GET
  ],
  getReportsCommerceOperationalStoredValue: [
    "operational-stored-value",
    storedDaily.GET
  ],
  exportReportsCommerceOperationalStoredValueCsv: [
    "operational-stored-value.csv",
    storedDailyCsv.GET
  ],
  getReportsCommerceOperationalTenders: ["operational-tenders", tenders.GET],
  exportReportsCommerceOperationalTendersCsv: [
    "operational-tenders.csv",
    tendersCsv.GET
  ],
  getReportsCommerceOutstandingBalances: ["outstanding-balances", balances.GET],
  getReportsCommerceRetention: ["retention", retention.GET],
  exportReportsCommerceRetentionCsv: ["retention.csv", retentionCsv.GET],
  getReportsCommerceSalesByCategory: ["sales-by-category", byCategory.GET],
  getReportsCommerceSalesByProduct: ["sales-by-product", byProduct.GET],
  getReportsCommerceSalesDaily: ["sales-daily", daily.GET],
  getCommerceStoredValueReport: ["stored-value", storedValue.GET],
  getReportsCommerceTenderMix: ["tender-mix", tenderMix.GET]
} satisfies Record<string, [string, APIRoute]>;

type OperationId = keyof typeof OPERATIONS;

let ready = false;
let owner: Principal;

const answered = new Set<OperationId>();
let mismatches: string[] = [];

/** Calls the real handler and holds its answer to the contract. */
async function call(
  operationId: OperationId,
  query = "",
  status = 200
): Promise<any> {
  const [name, handler] = OPERATIONS[operationId];
  const route = `${BASE}/${name}`;
  resetRateLimitForTests();
  const result = await invoke<any>(handler as APIRoute, {
    method: "GET",
    path: `${route}${query}`,
    headers: headers(owner)
  });
  expect({
    operationId,
    status: result.status,
    error: result.status === status ? undefined : result.body
  }).toEqual({ operationId, status, error: undefined });
  try {
    if (typeof result.body === "string") {
      const example = responseExample("get", route, "text/csv");
      expect(example.split("\n")[0]).toBe(result.body.split("\n")[0]);
    } else {
      assertResponseConforms("GET", route, {
        status: result.status,
        body: result.body
      });
    }
  } catch (error) {
    mismatches.push(`${operationId} ${status}: ${(error as Error).message}`);
  }
  if (status === 200) answered.add(operationId);
  return typeof result.body === "string" ? result.body : result.body.data;
}

/** Every mismatch of one test at once, not only the first. */
function expectNoMismatch(): void {
  const found = mismatches;
  mismatches = [];
  expect(found).toEqual([]);
}

const ALL = Object.keys(OPERATIONS) as OperationId[];
const isCsv = (id: OperationId) => OPERATIONS[id][0].endsWith(".csv");

async function setFeatures(on: boolean): Promise<void> {
  resetRateLimitForTests();
  const result = await invoke(patchModuleSettings, {
    method: "PATCH",
    path: "/api/v1/tenant/modules/commerce/settings",
    headers: headers(owner),
    params: { moduleKey: "commerce" },
    body: {
      features: {
        pos: true,
        register: on,
        expenses: on,
        loyalty: on,
        storedValue: on,
        returns: on,
        retention: on,
        booking: on
      }
    }
  });
  expect(result.status).toBe(200);
}

const dayAgo = (n: number) =>
  resolveSalesReportDay(new Date(Date.now() - n * 86_400_000));

async function seedOperationalRows(): Promise<void> {
  const admin = getHandlerAdminSql();
  const tenantId = owner.tenantId;
  const register = (await admin`
    INSERT INTO awcms_commerce_registers (tenant_id, code, name)
    VALUES (${tenantId}, 'KASIR-1', 'Kasir depan')
    RETURNING id
  `) as { id: string }[];
  const till = register[0]!.id;
  // The all-zero id stands for "no register" (a payment of the online store).
  const none = "00000000-0000-0000-0000-000000000000";
  for (const registerId of [till, none]) {
    await admin`
      INSERT INTO awcms_commerce_report_tender_daily
        (tenant_id, day, register_id, tender_type, payment_count, payments,
         reversal_count, reversals)
      VALUES (${tenantId}, '2026-09-10', ${registerId}, 'cash', 2, 250000, 1, 300000)
    `;
    await admin`
      INSERT INTO awcms_commerce_report_returns_daily
        (tenant_id, day, register_id, section, bucket, detail, entry_count,
         units, amount)
      VALUES (${tenantId}, '2026-09-10', ${registerId}, 'refund', 'cash',
        'original_tender', 1, 0, 25000)
    `;
  }
  await admin`
    INSERT INTO awcms_commerce_report_cash_up_tenders
      (tenant_id, session_id, tender_type, register_id, cashier_tenant_user_id,
       day, line_count, expected, counted)
    VALUES (${tenantId}, gen_random_uuid(), 'cash', ${till}, ${owner.tenantUserId},
      '2026-09-10', 1, 500000, 450000)
  `;
  await admin`
    INSERT INTO awcms_commerce_report_expense_daily
      (tenant_id, day, category_id, tender_type, category_name, posted_count,
       posted, reversed_count, reversed)
    VALUES (${tenantId}, '2026-09-10', gen_random_uuid(), 'cash',
      'Perlengkapan', 1, 25000, 1, 40000)
  `;
  await admin`
    INSERT INTO awcms_commerce_report_loyalty_daily
      (tenant_id, day, bucket, entries, points)
    VALUES (${tenantId}, '2026-09-10', 'redeem', 1, -20)
  `;
  await admin`
    INSERT INTO awcms_commerce_report_stored_value_daily
      (tenant_id, day, account_kind, bucket, entries, amount)
    VALUES (${tenantId}, '2026-09-10', 'gift_card', 'redeem', 1, -50000)
  `;
  await admin`
    INSERT INTO awcms_commerce_sales_daily
      (tenant_id, day, orders_paid, gross, discount, shipping, net)
    VALUES (${tenantId}, '2026-09-10', 3, 375000, 25000, 15000, 365000)
  `;
  await admin`
    INSERT INTO awcms_commerce_sales_by_product
      (tenant_id, day, product_id, product_name, qty, gross)
    VALUES (${tenantId}, '2026-09-10', gen_random_uuid(), 'Kaos polos', 3, 375000)
  `;
  for (const categoryId of [
    SALES_REPORT_UNCATEGORISED_ID,
    crypto.randomUUID()
  ]) {
    await admin`
      INSERT INTO awcms_commerce_sales_by_category
        (tenant_id, day, category_id, category_name, qty, gross)
      VALUES (${tenantId}, '2026-09-10', ${categoryId}, 'Pakaian', 3, 375000)
    `;
  }
}

/** One paid booking order in the revenue projection, on a day that was restated. */
async function seedRevenueRows(): Promise<void> {
  const admin = getHandlerAdminSql();
  for (const offset of [2, 3]) {
    await admin`
      INSERT INTO awcms_commerce_report_booking_orders
        (tenant_id, order_id, paid_day, source_kind, stays, no_shows,
         no_show_retained, gross, discount, shipping, insurance, tax, total,
         paid_in, paid_back, uncollected, outstanding, closed, goods_uncollected)
      VALUES (${owner.tenantId}, gen_random_uuid(), ${dayAgo(offset)}::date,
        'reservation', 1, 0, 0, 1000000, 100000, 0, 0, 0, 900000, 900000, 0, 0,
        0, false, 0)
    `;
  }
  await admin`
    INSERT INTO awcms_commerce_report_booking_restated (tenant_id, day, restated_at)
    VALUES (${owner.tenantId}, ${dayAgo(2)}::date, now())
  `;
}

/** A cohort large enough for a rate, and one too small for it that was restated. */
async function seedCohorts(): Promise<void> {
  const admin = getHandlerAdminSql();
  const month = (back: number) =>
    addCohortMonths(cohortMonthOf(new Date()), -back);
  const first = new Date(Date.now() - 120 * 24 * 3_600_000);
  for (let i = 0; i < 23; i += 1) {
    const small = i === 22;
    const customer = (await admin`
      INSERT INTO awcms_commerce_customers (tenant_id, name, phone)
      VALUES (${owner.tenantId}, ${`Pelanggan ${i}`},
        ${`+6281300${String(i).padStart(6, "0")}`})
      RETURNING id
    `) as { id: string }[];
    await admin`
      INSERT INTO awcms_commerce_report_retention_customers
        (tenant_id, customer_id, cohort_month, first_event_at, second_event_at,
         qualifying_order_count)
      VALUES (${owner.tenantId}, ${customer[0]!.id},
        ${month(small ? 5 : 4)}::date, ${first},
        ${i < 11 ? new Date(first.getTime() + 20 * 24 * 3_600_000) : null},
        ${i < 11 ? 2 : 1})
    `;
  }
  await admin`
    INSERT INTO awcms_commerce_report_retention_restated
      (tenant_id, cohort_month, restated_at)
    VALUES (${owner.tenantId}, ${month(5)}::date, now())
  `;
}

const suite = integrationEnabled ? describe : describe.skip;

suite("the report answers follow the contract (issue #724)", () => {
  beforeAll(async () => {
    ready = await ensureHandlerDatabaseReady();
    if (!ready) return;
    await resetHandlerDatabase();
    owner = await bootstrapOwner();
  });

  afterAll(async () => {
    await teardownHandlerDatabase();
  });

  test("every feature off: a report says so, the stored value report refuses", async () => {
    if (!ready) return;
    for (const operationId of ALL) {
      const data = await call(
        operationId,
        "",
        operationId === "getCommerceStoredValueReport" ? 409 : 200
      );
      if (
        !isCsv(operationId) &&
        /Operational|BookingRevenue|BookingPipeline|Retention/.test(
          operationId
        ) &&
        // Payments exist in every store: no feature switches this one off.
        !operationId.includes("Tenders")
      ) {
        expect({ operationId, enabled: data.enabled }).toEqual({
          operationId,
          enabled: false
        });
      }
    }
    expectNoMismatch();
  });

  test("every feature on and nothing to report", async () => {
    if (!ready) return;
    await setFeatures(true);
    for (const operationId of ALL) await call(operationId);
    const revenueData = await call("getReportsCommerceBookingRevenue");
    expect(revenueData.days).toEqual([]);
    expect(revenueData.totals.noShowRatePercent).toBeNull();
    const holds = await call("getReportsCommerceBookingPipeline");
    expect(holds.pipeline).toMatchObject({
      holds: 0,
      oldestHoldAgeSeconds: null,
      nextExpiryAt: null
    });
    expectNoMismatch();
  });

  test("reports with rows", async () => {
    if (!ready) return;
    await seedOperationalRows();
    await seedRevenueRows();
    await seedCohorts();

    for (const operationId of ALL) {
      if (/Operational|Sales/.test(operationId)) {
        const data = await call(operationId, RANGE);
        if (isCsv(operationId)) {
          expect({ operationId, rows: data.split("\n").length > 2 }).toEqual({
            operationId,
            rows: true
          });
        } else {
          expect({ operationId, rows: data.items.length > 0 }).toEqual({
            operationId,
            rows: true
          });
        }
      }
    }
    const tills = (await call("getReportsCommerceOperationalTenders", RANGE))
      .items;
    expect(tills.map((row: any) => row.registerId === null).sort()).toEqual([
      false,
      true
    ]);
    expect(tills[0].net).toBe("-50000.00");
    const categories = (await call("getReportsCommerceSalesByCategory", RANGE))
      .items;
    expect(categories.some((row: any) => row.categoryId === null)).toBe(true);

    const revenueData = await call("getReportsCommerceBookingRevenue");
    expect(
      revenueData.days.map((row: any) => row.restatedAt === null).sort()
    ).toEqual([false, true]);
    expect(revenueData.totals.discountRatePercent).not.toBeNull();
    const revenueFile = await call("exportReportsCommerceBookingRevenueCsv");
    expect(revenueFile.split("\n").length).toBeGreaterThan(3);

    const cohorts = (await call("getReportsCommerceRetention")).cohorts;
    expect(
      cohorts.filter((row: any) => row.ratePercent !== null).length
    ).toBeGreaterThan(0);
    expect(
      cohorts.filter((row: any) => row.restatedAt !== null).length
    ).toBeGreaterThan(0);
    const cohortFile = await call("exportReportsCommerceRetentionCsv");
    expect(cohortFile.split("\n").length).toBeGreaterThan(2);
    expectNoMismatch();
  });

  test("a hold, its payment, a refund and the stored value", async () => {
    if (!ready) return;
    resetRateLimitForTests();
    expect(
      (
        await putSettings(owner, {
          bookingServiceTenantUserId: owner.tenantUserId
        })
      ).status
    ).toBe(200);
    const fixture = await seedFixture(owner);
    const held = await paidBooking(owner, fixture, "0");

    const holds = await call("getReportsCommerceBookingPipeline");
    expect(holds.pipeline.holds).toBe(1);
    expect(holds.pipeline.oldestHoldAgeSeconds).not.toBeNull();
    expect(holds.pipeline.nextExpiryAt).not.toBeNull();
    const owed = await call("getReportsCommerceOutstandingBalances");
    expect(owed.items.map((row: any) => row.orderId)).toContain(held.orderId);
    expect(owed.truncated).toBe(false);
    await call(
      "getReportsCommerceOutstandingBalances",
      "?channel=storefront&limit=1"
    );
    await call("getReportsCommerceOutstandingBalances", "?channel=pos");

    const paid = await paidBooking(owner, fixture, "1000000.00", {
      stay: { checkInDate: "2027-09-01", checkOutDate: "2027-09-03" }
    });
    const admin = getHandlerAdminSql();
    await admin`
      INSERT INTO awcms_commerce_payment_allocations
        (tenant_id, order_id, kind, reverses_allocation_id, tender_type, amount,
         source, source_key, actor_kind, settled_at)
      SELECT tenant_id, order_id, 'reversal', id, tender_type, 100000, 'admin',
             ${crypto.randomUUID()}, 'system', now()
      FROM awcms_commerce_payment_allocations
      WHERE order_id = ${paid.orderId}
    `;
    const cash = await call("getReportsCommerceBookingRevenueCash");
    expect(cash.days).toHaveLength(1);
    const mix = await call("getReportsCommerceTenderMix");
    expect(mix.items.length).toBeGreaterThan(0);

    resetRateLimitForTests();
    const program = await invoke(putProgram, {
      method: "PUT",
      path: "/api/v1/commerce/stored-value/programs/gift_card",
      headers: headers(owner),
      params: { kind: "gift_card" },
      body: { enabled: true, allowRefundToAccount: true }
    });
    expect(program.status).toBe(200);
    const issued = await invoke(issueAccount, {
      method: "POST",
      path: "/api/v1/commerce/stored-value/accounts",
      headers: headers(owner, { "idempotency-key": crypto.randomUUID() }),
      body: { kind: "gift_card", amount: "100000.00" }
    });
    expect(issued.status).toBe(201);
    const stored = await call("getCommerceStoredValueReport");
    expect(stored.totals.issued).toBe("100000.00");
    expectNoMismatch();
  });

  test("a query that is refused", async () => {
    if (!ready) return;
    for (const operationId of ALL) {
      const name = OPERATIONS[operationId][0];
      if (name === "booking-pipeline") continue;
      const query = name.startsWith("retention")
        ? "?months=37"
        : name === "outstanding-balances"
          ? "?limit=501"
          : "?from=2026-02-30";
      await call(operationId, query, 400);
    }
    await call(
      "getReportsCommerceOutstandingBalances",
      "?channel=counter",
      400
    );
    await call("getReportsCommerceSalesByProduct", "?limit=201", 400);
    await call(
      "getReportsCommerceSalesDaily",
      "?from=2025-01-01&to=2026-01-02",
      400
    );
    expectNoMismatch();
  });

  test("every report answered", () => {
    if (!ready) return;
    expect<string[]>([...answered].sort()).toEqual([...ALL].sort());
    expect(answered.size).toBe(24);
  });
});
