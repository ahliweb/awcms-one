/**
 * The marks that money returned at the payment provider puts on orders (Issue
 * #712, ADR-0071). `domain/money-back-notice.ts` decides whether a report is
 * news; this file reads what is on record and writes the mark.
 *
 * Nothing here moves money, an order, points or a commission.
 */
import { recordAuditEvent } from "../../logging/application/audit-log";
import {
  decideMoneyBackNotice,
  type MoneyBackKind,
  type MoneyBackReport
} from "../domain/money-back-notice";
import { normalizeMoney } from "../domain/price-calculation";
import {
  gatewaySourceKey,
  lockOrderForSettlement
} from "./payment-allocation-directory";

export type MoneyBackReportedVia = "webhook" | "status_check";

export type RecordMoneyBackInput = {
  orderId: string;
  provider: string;
  providerRef: string;
  report: MoneyBackReport;
  via: MoneyBackReportedVia;
  correlationId?: string;
};

const NOTHING = "0.00";

/**
 * What this system itself gave back along each gateway payment of an order,
 * keyed by {@link gatewaySourceKey}: the booked reversals, and the refund the
 * provider is still working on.
 *
 * Store credit is left out. It takes the payment out of the books here, but no
 * money moved at the provider, so a refund reported there is news.
 */
async function fetchGivenBackHere(
  tx: Bun.SQL,
  tenantId: string,
  orderId: string
): Promise<Map<string, string>> {
  const rows = (await tx`
    SELECT provider, provider_reference, SUM(amount) AS amount
    FROM (
      SELECT back.provider, back.provider_reference, back.amount
      FROM awcms_commerce_payment_allocations back
      WHERE back.tenant_id = ${tenantId} AND back.order_id = ${orderId}
        AND back.kind = 'reversal' AND back.status = 'succeeded'
        AND NOT EXISTS (
          SELECT 1 FROM awcms_commerce_refunds leg
          WHERE leg.tenant_id = back.tenant_id
            AND leg.reversal_allocation_id = back.id
            AND leg.destination = 'store_credit'
        )
      UNION ALL
      SELECT leg.provider, leg.provider_reference, leg.amount
      FROM awcms_commerce_refunds leg
      WHERE leg.tenant_id = ${tenantId} AND leg.order_id = ${orderId}
        AND leg.destination = 'original_tender' AND leg.status = 'processing'
    ) given_back
    WHERE provider_reference IS NOT NULL
    GROUP BY provider, provider_reference
  `) as { provider: string; provider_reference: string; amount: string }[];
  return new Map(
    rows.map((row) => [
      gatewaySourceKey(row.provider, row.provider_reference),
      normalizeMoney(row.amount)
    ])
  );
}

/**
 * Puts a mark on the order when the report tells something nobody here knows.
 *
 * Call it AFTER the session row is written: the order lock below is the second
 * one of the payment path (session, then order), and two notices that take the
 * locks in a different order would wait for each other.
 */
export async function recordMoneyBackNotice(
  tx: Bun.SQL,
  tenantId: string,
  input: RecordMoneyBackInput
): Promise<void> {
  const { orderId, provider, providerRef, report } = input;
  const order = await lockOrderForSettlement(tx, tenantId, orderId);
  if (!order) return;

  const known = (await tx`
    SELECT id, kind, reported_total, reviewed_at IS NOT NULL AS reviewed
    FROM awcms_commerce_money_back_notices
    WHERE tenant_id = ${tenantId} AND order_id = ${orderId}
      AND provider = ${provider} AND provider_ref = ${providerRef}
  `) as {
    id: string;
    kind: MoneyBackKind;
    reported_total: string | null;
    reviewed: boolean;
  }[];
  const givenBackHere = await fetchGivenBackHere(tx, tenantId, orderId);
  const recordedHere =
    givenBackHere.get(gatewaySourceKey(provider, providerRef)) ?? NOTHING;

  const decision = decideMoneyBackNotice(
    report,
    recordedHere,
    known.map((notice) => ({
      id: notice.id,
      kind: notice.kind,
      reportedTotal: normalizeMoney(notice.reported_total),
      reviewed: notice.reviewed
    }))
  );
  if (decision.action === "none") return;

  if (decision.action === "complete") {
    await tx`
      UPDATE awcms_commerce_money_back_notices
      SET reported_total = ${report.reportedTotal}
      WHERE tenant_id = ${tenantId} AND id = ${decision.noticeId}
    `;
  } else {
    await tx`
      INSERT INTO awcms_commerce_money_back_notices
        (tenant_id, order_id, provider, provider_ref, kind, reported_total, reported_via)
      VALUES (${tenantId}, ${orderId}, ${provider}, ${providerRef},
        ${report.kind}, ${report.reportedTotal}, ${input.via})
    `;
  }

  await recordAuditEvent(tx, {
    tenantId,
    moduleKey: "commerce",
    action: decision.action === "open" ? "create" : "update",
    resourceType: "order",
    resourceId: orderId,
    severity: "warning",
    message: `The payment provider reported money back for order ${order.orderCode} (${report.kind}, ${report.reportedTotal ?? "no amount named"}). The order and its payments were not changed; a person has to review it.`,
    attributes: {
      orderCode: order.orderCode,
      provider,
      providerRef,
      kind: report.kind,
      reportedTotal: report.reportedTotal,
      recordedHere,
      via: input.via
    },
    correlationId: input.correlationId
  });
}

