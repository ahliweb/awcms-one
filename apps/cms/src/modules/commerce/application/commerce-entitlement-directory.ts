/**
 * Commerce entitlement directory — Issue #267 (IRMbyDUS), depends on #266.
 *
 * NOT `identity-access`'s entitlement layer (`domain/entitlement.ts`) — see
 * that file's and `sql/936`'s headers for the disambiguation. This module
 * answers "did this customer buy access to this product" and grants a row per
 * (order, product) when an order is paid in full.
 *
 * Access is worked out on every read from the row AND its order (ADR-0069):
 * a cancellation or a full refund closes it without anything being written
 * here, so no job or event has to run first. The stored status changes only
 * when an administrator revokes the row, and that is final.
 */
import {
  encodeKeysetCursor,
  keysetCursorCreatedAtSql,
  type KeysetCursor
} from "../../_shared/keyset-pagination";
import { recordAuditEvent } from "../../logging/application/audit-log";
import type { CommerceEntitlement } from "../domain/commerce-entitlement";

const AUDIT_MODULE_KEY = "commerce";
const AUDIT_RESOURCE_TYPE = "commerce_entitlement";

/**
 * Every status after payment that is not a cancellation, the loyalty earner's
 * own set. A delivery can arrive after the order has moved on: the dispatcher
 * runs once a minute, and a replayed dead letter can be weeks old.
 */
const LIVE_ORDER_SQL = `(
  o.status IN ('paid', 'processing', 'shipped', 'completed')
  AND o.deleted_at IS NULL
)`;

/**
 * Whether the order `o` gives access to what was bought in it (ADR-0069): the
 * money held for it reached the total and has not gone back to nothing since.
 * A deposit opens nothing, a partial refund closes nothing, and after a full
 * refund only the full price opens it again.
 *
 * The cached payment status settles most orders. A release at the deposit first
 * stamps it `paid`, and the ledger write that caused the release corrects it
 * before the transaction ends. It reads the same before the last payment as
 * after a partial refund, and only then the ledger is read, in the order that
 * `deriveSettledAt` uses.
 */
export const ORDER_GIVES_ACCESS_SQL = `(
  ${LIVE_ORDER_SQL}
  AND (
    o.payment_status = 'paid'
    OR (
      o.payment_status IN ('dp_paid', 'partially_paid')
      AND (
        SELECT max(n) FILTER (WHERE held >= o.total)
          > COALESCE(max(n) FILTER (WHERE held <= 0), 0)
        FROM (
          SELECT
            row_number() OVER ledger AS n,
            sum(CASE a.kind WHEN 'payment' THEN a.amount ELSE -a.amount END)
              OVER ledger AS held
          FROM awcms_commerce_payment_allocations a
          WHERE a.tenant_id = o.tenant_id
            AND a.order_id = o.id
            AND a.status = 'succeeded'
          WINDOW ledger AS (ORDER BY a.settled_at, a.entry_seq)
        ) AS balance
      )
    )
  )
)`;

/**
 * The rows with what they give now. `access.status` is NULL while money is
 * still owed, which the lists leave out: an order has no row before it is paid
 * in full, except one that an earlier release gave at the deposit.
 * `access.revoked_at` is when it closed.
 */
const ENTITLEMENT_ACCESS_SQL = `awcms_commerce_entitlements e
  JOIN awcms_commerce_orders o
    ON o.tenant_id = e.tenant_id AND o.id = e.source_order_id
  CROSS JOIN LATERAL (
    SELECT
      CASE
        WHEN e.status = 'revoked'
          OR NOT ${LIVE_ORDER_SQL}
          OR o.payment_status = 'refunded' THEN 'revoked'
        WHEN ${ORDER_GIVES_ACCESS_SQL} THEN 'active'
      END AS status,
      LEAST(
        e.revoked_at,
        o.cancelled_at,
        o.deleted_at,
        CASE WHEN o.payment_status = 'refunded' THEN (
          SELECT max(a.settled_at)
          FROM awcms_commerce_payment_allocations a
          WHERE a.tenant_id = o.tenant_id
            AND a.order_id = o.id
            AND a.kind = 'reversal'
        ) END
      ) AS revoked_at
  ) AS access`;

