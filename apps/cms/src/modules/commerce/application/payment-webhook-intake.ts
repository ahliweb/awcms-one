/**
 * Payment-gateway webhook INTAKE (Issue #113, contract #106's D2/D3) — the
 * application logic behind
 * `src/pages/api/v1/commerce/webhooks/[provider]/[endpointToken].ts`. Kept
 * out of the route file itself (`awcms-new-endpoint`'s "thin routes" rule)
 * so the ordering below is unit-testable without an HTTP request.
 *
 * ## Gate ordering (every step short-circuits the next)
 *
 * 1. `resolveWebhookEndpoint` — hash the caller's token, resolve
 *    `(tenant_id, provider)` via the `SECURITY DEFINER`
 *    `awcms_resolve_commerce_webhook_endpoint` (`sql/926`), called on the
 *    PLAIN pool client with NO tenant context open yet (mirrors
 *    `resolvePublicTenantByHost`'s own call to
 *    `awcms_resolve_tenant_domain_lookup` exactly — see that file's
 *    header). Unknown/revoked token -> `null` — the route pads latency and
 *    answers a neutral `404`, never distinguishing "wrong token" from
 *    "right token, wrong provider segment".
 * 2. The route itself calls `provider.verifyWebhook` — deliberately NOT
 *    wrapped here, so this file never imports a concrete adapter and stays
 *    testable against a mocked `PaymentGatewayProvider`. A signature
 *    failure is a `401`, decided by the route before this file's
 *    `applyVerifiedWebhookEvent` is ever called.
 * 3. `applyVerifiedWebhookEvent` — runs INSIDE one `withTenantOrThrow`
 *    transaction. `INSERT … ON CONFLICT DO NOTHING` on
 *    `awcms_commerce_payment_events` is the replay guard contract #106
 *    specifies: zero rows affected means this exact `(tenant, provider,
 *    event_key)` was already processed, and this function returns `{kind:
 *    "replay"}` having applied nothing. Every attempt that ended on one payment
 *    page has the same key, so the news that another transaction was canceled
 *    looks like a repeat too: it is kept under a key of its own, for the payment
 *    whose notice may still be on its way (Issue #712). This route NEVER calls the
 *    provider itself (`fetchStatus`/any outbound call) — every status this
 *    function acts on was already produced by the route's own
 *    `verifyWebhook` call in step 2.
 *
 * ## Why `markOrderPaidBySystem`/`expireOrderBySystem`, never a bespoke path
 *
 * Both are the SAME functions the `commerce:payments:reconcile` job calls
 * (`scripts/commerce-payments-reconcile.ts`) — one status-mapped outcome,
 * one application path, regardless of whether it was learned from a
 * webhook or a polled `fetchStatus`. `failed`/`refunded` never move the
 * order at all (see `domain/order-status.ts`'s own header for the
 * `refunded` decision) — only the gateway SESSION row records them, via
 * `updateGatewaySessionStatus`. Money that went back also puts a mark on the
 * order for a person to review (Issue #712, `money-back-notices.ts`), and so
 * does the cancellation of the payment that is on record here, whichever of the
 * two notices arrives first (`domain/payment-cancellation.ts`).
 *
 * ## The replay guard is not the only ordering guard (Issue #568)
 *
 * `(tenant, provider, event_key)` stops the SAME event being applied twice. It
 * says nothing about two DIFFERENT events arriving out of order, which a
 * provider retry does routinely: a `pending` callback delivered after the
 * `paid` one used to be written straight onto the session row and demoted a
 * settled session back to `pending`. The session status therefore only ever
 * moves forward (`../domain/payment-session-status.ts`, with `sql/1026` as the
 * database floor); `updateGatewaySessionStatus` refuses a backwards write as a
 * zero-row UPDATE and this function records the refusal in the audit trail.
 * The ORDER was never at risk — `markOrderPaidBySystem` is idempotent and
 * `pending` is not actionable — but the row an operator reads, and that
 * `fetchLiveSession` treats as a live session, was wrong.
 */
