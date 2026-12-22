/**
 * Adds the entitlements that paid orders should have and do not (Issue #683).
 *
 * Two defects left such orders behind. Until `sql/1075` the paid-order consumer
 * could not add a row as `awcms_worker`, and it skipped an order that had moved
 * past `paid` before the delivery ran. Replaying dead letters does not repair
 * them all: a skipped order never left one, and the delivery list shows the
 * newest 100 whether or not they have been replayed.
 *
 * The rows come from `grantEntitlementsForPaidOrder`, which the consumer calls,
 * so the same orders qualify and every new row is audited. An entitlement that
 * an admin revoked is a row, so it is neither counted nor given again.
 */
import { withTenantOrThrow } from "../../../lib/database/tenant-context";
import {
  ENTITLING_ORDER_STATUSES,
  grantEntitlementsForPaidOrder
} from "./commerce-entitlement-directory";

const ORDERS_PER_TRANSACTION = 100;

export type EntitlementBackfillOptions = {
  /** Without it the missing rows are counted and nothing is written. */
  commit: boolean;
  /** `YYYY-MM-DD`, UTC: leaves out orders placed before that day. */
  since: string | null;
  correlationId: string;
};

export type EntitlementBackfillResult = {
  /** Orders with at least one product without an entitlement. */
  orders: number;
  /** The missing rows, one per order and product. */
  missing: number;
  granted: number;
  oldestOrderAt: Date | null;
};

type OrderRow = { id: string; created_at: Date; missing: number };

/** One transaction per page, so it can be stopped and run again. */
export async function backfillEntitlementsForTenant(
  sql: Bun.SQL,
  tenantId: string,
  { commit, since, correlationId }: EntitlementBackfillOptions
): Promise<EntitlementBackfillResult> {
  const result: EntitlementBackfillResult = {
    orders: 0,
    missing: 0,
    granted: 0,
    oldestOrderAt: null
  };
  let afterId: string | null = null;

  for (;;) {
    const page: OrderRow[] = await withTenantOrThrow(
      sql,
      tenantId,
      async (tx) => {
        const rows = (await tx`
          SELECT o.id, o.created_at, count(DISTINCT i.product_id)::int AS missing
          FROM awcms_commerce_orders o
          JOIN awcms_commerce_order_items i
            ON i.tenant_id = o.tenant_id AND i.order_id = o.id
          WHERE o.tenant_id = ${tenantId}
            AND o.status = ANY(${tx.array([...ENTITLING_ORDER_STATUSES], "text")}::text[])
            AND o.payment_status <> 'refunded'
            AND o.deleted_at IS NULL
            AND (${since}::text IS NULL
              OR o.created_at >= ${since}::timestamp AT TIME ZONE 'UTC')
            AND (${afterId}::uuid IS NULL OR o.id > ${afterId}::uuid)
            AND NOT EXISTS (
              SELECT 1 FROM awcms_commerce_entitlements e
              WHERE e.tenant_id = o.tenant_id
                AND e.source_order_id = o.id
                AND e.product_id = i.product_id
            )
          GROUP BY o.id
          ORDER BY o.id
          LIMIT ${ORDERS_PER_TRANSACTION}
        `) as OrderRow[];

        if (commit) {
          for (const { id } of rows) {
            const granted = await grantEntitlementsForPaidOrder(
              tx,
              tenantId,
              id,
              correlationId
            );

            result.granted += granted.length;
          }
        }

        return rows;
      },
      { workClass: "maintenance" }
    );

    for (const row of page) {
      result.orders += 1;
      result.missing += row.missing;
      if (!result.oldestOrderAt || row.created_at < result.oldestOrderAt) {
        result.oldestOrderAt = row.created_at;
      }
    }

    if (page.length < ORDERS_PER_TRANSACTION) return result;
    afterId = page.at(-1)!.id;
  }
}