const ENTITLEMENT_ACCESS_COLUMNS_SQL = `e.id, e.owner_customer_id, e.product_id,
  e.source_order_id, access.status, e.granted_at, access.revoked_at,
  e.created_at, e.updated_at`;

export const ENTITLEMENT_LIST_DEFAULT_LIMIT = 20;
export const ENTITLEMENT_LIST_MAX_LIMIT = 50;

type EntitlementRow = {
  id: string;
  owner_customer_id: string;
  product_id: string;
  source_order_id: string;
  status: string;
  granted_at: string;
  revoked_at: string | null;
  created_at: string;
  updated_at: string;
};

function toCommerceEntitlement(row: EntitlementRow): CommerceEntitlement {
  return {
    id: row.id,
    ownerCustomerId: row.owner_customer_id,
    productId: row.product_id,
    sourceOrderId: row.source_order_id,
    status: row.status as CommerceEntitlement["status"],
    grantedAt: row.granted_at,
    revokedAt: row.revoked_at,
    createdAt: row.created_at,
    updatedAt: row.updated_at
  };
}

/**
 * Grants one entitlement per DISTINCT product on an order that is paid in full
 * — called from the `commerce.order_paid_entitlement_grantor` consumer
 * (declared in `commerce/module.ts` `domainEventConsumers`, ADR-0134), itself
 * wrapped in `applyConsumerEffectOnce` by the runtime registry (the
 * per-(consumer, event) idempotency marker). This function ADDITIONALLY
 * inserts with `ON CONFLICT (tenant_id, source_order_id, product_id) DO
 * NOTHING` — the row-level idempotency guard `sql/936`'s header documents —
 * so calling it twice for the same order (redelivery, replay, or a second
 * caller) still yields exactly one row per (order, product).
 *
 * Reads `awcms_commerce_orders`/`awcms_commerce_order_items` directly (both
 * tables this same module owns) rather than trusting the event payload,
 * which carries only `{ orderId, orderCode, from, to }`
 * (`order-directory.ts`'s `transitionOrderStatus`) — no customer or line
 * item data. Silently does nothing (returns an empty array) if the order is
 * not found or gives no access by the time the delivery runs
 * ({@link ORDER_GIVES_ACCESS_SQL}): `order.paid` of a deposit order comes at
 * the deposit, and `order.settled` says that the rest was paid. An order that
 * fulfillment has already moved past `paid` still grants (Issue #683).
 *
 * Every row actually inserted (i.e. not skipped by the conflict guard) gets
 * its own `entitlement.granted` audit event — one per product, not one per
 * order, so an auditor reading the trail sees exactly which products were
 * granted access rather than an order id they would have to re-expand.
 */
export async function grantEntitlementsForPaidOrder(
  tx: Bun.SQL,
  tenantId: string,
  orderId: string,
  correlationId?: string
): Promise<CommerceEntitlement[]> {
  const orderRows = (await tx`
    SELECT o.customer_id
    FROM awcms_commerce_orders o
    WHERE o.tenant_id = ${tenantId} AND o.id = ${orderId}
      AND ${tx.unsafe(ORDER_GIVES_ACCESS_SQL)}
  `) as { customer_id: string }[];

  const order = orderRows[0];
  if (!order) return [];

  const itemRows = (await tx`
    SELECT DISTINCT product_id
    FROM awcms_commerce_order_items
    WHERE tenant_id = ${tenantId} AND order_id = ${orderId}
  `) as { product_id: string }[];

  const granted: CommerceEntitlement[] = [];

  for (const item of itemRows) {
    const inserted = (await tx`
      INSERT INTO awcms_commerce_entitlements
        (tenant_id, owner_customer_id, product_id, source_order_id, status)
      VALUES
        (${tenantId}, ${order.customer_id}, ${item.product_id}, ${orderId}, 'active')
      ON CONFLICT (tenant_id, source_order_id, product_id) DO NOTHING
      RETURNING id, owner_customer_id, product_id, source_order_id, status,
        granted_at, revoked_at, created_at, updated_at
    `) as EntitlementRow[];

    const row = inserted[0];
    if (!row) continue;

    const entitlement = toCommerceEntitlement(row);
    granted.push(entitlement);

    await recordAuditEvent(tx, {
      tenantId,
      moduleKey: AUDIT_MODULE_KEY,
      action: "commerce.entitlement.granted",
      resourceType: AUDIT_RESOURCE_TYPE,
      resourceId: entitlement.id,
      message: `Entitlement granted to customer ${entitlement.ownerCustomerId} for product ${entitlement.productId} (order ${orderId}).`,
      attributes: {
        ownerCustomerId: entitlement.ownerCustomerId,
        productId: entitlement.productId,
        sourceOrderId: orderId
      },
      correlationId
    });
  }

  return granted;
}