import { withTenantOrThrow } from "../../../lib/database/tenant-context";
import { hashWebhookEndpointToken } from "../../../lib/auth/webhook-endpoint-token";
import {
  findGatewaySessionByProviderRef,
  updateGatewaySessionStatus,
  type LockedGatewaySession
} from "./payment-gateway-directory";
import { expireOrderBySystem, markOrderPaidBySystem } from "./order-directory";
import { recordMoneyBackNotice } from "./money-back-notices";
import { recordAuditEvent } from "../../logging/application/audit-log";
import { normalizeMoney } from "../domain/price-calculation";
import {
  checkSessionPaymentAmount,
  isTerminalFailureStatus
} from "../domain/payment-amount-guard";
import {
  readMidtransCancellation,
  readMidtransTransactionId
} from "../domain/midtrans-money-back";
import type { MoneyBackReport } from "../domain/money-back-notice";
import {
  cancelsRecordedPayment,
  overtookPayment,
  paymentIsRecorded
} from "../domain/payment-cancellation";
import type {
  PaymentGatewayStatus,
  PaymentGatewayWebhookResult
} from "../domain/payment-gateway-provider";
import {
  readStoredAnswer,
  storableProviderAnswer
} from "../domain/provider-answer";
import { fetchCommerceFeatures } from "./commerce-feature-gate";

export type ResolvedWebhookEndpoint = {
  tenantId: string;
  provider: string;
};

/**
 * Issue #118 — a tenant that turned `features.gateway` off answers the SAME
 * neutral 404 an unknown/revoked token does (the route's own gate ordering
 * calls this right after `resolveWebhookEndpoint` succeeds, before ever
 * touching `provider.verifyWebhook`). Lives here, alongside
 * `resolveWebhookEndpoint`/`applyVerifiedWebhookEvent`, rather than as a raw
 * `withTenantOrThrow` call inlined in the route file, for the same "thin
 * routes, testable application layer" reason this file's own header states
 * — `tests/commerce-payment-webhook-route.test.ts` mocks this whole module
 * to drive the route's gate ordering without a real database.
 */
export async function isGatewayFeatureEnabledForTenant(
  sql: Bun.SQL,
  tenantId: string
): Promise<boolean> {
  return withTenantOrThrow(
    sql,
    tenantId,
    async (tx) => (await fetchCommerceFeatures(tx, tenantId)).gateway
  );
}

/**
 * Step 1 — called on the PLAIN `Bun.SQL` client, no tenant context. Returns
 * `null` for an unknown or revoked token; never throws for that case (a
 * thrown error here would be a 500, disclosing more than a 404 should).
 */
export async function resolveWebhookEndpoint(
  sql: Bun.SQL,
  token: string
): Promise<ResolvedWebhookEndpoint | null> {
  const tokenHash = hashWebhookEndpointToken(token);

  const rows = (await sql`
    SELECT tenant_id, provider
    FROM awcms_resolve_commerce_webhook_endpoint(${tokenHash})
  `) as { tenant_id: string; provider: string }[];

  const row = rows[0];
  return row ? { tenantId: row.tenant_id, provider: row.provider } : null;
}

export type ApplyWebhookEventInput = {
  provider: string;
  eventKey: string;
  providerRef: string;
  status: PaymentGatewayStatus;
  /**
   * The provider's own reported amount (Midtrans `gross_amount`, a decimal
   * string). When present it is compared against the order's `total` in
   * integer cents BEFORE any order transition — a mismatch is recorded as
   * `outcome = 'amount_mismatch'` and never marks the order paid
   * (`domain/payment-amount-guard.ts`). Absent only for a provider whose
   * status response carries no amount at all (the `log` adapter).
   */
  grossAmount?: string;
  /** Issue #712 — present when the notice says money of this payment went back. */
  moneyBack?: MoneyBackReport;
  /** Issue #712 — present when the notice says the transaction was canceled or denied. */
  cancellation?: PaymentGatewayWebhookResult["cancellation"];
  payload: unknown;
  correlationId?: string;
};

export type ApplyWebhookEventResult =
  | { kind: "replay" }
  | { kind: "applied"; orderAffected: boolean }
  | { kind: "ignored" }
  | { kind: "amount_mismatch"; reported: string; expected: string };

/**
 * Shared by this file and `payment-reconcile.ts`: the amount guard plus the
 * audit entry it writes on a mismatch. Returns `null` when the amounts
 * agree (or no amount was reported), or the mismatch detail otherwise —
 * the caller decides what that means for the event row/session.
 *
 * Issue #379 (ADR-0041 D2): the reported figure is compared, in integer
 * cents, with what the SESSION was created to collect - read from the session
 * row by `(provider, providerRef)`, where the server froze it (`sql/1025`) -
 * not with a figure the request or the provider could influence. A `full`
 * session (and a session created before `sql/1025`) is still checked against
 * the order's current total, so a whole-total order is exactly as guarded as
 * before; a `deposit` / `balance` session is checked against its own expected
 * amount. One function serves the webhook route and the reconcile job, so the
 * two paths cannot disagree.
 */