export type MoneyBackNoticeRecord = {
  id: string;
  provider: string;
  providerRef: string;
  kind: MoneyBackKind;
  /** Everything the provider returned so far; `null` when it named no amount. */
  reportedTotal: string | null;
  /** What this system gave back along the same payment, as it is now. */
  recordedHere: string;
  reportedVia: MoneyBackReportedVia;
  reportedAt: string;
  reviewedAt: string | null;
  reviewNote: string | null;
};

/** The marks of one order: the open ones first, each group newest first. Who closed one is in the audit log. */
export async function listMoneyBackNoticesForOrder(
  tx: Bun.SQL,
  tenantId: string,
  orderId: string
): Promise<MoneyBackNoticeRecord[]> {
  const rows = (await tx`
    SELECT id, provider, provider_ref, kind, reported_total, reported_via,
           reported_at, reviewed_at, review_note
    FROM awcms_commerce_money_back_notices
    WHERE tenant_id = ${tenantId} AND order_id = ${orderId}
    ORDER BY reviewed_at IS NOT NULL, reported_at DESC, id
  `) as {
    id: string;
    provider: string;
    provider_ref: string;
    kind: MoneyBackKind;
    reported_total: string | null;
    reported_via: MoneyBackReportedVia;
    reported_at: Date;
    reviewed_at: Date | null;
    review_note: string | null;
  }[];
  if (rows.length === 0) return [];

  const givenBackHere = await fetchGivenBackHere(tx, tenantId, orderId);
  return rows.map((row) => ({
    id: row.id,
    provider: row.provider,
    providerRef: row.provider_ref,
    kind: row.kind,
    reportedTotal: normalizeMoney(row.reported_total),
    recordedHere:
      givenBackHere.get(gatewaySourceKey(row.provider, row.provider_ref)) ??
      NOTHING,
    reportedVia: row.reported_via,
    reportedAt: row.reported_at.toISOString(),
    reviewedAt: row.reviewed_at?.toISOString() ?? null,
    reviewNote: row.review_note
  }));
}

export type ReviewMoneyBackOutcome =
  { kind: "reviewed" } | { kind: "already_reviewed" } | { kind: "not_found" };

/**
 * A person closes a mark. It records that somebody looked and why the mark is
 * done; a refund, a cancellation or a reversal is an action of its own.
 *
 * Takes the order lock first, like {@link recordMoneyBackNotice}: a report that
 * arrives at the same moment then either finds the mark open or finds it closed.
 */
export async function reviewMoneyBackNotice(
  tx: Bun.SQL,
  tenantId: string,
  input: {
    orderId: string;
    noticeId: string;
    note: string;
    actorTenantUserId: string;
    correlationId?: string;
  }
): Promise<ReviewMoneyBackOutcome> {
  const order = await lockOrderForSettlement(tx, tenantId, input.orderId);
  if (!order) return { kind: "not_found" };

  const rows = (await tx`
    SELECT reviewed_at IS NOT NULL AS reviewed
    FROM awcms_commerce_money_back_notices
    WHERE tenant_id = ${tenantId} AND order_id = ${input.orderId}
      AND id = ${input.noticeId}
  `) as { reviewed: boolean }[];
  const notice = rows[0];
  if (!notice) return { kind: "not_found" };
  if (notice.reviewed) return { kind: "already_reviewed" };

  await tx`
    UPDATE awcms_commerce_money_back_notices
    SET reviewed_at = now(), review_note = ${input.note},
        reviewed_by_tenant_user_id = ${input.actorTenantUserId}
    WHERE tenant_id = ${tenantId} AND id = ${input.noticeId}
  `;
  await recordAuditEvent(tx, {
    tenantId,
    actorTenantUserId: input.actorTenantUserId,
    moduleKey: "commerce",
    action: "update",
    resourceType: "order",
    resourceId: input.orderId,
    message: `Closed the money back mark of order ${order.orderCode}. The reason is on the order.`,
    attributes: { orderCode: order.orderCode, noticeId: input.noticeId },
    correlationId: input.correlationId
  });
  return { kind: "reviewed" };
}

/** How many orders wait for a person. The order list filters on the same condition. */
export async function countOrdersWithOpenMoneyBackNotices(
  tx: Bun.SQL,
  tenantId: string
): Promise<number> {
  const rows = (await tx`
    SELECT count(DISTINCT notice.order_id)::int AS orders
    FROM awcms_commerce_money_back_notices notice
    JOIN awcms_commerce_orders o
      ON o.tenant_id = notice.tenant_id AND o.id = notice.order_id
    WHERE notice.tenant_id = ${tenantId} AND notice.reviewed_at IS NULL
      AND o.deleted_at IS NULL
  `) as { orders: number }[];
  return rows[0]!.orders;
}