/**
 * The one query this whole module exists to answer, read live on every call
 * (no cache, no memoisation) so a revoke, a cancellation or a refund is
 * reflected on the very next check. Returns the active row itself (not just a
 * boolean) so a caller that needs the grant/order provenance does not need a
 * second query.
 */
export async function verifyEntitlement(
  tx: Bun.SQL,
  tenantId: string,
  ownerCustomerId: string,
  productId: string
): Promise<CommerceEntitlement | null> {
  // `e.status` is part of `access.status`; the partial index needs to see it.
  const rows = (await tx`
    SELECT ${tx.unsafe(ENTITLEMENT_ACCESS_COLUMNS_SQL)}
    FROM ${tx.unsafe(ENTITLEMENT_ACCESS_SQL)}
    WHERE e.tenant_id = ${tenantId}
      AND e.owner_customer_id = ${ownerCustomerId}
      AND e.product_id = ${productId}
      AND e.status = 'active'
      AND access.status = 'active'
    ORDER BY e.granted_at DESC
    LIMIT 1
  `) as EntitlementRow[];

  const row = rows[0];
  return row ? toCommerceEntitlement(row) : null;
}

export type EntitlementListPage = {
  items: CommerceEntitlement[];
  nextCursor: string | null;
};

/**
 * "My entitlements" — `ownerCustomerId` MUST come from the caller's own
 * verified bearer session (`requireCustomerSession`), never from request
 * input; see `sql/936`'s header on why owner-scoping is enforced here and
 * not by a second RLS policy.
 */
export async function listEntitlementsForCustomer(
  tx: Bun.SQL,
  tenantId: string,
  ownerCustomerId: string,
  cursor: KeysetCursor | null,
  limit: number = ENTITLEMENT_LIST_DEFAULT_LIMIT
): Promise<EntitlementListPage> {
  const boundedLimit = Math.min(
    Math.max(1, Math.trunc(limit)),
    ENTITLEMENT_LIST_MAX_LIMIT
  );
  const cursorCreatedAt = cursor?.createdAt ?? null;
  const cursorId = cursor?.id ?? null;

  const rows = (await tx`
    SELECT ${tx.unsafe(ENTITLEMENT_ACCESS_COLUMNS_SQL)},
      ${tx.unsafe(keysetCursorCreatedAtSql("e"))} AS created_at_cursor
    FROM ${tx.unsafe(ENTITLEMENT_ACCESS_SQL)}
    WHERE e.tenant_id = ${tenantId}
      AND e.owner_customer_id = ${ownerCustomerId}
      AND access.status IS NOT NULL
      AND (
        ${cursorCreatedAt}::timestamptz IS NULL
        OR (e.created_at, e.id) < (${cursorCreatedAt}, ${cursorId})
      )
    ORDER BY e.created_at DESC, e.id DESC
    LIMIT ${boundedLimit}
  `) as (EntitlementRow & { created_at_cursor: string })[];

  const items = rows.map(toCommerceEntitlement);
  const last = rows[rows.length - 1];
  const nextCursor =
    rows.length === boundedLimit && last
      ? encodeKeysetCursor(last.created_at_cursor, last.id)
      : null;

  return { items, nextCursor };
}

export type EntitlementAdminListFilter = {
  ownerCustomerId?: string;
  productId?: string;
  status?: string;
};