export async function guardPaymentAmount(
  tx: Bun.SQL,
  tenantId: string,
  orderId: string,
  grossAmount: string | undefined,
  context: {
    provider: string;
    providerRef: string;
    eventKey: string;
    status: string;
    correlationId?: string;
  }
): Promise<{ reported: string; expected: string } | null> {
  // The `log` adapter's status response carries no amount at all (dev/CI only):
  // nothing to compare, as before. Any other provider that reports none is
  // handled below, once the session's purpose is known.
  if (grossAmount === undefined && context.provider === "log") return null;

  const rows = (await tx`
    SELECT total, order_code FROM awcms_commerce_orders
    WHERE tenant_id = ${tenantId} AND id = ${orderId} AND deleted_at IS NULL
  `) as { total: string; order_code: string }[];
  const order = rows[0];
  const orderTotal = order ? normalizeMoney(order.total) : "";

  const sessionRows = (await tx`
    SELECT purpose, expected_amount
    FROM awcms_commerce_payment_gateway_sessions
    WHERE tenant_id = ${tenantId} AND provider = ${context.provider}
      AND provider_ref = ${context.providerRef}
  `) as { purpose: string; expected_amount: string | null }[];
  const session = sessionRows[0] ?? { purpose: "full", expected_amount: null };
  const purpose = session.purpose;
  const sessionBasis = {
    purpose,
    expectedAmount:
      session.expected_amount !== null
        ? normalizeMoney(session.expected_amount)
        : null
  };

  // A whole-total session without a reported amount is the old behaviour
  // (nothing to compare). A deposit/balance CREDIT, though, is only ever given
  // against a verified matching figure: for a "paid" outcome an absent one
  // never passes (Issue #379, control C-07 - the expected amount is the
  // server's, the provider's report is what proves the money arrived).
  if (
    grossAmount === undefined &&
    (purpose === "full" || context.status !== "paid")
  ) {
    return null;
  }
  const reported = grossAmount ?? "";
  const check = checkSessionPaymentAmount(reported, sessionBasis, orderTotal);
  if (check.ok) return null;

  const expected = check.expected;
  await recordAuditEvent(tx, {
    tenantId,
    actorTenantUserId: undefined,
    moduleKey: "commerce",
    action: "update",
    resourceType: "order",
    resourceId: orderId,
    message:
      purpose === "full"
        ? `Payment ${context.provider} event ${context.eventKey} REJECTED: reported amount ${reported} does not match order ${order?.order_code ?? orderId} total ${expected} (${check.reason}). Order NOT marked paid.`
        : `Payment ${context.provider} event ${context.eventKey} REJECTED: reported amount ${reported} does not match the expected ${purpose} amount ${expected} of the gateway session for order ${order?.order_code ?? orderId} (${check.reason}). Nothing credited.`,
    attributes: {
      orderCode: order?.order_code ?? null,
      provider: context.provider,
      providerRef: context.providerRef,
      eventKey: context.eventKey,
      providerStatus: context.status,
      reportedAmount: reported,
      expectedAmount: expected,
      ...(purpose === "full" ? {} : { sessionPurpose: purpose }),
      reason: check.reason
    },
    correlationId: context.correlationId
  });

  return { reported, expected };
}

/** Which `PaymentGatewayStatus` values move the order at all — see `domain/order-status.ts`'s header for why `failed`/`refunded` never do. */
function isActionableForOrder(
  status: PaymentGatewayStatus
): status is "paid" | "expired" {
  return status === "paid" || status === "expired";
}

/**
 * Issue #712: the cancellation of the payment that is on record here says that
 * its money went back. Any other cancellation is the end of an attempt, and the
 * notice stays what it was.
 */
function readAgainstRecord(
  notice: ApplyWebhookEventInput,
  session: LockedGatewaySession | null
): ApplyWebhookEventInput {
  const { cancellation } = notice;
  if (
    !session ||
    !cancellation ||
    !cancelsRecordedPayment(cancellation, {
      status: session.status,
      transactionId: readMidtransTransactionId(session.lastAnswer)
    })
  ) {
    return notice;
  }
  return {
    ...notice,
    status: "refunded",
    eventKey: cancellation.eventKey,
    moneyBack: cancellation.report
  };
}

/**
 * Issue #712: what the provider said earlier about a transaction it canceled, in
 * its last answer about the session or in a notice on record. The session keeps
 * one answer only, and that may be the one about an attempt before it.
 */
