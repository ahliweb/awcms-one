/**
 * The figures of the store's dashboard (issue #647): today is the day in the
 * store, revenue is what was paid, and a count covers the whole shop and not one
 * page of a list.
 *
 * The rows are written in the transaction that reads them, where `now()` stands
 * still, and lie one second around the store's midnight. So the tests hold at
 * any hour.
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
import {
  fetchDashboardSummary,
  type DashboardPermissions,
  type DashboardSummary
} from "../../src/modules/commerce/application/admin-dashboard";
import {
  getAdminSql,
  getRuntimeSql,
  integrationEnabled,
  resetDatabase,
  setupIntegrationDatabase,
  teardownIntegrationDatabase
} from "./harness";

const suite = integrationEnabled ? describe : describe.skip;

const SHOP = "11111111-1111-1111-1111-111111111111";
const MANAGER: DashboardPermissions = {
  canReadReviews: true,
  canReadInbox: true,
  canReadAffiliates: true
};

const dashboardAfter = (
  seed: (tx: Bun.TransactionSQL, customerId: string) => Promise<void>,
  viewer = MANAGER
): Promise<DashboardSummary> =>
  withTenantOrThrow(getRuntimeSql(), SHOP, async (tx) => {
    const [customer] = (await tx`
      INSERT INTO awcms_commerce_customers (tenant_id, name, phone)
      VALUES (${SHOP}, 'Budi', '+6281200000001')
      RETURNING id
    `) as { id: string }[];
    await seed(tx, customer!.id);
    return fetchDashboardSummary(tx, SHOP, viewer);
  });

suite("the figures of the store's dashboard", () => {
  beforeAll(setupIntegrationDatabase);
  afterAll(teardownIntegrationDatabase);

  beforeEach(async () => {
    await resetDatabase();
    await getAdminSql()`
      INSERT INTO awcms_tenants
        (id, tenant_code, tenant_name, legal_name, status, default_locale, default_theme)
      VALUES (${SHOP}, 'shop', 'Shop', 'Shop', 'active', 'en', 'light')
    `;
  });

  test("today begins at midnight in the store, and revenue is what was paid since", async () => {
    const BEFORE = "-1 second";
    const TODAY = "1 second";

    const { today } = await dashboardAfter(async (tx, customerId) => {
      const order = (
        code: string,
        status: string,
        total: string,
        placed: string,
        paid: string | null,
        deleted: string | null = null
      ) => tx`
        INSERT INTO awcms_commerce_orders
          (tenant_id, order_code, customer_id, status, payment_method,
           shipping_method, subtotal, total, created_at, paid_at, deleted_at)
        SELECT ${SHOP}, ${code}, ${customerId}, ${status}, 'manual_qris',
               'self_pickup', ${total}::numeric, ${total}::numeric,
               midnight + ${placed}::interval, midnight + ${paid}::interval,
               midnight + ${deleted}::interval
        FROM (SELECT date_trunc('day', now(), 'Asia/Jakarta') AS midnight) AS store
      `;
      await order("PAID", "processing", "50000.00", TODAY, TODAY);
      await order("UNPAID", "pending_payment", "7000.00", TODAY, null);
      await order("CANCELED", "cancelled", "11000.00", TODAY, TODAY);
      await order("PAID-LATER", "completed", "20000.00", BEFORE, TODAY);
      await order("YESTERDAY", "paid", "90000.00", BEFORE, BEFORE);
      await order("DELETED", "paid", "400.00", TODAY, TODAY, TODAY);
    });

    expect(today).toEqual({ ordersToday: 3, revenueToday: "70000.00" });
  }, 30000);

  test("what needs attention is counted over the whole shop", async () => {
    const seed = async (tx: Bun.TransactionSQL, customerId: string) => {
      await tx`
        INSERT INTO awcms_commerce_store_settings
          (tenant_id, affiliate_commission_rate)
        VALUES (${SHOP}, '10.00')
      `;
      const [account] = (await tx`
        INSERT INTO awcms_commerce_customer_accounts
          (tenant_id, customer_id, email_normalized, history_from)
        VALUES (${SHOP}, ${customerId}, 'budi@example.test', now())
        RETURNING id
      `) as { id: string }[];
      const [affiliate] = (await tx`
        INSERT INTO awcms_commerce_affiliates
          (tenant_id, customer_id, code, commission_rate)
        VALUES (${SHOP}, ${customerId}, 'BUDI', '10.00')
        RETURNING id
      `) as { id: string }[];
      const [product] = (await tx`
        INSERT INTO awcms_commerce_products
          (tenant_id, sku, name, slug, price, stock)
        VALUES (${SHOP}, 'SKU-1', 'Kopi', 'kopi', '10000.00', 100)
        RETURNING id
      `) as { id: string }[];

      // Two rows more than count: number 152 is dealt with, 153 is deleted.
      await tx`
        INSERT INTO awcms_commerce_orders
          (tenant_id, order_code, customer_id, status, payment_method,
           shipping_method, subtotal, total, created_at)
        SELECT ${SHOP}, 'OLD-' || n, ${customerId}, 'completed', 'manual_qris',
               'self_pickup', 10000, 10000, now() - interval '30 days'
        FROM generate_series(1, 153) AS n
      `;
      await tx`
        INSERT INTO awcms_commerce_reviews
          (tenant_id, product_id, customer_id, order_id, rating, body, status, deleted_at)
        SELECT ${SHOP}, ${product!.id}, ${customerId}, id, 5, 'Enak',
               CASE order_code WHEN 'OLD-152' THEN 'published' ELSE 'pending' END,
               CASE order_code WHEN 'OLD-153' THEN now() END
        FROM awcms_commerce_orders
      `;
      await tx`
        INSERT INTO awcms_commerce_affiliate_commissions
          (tenant_id, affiliate_id, order_id, base_amount, rate, amount, status)
        SELECT ${SHOP}, ${affiliate!.id}, id, 10000, 10, 1000,
               CASE order_code
                 WHEN 'OLD-152' THEN 'approved'
                 WHEN 'OLD-153' THEN 'void'
                 ELSE 'pending'
               END
        FROM awcms_commerce_orders
      `;
      await tx`
        INSERT INTO awcms_commerce_conversations
          (tenant_id, account_id, subject, unread_for_store, deleted_at)
        SELECT ${SHOP}, ${account!.id}, 'Question ' || n, n <> 152,
               CASE n WHEN 153 THEN now() END
        FROM generate_series(1, 153) AS n
      `;
    };

    const { actionItems } = await dashboardAfter(seed);

    expect(actionItems).toEqual([
      { kind: "reviews", count: 151, href: "/admin/commerce-reviews" },
      { kind: "inbox", count: 151, href: "/admin/commerce-inbox" },
      {
        kind: "affiliate_commissions",
        count: 151,
        href: "/admin/commerce-affiliates"
      }
    ]);
  }, 30000);

  test("a viewer sees no count of what they may not read", async () => {
    const { actionItems, today } = await dashboardAfter(async () => {}, {
      canReadReviews: false,
      canReadInbox: false,
      canReadAffiliates: false
    });

    expect(actionItems).toEqual([]);
    expect(today).toEqual({ ordersToday: 0, revenueToday: "0.00" });
  }, 30000);
});