/** Admin listing (`GET /api/v1/commerce/entitlements`) — the lookup an admin uses to find the id a revoke needs. */
export async function listEntitlementsForAdmin(
  tx: Bun.SQL,
  tenantId: string,
  filter: EntitlementAdminListFilter,
  cursor: KeysetCursor | null,
  limit: number = ENTITLEMENT_LIST_DEFAULT_LIMIT
): Promise<EntitlementListPage> {
  const boundedLimit = Math.min(
    Math.max(1, Math.trunc(limit)),
    ENTITLEMENT_LIST_MAX_LIMIT
  );
  const cursorCreatedAt = cursor?.createdAt ?? null;
  const cursorId = cursor?.id ?? null;

  const rows = (await tx`
    SELECT ${tx.unsafe(ENTITLEMENT_ACCESS_COLUMNS_SQL)},
      ${tx.unsafe(keysetCursorCreatedAtSql("e"))} AS created_at_cursor
    FROM ${tx.unsafe(ENTITLEMENT_ACCESS_SQL)}
    WHERE e.tenant_id = ${tenantId}
      AND (${filter.ownerCustomerId ?? null}::uuid IS NULL OR e.owner_customer_id = ${filter.ownerCustomerId ?? null})
      AND (${filter.productId ?? null}::uuid IS NULL OR e.product_id = ${filter.productId ?? null})
      AND access.status IS NOT NULL
      AND (${filter.status ?? null}::text IS NULL OR access.status = ${filter.status ?? null})
      AND (
        ${cursorCreatedAt}::timestamptz IS NULL
        OR (e.created_at, e.id) < (${cursorCreatedAt}, ${cursorId})
      )
    ORDER BY e.created_at DESC, e.id DESC
    LIMIT ${boundedLimit}
  `) as (EntitlementRow & { created_at_cursor: string })[];

  const items = rows.map(toCommerceEntitlement);
  const last = rows[rows.length - 1];
  const nextCursor =
    rows.length === boundedLimit && last
      ? encodeKeysetCursor(last.created_at_cursor, last.id)
      : null;

  return { items, nextCursor };
}

export type RevokeEntitlementResult =
  | { kind: "revoked"; entitlement: CommerceEntitlement }
  | { kind: "not_found" }
  | { kind: "already_revoked" };

/**
 * An administrator's decision, and the only writer of the stored status. It is
 * final whatever happens to the order's money afterwards, so it also applies
 * to a row that its order closes already. A status flip, never a `DELETE`:
 * `verifyEntitlement` stops returning the row on its very next call.
 */
export async function revokeEntitlementByAdmin(
  tx: Bun.SQL,
  tenantId: string,
  entitlementId: string,
  actorTenantUserId: string,
  correlationId?: string
): Promise<RevokeEntitlementResult> {
  const existingRows = (await tx`
    SELECT id, owner_customer_id, product_id, source_order_id, status,
      granted_at, revoked_at, created_at, updated_at
    FROM awcms_commerce_entitlements
    WHERE tenant_id = ${tenantId} AND id = ${entitlementId}
  `) as EntitlementRow[];

  const existing = existingRows[0];
  if (!existing) return { kind: "not_found" };
  if (existing.status === "revoked") return { kind: "already_revoked" };

  const updatedRows = (await tx`
    UPDATE awcms_commerce_entitlements
    SET status = 'revoked', revoked_at = now(), updated_at = now()
    WHERE tenant_id = ${tenantId} AND id = ${entitlementId} AND status = 'active'
    RETURNING id, owner_customer_id, product_id, source_order_id, status,
      granted_at, revoked_at, created_at, updated_at
  `) as EntitlementRow[];

  const updated = updatedRows[0];
  if (!updated) return { kind: "already_revoked" };

  const entitlement = toCommerceEntitlement(updated);

  await recordAuditEvent(tx, {
    tenantId,
    actorTenantUserId,
    moduleKey: AUDIT_MODULE_KEY,
    action: "commerce.entitlement.revoked",
    resourceType: AUDIT_RESOURCE_TYPE,
    resourceId: entitlement.id,
    message: `Entitlement revoked for customer ${entitlement.ownerCustomerId}, product ${entitlement.productId} (order ${entitlement.sourceOrderId}).`,
    attributes: {
      ownerCustomerId: entitlement.ownerCustomerId,
      productId: entitlement.productId,
      sourceOrderId: entitlement.sourceOrderId
    },
    correlationId
  });

  return { kind: "revoked", entitlement };
}