async function findEarlierCancellation(
  tx: Bun.SQL,
  tenantId: string,
  session: LockedGatewaySession,
  transactionId: string | null
): Promise<{ answer: unknown; report: MoneyBackReport } | null> {
  const events = (await tx`
    SELECT payload FROM awcms_commerce_payment_events
    WHERE tenant_id = ${tenantId} AND order_id = ${session.orderId}
      AND provider = ${session.provider} AND provider_ref = ${session.providerRef}
  `) as { payload: unknown }[];

  for (const answer of [
    session.lastAnswer,
    ...events.map((event) => readStoredAnswer(event.payload))
  ]) {
    const cancellation = readMidtransCancellation(answer);
    if (cancellation && overtookPayment(cancellation, transactionId)) {
      return { answer, report: cancellation.report };
    }
  }
  return null;
}

/** Every session-row status a webhook status maps to 1:1 — the gateway session's own vocabulary matches `PaymentGatewayStatus` exactly (`sql/926`'s own CHECK constraint). */
function toSessionStatus(status: PaymentGatewayStatus): string {
  return status;
}

/**
 * Step 3 — the ONE place a verified webhook event is persisted and (when
 * actionable) applied. Runs its own `withTenantOrThrow` transaction; the
 * caller (the route) must NOT already have one open.
 */
