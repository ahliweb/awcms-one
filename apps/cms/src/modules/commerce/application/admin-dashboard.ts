/**
 * Read model behind `/admin/commerce` (Issue #171 — the commerce admin
 * dashboard re-composed on the new admin primitives, `.admin-stat-card` /
 * `.admin-status-pill` / `.admin-timeline`). Every figure here is a real
 * query over an existing `commerce` table or the existing sales-report
 * projection (Issue #117) — nothing is fabricated, and a widget with no
 * backing data (e.g. a conversion-rate stat with no funnel projection) is
 * simply not returned rather than invented.
 *
 * "Today" is the day in the store ({@link SALES_REPORT_TIME_ZONE}), by the
 * database's clock.
 */
import { normalizeMoney } from "../domain/price-calculation";
import {
  resolveSalesReportDay,
  SALES_PAID_STATES,
  SALES_REPORT_TIME_ZONE
} from "../domain/sales-report-deltas";
import {
  listSalesDaily,
  type SalesDailyRecord
} from "./sales-report-directory";
import { countPendingReviews } from "./review-directory";
import { countUnreadConversations } from "./conversation-directory";
import {
  fetchAffiliateFigures,
  isAffiliateProgramEnabled
} from "./affiliate-directory";
import { countOrdersWithOpenMoneyBackNotices } from "./money-back-notices";
import { listOrdersForAdmin, type OrderAdminSummary } from "./order-directory";
import { fetchCommerceFeatures } from "./commerce-feature-gate";

/** A product at or below this stock count is "low stock" — a plain, documented threshold, not a per-tenant setting (none exists today). */
export const LOW_STOCK_THRESHOLD = 5;

export type DashboardTodaySummary = {
  /** Placed today, whatever became of them. */
  ordersToday: number;
  /**
   * The total of the orders paid today and not canceled since: the orders and
   * the day that the sales report counts.
   */
  revenueToday: string;
};

export type DashboardActionItem = {
  kind:
    | "money_back"
    | "confirmations"
    | "reviews"
    | "inbox"
    | "affiliate_commissions";
  count: number;
  href: string;
};

export type DashboardSummary = {
  today: DashboardTodaySummary;
  lowStockCount: number;
  revenueDaily: SalesDailyRecord[];
  actionItems: DashboardActionItem[];
  recentOrders: OrderAdminSummary[];
};

async function fetchTodaySummary(
  tx: Bun.SQL,
  tenantId: string
): Promise<DashboardTodaySummary> {
  const [row] = (await tx`
    SELECT count(*) FILTER (WHERE created_at >= midnight)::int AS orders_count,
           coalesce(
             sum(total) FILTER (
               WHERE paid_at >= midnight
                 AND status = ANY(${tx.array([...SALES_PAID_STATES], "text")}::text[])
             ),
             0
           ) AS revenue
    FROM awcms_commerce_orders,
         (SELECT date_trunc('day', now(), ${SALES_REPORT_TIME_ZONE}) AS midnight) AS store
    WHERE tenant_id = ${tenantId}
      AND deleted_at IS NULL
      AND (created_at >= midnight OR paid_at >= midnight)
  `) as { orders_count: number; revenue: string }[];

  return {
    ordersToday: row!.orders_count,
    revenueToday: normalizeMoney(row!.revenue)
  };
}

async function countLowStockProducts(
  tx: Bun.SQL,
  tenantId: string
): Promise<number> {
  const rows = (await tx`
    SELECT count(*)::int AS low_stock_count
    FROM awcms_commerce_products
    WHERE tenant_id = ${tenantId}
      AND deleted_at IS NULL
      AND status = 'active'
      AND stock <= ${LOW_STOCK_THRESHOLD}
  `) as { low_stock_count: number }[];
  return rows[0] ? Number(rows[0].low_stock_count) : 0;
}

async function countPendingPaymentConfirmations(
  tx: Bun.SQL,
  tenantId: string
): Promise<number> {
  const rows = (await tx`
    SELECT count(*)::int AS pending_count
    FROM awcms_commerce_payment_confirmations pc
    JOIN awcms_commerce_orders o ON o.id = pc.order_id AND o.tenant_id = pc.tenant_id
    WHERE pc.tenant_id = ${tenantId}
      AND pc.status = 'pending'
      AND o.deleted_at IS NULL
  `) as { pending_count: number }[];
  return rows[0] ? Number(rows[0].pending_count) : 0;
}

/** Inclusive 14-day `YYYY-MM-DD` range ending today, in the days of the sales report. */
export function last14DayRange(now: Date): { from: string; to: string } {
  const start = new Date(now.getTime() - 13 * 24 * 60 * 60 * 1000);
  return { from: resolveSalesReportDay(start), to: resolveSalesReportDay(now) };
}

export type DashboardPermissions = {
  canReadReviews: boolean;
  canReadInbox: boolean;
  canReadAffiliates: boolean;
};

/**
 * Everything the dashboard renders, gathered in one transaction. `perms`
 * mirrors the `can()` checks `loadAdminScreen`'s caller already has to make
 * for the page's own sub-widgets — a "perlu tindakan" entry is omitted
 * entirely (not shown disabled) when the viewer cannot read that resource,
 * per the capability-gated-controls rule (doc 14 §13).
 */
export async function fetchDashboardSummary(
  tx: Bun.SQL,
  tenantId: string,
  perms: DashboardPermissions
): Promise<DashboardSummary> {
  const now = new Date();

  const today = await fetchTodaySummary(tx, tenantId);
  const lowStockCount = await countLowStockProducts(tx, tenantId);
  const revenueDaily = await listSalesDaily(tx, tenantId, last14DayRange(now));

  const actionItems: DashboardActionItem[] = [];

  const moneyBackOrders = await countOrdersWithOpenMoneyBackNotices(
    tx,
    tenantId
  );
  if (moneyBackOrders > 0) {
    actionItems.push({
      kind: "money_back",
      count: moneyBackOrders,
      href: "/admin/commerce-orders?moneyBack=open"
    });
  }

  const pendingConfirmations = await countPendingPaymentConfirmations(
    tx,
    tenantId
  );
  if (pendingConfirmations > 0) {
    actionItems.push({
      kind: "confirmations",
      count: pendingConfirmations,
      href: "/admin/commerce-orders"
    });
  }

  if (perms.canReadReviews) {
    const pendingReviews = await countPendingReviews(tx, tenantId);
    if (pendingReviews > 0) {
      actionItems.push({
        kind: "reviews",
        count: pendingReviews,
        href: "/admin/commerce-reviews"
      });
    }
  }

  const features = await fetchCommerceFeatures(tx, tenantId);

  if (perms.canReadInbox && features.inbox) {
    const unreadThreads = await countUnreadConversations(tx, tenantId);
    if (unreadThreads > 0) {
      actionItems.push({
        kind: "inbox",
        count: unreadThreads,
        href: "/admin/commerce-inbox"
      });
    }
  }

  if (
    perms.canReadAffiliates &&
    (await isAffiliateProgramEnabled(tx, tenantId))
  ) {
    const { pendingCommissions } = await fetchAffiliateFigures(tx, tenantId);
    if (pendingCommissions > 0) {
      actionItems.push({
        kind: "affiliate_commissions",
        count: pendingCommissions,
        href: "/admin/commerce-affiliates"
      });
    }
  }

  const recent = await listOrdersForAdmin(tx, tenantId, null);

  return {
    today,
    lowStockCount,
    revenueDaily,
    actionItems,
    recentOrders: recent.items.slice(0, 10)
  };
}