export async function applyVerifiedWebhookEvent(
  sql: Bun.SQL,
  tenantId: string,
  notice: ApplyWebhookEventInput
): Promise<ApplyWebhookEventResult> {
  return withTenantOrThrow(sql, tenantId, async (tx) => {
    const session = await findGatewaySessionByProviderRef(
      tx,
      tenantId,
      notice.provider,
      notice.providerRef
    );
    const input = readAgainstRecord(notice, session);

    // Defense in depth (Issue #113 review): the amount guard runs BEFORE the
    // event row is written, so the row itself records the verdict. It only
    // has an order to compare against when a session resolved; an
    // unattached event falls through to `ignored` as before.
    const mismatch = session
      ? await guardPaymentAmount(
          tx,
          tenantId,
          session.orderId,
          input.grossAmount,
          {
            provider: input.provider,
            providerRef: input.providerRef,
            eventKey: input.eventKey,
            status: input.status,
            correlationId: input.correlationId
          }
        )
      : null;

    /** `false` when a notice with this key is on record already. */
    const keepNotice = async (
      eventKey: string,
      outcome: "applied" | "ignored"
    ): Promise<boolean> => {
      const inserted = (await tx`
        INSERT INTO awcms_commerce_payment_events (
          tenant_id, provider, event_key, provider_ref, order_id, payload, outcome
        )
        VALUES (
          ${tenantId}, ${input.provider}, ${eventKey}, ${input.providerRef},
          ${session?.orderId ?? null}, ${storableProviderAnswer(input.payload ?? {})}::jsonb,
          ${mismatch ? "amount_mismatch" : outcome}
        )
        ON CONFLICT (tenant_id, provider, event_key) DO NOTHING
        RETURNING id
      `) as { id: string }[];
      return inserted.length > 0;
    };

    if (
      !(await keepNotice(
        input.eventKey,
        input.status === "pending" ? "ignored" : "applied"
      ))
    ) {
      // Redelivery of an event this tenant/provider/event_key already saw —
      // nothing is applied, 200 to the provider either way (route's own job).
      const { cancellation } = input;
      if (
        session &&
        cancellation?.transactionId &&
        !(await findEarlierCancellation(
          tx,
          tenantId,
          session,
          cancellation.transactionId
        ))
      ) {
        await keepNotice(
          `${cancellation.eventKey}:${cancellation.transactionId}`,
          "ignored"
        );
      }
      return { kind: "replay" };
    }

    if (!session) {
      // A verified event for a provider_ref this tenant has no live session
      // row for at all (never created here, or belongs to another tenant —
      // `findGatewaySessionByProviderRef` is tenant-scoped under FORCE RLS,
      // so a cross-tenant provider_ref simply does not resolve). The event
      // is still recorded above for the operator's own audit trail; nothing
      // else can be done without an order to apply it to.
      return { kind: "ignored" };
    }

    // Issue #712: on every path below this comes after the write to the session
    // row, where there is one, which keeps the lock order (session, then order).
    const markMoneyBack = async (report = input.moneyBack): Promise<void> => {
      if (!report) return;
      await recordMoneyBackNotice(tx, tenantId, {
        orderId: session.orderId,
        provider: input.provider,
        providerRef: input.providerRef,
        report,
        via: "webhook",
        correlationId: input.correlationId
      });
    };

    if (mismatch) {
      // Recorded + audited above; the ORDER is never touched. The session
      // row only moves when the provider itself says the transaction is
      // terminally failed — a mismatched "paid" leaves it `pending` so the
      // reconcile job / a later correct callback can still settle it.
      //
      // Issue #568: and only when `failed` is still FORWARD for this row. A
      // mismatched terminal event for a session the provider has already
      // settled (`paid`, `refunded`) is refused by
      // `updateGatewaySessionStatus` and changes nothing — a badly-numbered
      // later event must not un-settle a session. The mismatch itself is
      // already on the event row and in the audit trail either way.
      if (isTerminalFailureStatus(input.status)) {
        await updateGatewaySessionStatus(
          tx,
          tenantId,
          session.id,
          "failed",
          input.payload
        );
      }
      await markMoneyBack();
      return { kind: "amount_mismatch", ...mismatch };
    }

    // Issue #712: the provider's signature covers the payment's reference,
    // status code and amount, not the words "refund" or "chargeback". On a
    // session that is still open here those words stay a claim: they put a mark
    // on the order and leave the session open, and the reconcile job goes on
    // asking the provider about the payment.
    if (input.moneyBack && !paymentIsRecorded(session.status)) {
      await markMoneyBack();
      return { kind: "applied", orderAffected: false };
    }

    const moved = await updateGatewaySessionStatus(
      tx,
      tenantId,
      session.id,
      toSessionStatus(input.status),
      input.payload
    );

    if (!moved.applied) {
      // Issue #568: the session already claims at least as much as this event
      // reports — a `pending` or `expired` callback that overtook the `paid`
      // one, or a redelivery of an event the provider has since superseded.
      // The event row written above records that it arrived; the session row
      // keeps saying what the provider has actually settled, because that row
      // is what an operator reads and what `fetchLiveSession` treats as a live
      // session (a regressed `pending` row refused the next balance session of
      // a down-payment order).
      //
      // The order logic below still runs, unchanged. It is idempotent: a
      // refused `expired` does nothing for an order that has moved on, and a
      // `paid` refused because the session already says `refunded` books the
      // payment that was collected before the money went back.
      await recordAuditEvent(tx, {
        tenantId,
        actorTenantUserId: undefined,
        moduleKey: "commerce",
        action: "update",
        resourceType: "order",
        resourceId: session.orderId,
        message: `Payment ${input.provider} event ${input.eventKey} reported '${input.status}' for a gateway session already past that status ('${session.status}'); the session row was left unchanged.`,
        attributes: {
          provider: input.provider,
          providerRef: input.providerRef,
          eventKey: input.eventKey,
          providerStatus: input.status,
          sessionStatus: session.status,
          reason: moved.reason
        },
        correlationId: input.correlationId
      });
    }

    await markMoneyBack();

    if (!isActionableForOrder(input.status)) {
      // `failed`/`refunded` — session status recorded above; the order
      // itself is deliberately left alone (see `domain/order-status.ts`'s
      // header for the `refunded` decision; `failed` simply means the
      // shopper may retry the same order while it is still
      // `pending_payment`).
      return { kind: "applied", orderAffected: false };
    }

    if (input.status === "paid") {
      const result = await markOrderPaidBySystem(
        tx,
        tenantId,
        session.orderId,
        {
          provider: input.provider,
          providerRef: input.providerRef,
          eventKey: input.eventKey,
          grossAmount: input.grossAmount,
          source: "gateway_webhook"
        },
        input.correlationId
      );

      // Issue #712: the cancellation of this very payment was here first. The
      // payment is booked all the same, because its notice is signed and the
      // word "cancel" is not, and then marked like one that was canceled later.
      const canceled = await findEarlierCancellation(
        tx,
        tenantId,
        session,
        readMidtransTransactionId(input.payload)
      );
      if (canceled) {
        await updateGatewaySessionStatus(
          tx,
          tenantId,
          session.id,
          "refunded",
          canceled.answer
        );
        await markMoneyBack(canceled.report);
      }
      return { kind: "applied", orderAffected: result.applied };
    }

    // input.status === "expired" — only legal from `pending_payment`
    // (`domain/order-status.ts`'s own `system` edge list); an order the
    // shop already moved on from (paid, cancelled, …) must not throw just
    // because a late/duplicate "expired" callback arrived for it.
    const orderRows = (await tx`
      SELECT status FROM awcms_commerce_orders
      WHERE tenant_id = ${tenantId} AND id = ${session.orderId} AND deleted_at IS NULL
    `) as { status: string }[];

    if (orderRows[0]?.status !== "pending_payment") {
      return { kind: "applied", orderAffected: false };
    }

    await expireOrderBySystem(
      tx,
      tenantId,
      session.orderId,
      input.correlationId
    );
    return { kind: "applied", orderAffected: true };
  });
}
