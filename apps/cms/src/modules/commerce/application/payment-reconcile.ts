/**
 * `commerce:payments:reconcile` (Issue #113, contract #106's D2) — the
 * reconciliation half of the payment-gateway intake story: a webhook can be
 * lost (network blip, provider retry budget exhausted before this deployment
 * came back up), so this job polls every gateway session still `pending`
 * more than `PENDING_SESSION_AGE_MS` after it was created, and applies the
 * SAME transition path the webhook route uses
 * (`application/payment-webhook-intake.ts`'s `markOrderPaidBySystem`/
 * `expireOrderBySystem`) — one status-mapped outcome, reached from either
 * source.
 *
 * ## Transaction discipline (ADR-0006/0010/ADR-0017 D1)
 *
 * Same three-step shape `application/payment-gateway-directory.ts`'s
 * `createGatewaySession` already established for this module: read the
 * candidate batch in one short transaction, call `provider.fetchStatus`
 * with NO transaction open (the adapter itself wraps `withTimeout` +
 * `getProviderCircuitBreaker` — see `infrastructure/midtrans-provider.ts`'s
 * header), then persist the outcome in a second short transaction. A
 * `fetchStatus` failure (timeout, breaker open, non-2xx) is caught PER
 * SESSION and simply skipped for this tick — it stays `pending` and is
 * retried on the next run, exactly like a message the WhatsApp dispatcher's
 * breaker deferred back to `queued`.
 *
 * ## Expiry asks the provider first (Issue #567, ADR-0059 D2)
 *
 * Step 1 — the sessions past their own `expires_at` — used to be
 * UNCONDITIONAL: issue #113's own rule was "expire sessions whose expires_at
 * has passed regardless of fetchStatus result", and this header said so. That
 * rule is REVERSED, deliberately, because it loses money in the one case this
 * job exists for: the shopper paid in the last minute and the webhook that
 * would have settled it was the one that got lost. Expiry destroys state and
 * `listExpiredGatewaySessions` never matches the row again, so the provider
 * gets one last `fetchStatus` first, with no transaction open like every other
 * provider call here.
 *
 * `domain/payment-expiry-decision.ts` holds the decision and quotes ADR-0059
 * D2 verbatim. In short: a terminal provider fact goes through the same
 * `applyFetchedStatus` path a webhook would; a provider that confirms nothing
 * was paid expires the session AND the order, as before; and a probe that got no
 * usable answer is UNKNOWN, which expires the session (a dead payment page) but
 * leaves the ORDER `pending_payment` (its money claim), is counted in
 * `expiryProbeFailures`, not in `fetchFailures`, and is logged with its order.
 * A probe the open circuit breaker held back was never asked: it changes
 * nothing, is counted in `expiryDeferred`, and the next run asks (Issue #683).
 *
 * Do not restore the unconditional form as a "simplification": the behaviour
 * it produces is a lost payment with no ledger fact, reproduced by test "K1"
 * of `tests/integration/commerce-payment-unknown-outcomes.integration.test.ts`.
 */
import { withTenantOrThrow } from "../../../lib/database/tenant-context";
import { log } from "../../../lib/logging/logger";
import {
  listExpiredGatewaySessions,
  listPendingGatewaySessionsForReconcile,
  updateGatewaySessionStatus,
  type PendingGatewaySessionForReconcile
} from "./payment-gateway-directory";
import { recordMoneyBackNotice } from "./money-back-notices";
import { expireOrderBySystem, markOrderPaidBySystem } from "./order-directory";
import { guardPaymentAmount } from "./payment-webhook-intake";
import { readMidtransTransactionId } from "../domain/midtrans-money-back";
import { isTerminalFailureStatus } from "../domain/payment-amount-guard";
import { cancelsRecordedPayment } from "../domain/payment-cancellation";
import {
  decideExpiry,
  type ExpiryProbe
} from "../domain/payment-expiry-decision";
import {
  PaymentGatewayCallNotSentError,
  type PaymentGatewayFetchedStatus,
  type PaymentGatewayProvider,
  type PaymentGatewayStatus,
  type PaymentGatewayStatusResult
} from "../domain/payment-gateway-provider";
import {
  readStoredAnswer,
  storableProviderAnswer
} from "../domain/provider-answer";

/** Sessions younger than this are left alone — the webhook is still the expected path; only a session stuck `pending` longer than this is worth a provider round trip. */
export const PENDING_SESSION_AGE_MS = 2 * 60_000;

export type ReconcileTickResult = {
  /** Aged, still-`pending` sessions polled in STEP 2. Step 1's own last-look probes are not counted here — they are a different population (sessions already past `expires_at`) and an operator reads the two differently. */
  checked: number;
  markedPaid: number;
  expiredSessions: number;
  expiredOrders: number;
  /** Step 2 polls that failed; the session stays `pending` and the next tick retries it. */
  fetchFailures: number;
  /**
   * Issue #567 — step 1 last-look probes that were sent and got no answer. Kept
   * apart from `fetchFailures` deliberately: this one says "a session was expired
   * without the provider confirming it, and its order was left as it was for a
   * human or a later fact", which is a different operator signal from "a poll
   * will be retried". The log names each order. A non-zero figure here with a
   * provider that is otherwise healthy is worth looking at.
   */
  expiryProbeFailures: number;
  /** Issue #683 — sessions past `expires_at` that nobody was asked about, because the provider's circuit breaker is open. They stay as they are and the next run asks. */
  expiryDeferred: number;
};

/** Midtrans's own status response carries `gross_amount`; the `log` adapter's does not. Read it when present so the reconcile path runs the SAME amount guard the webhook route does. */
function readReportedGrossAmount(raw: unknown): string | undefined {
  if (typeof raw !== "object" || raw === null) return undefined;
  const value = (raw as Record<string, unknown>).gross_amount;
  return typeof value === "string" && value.length > 0 ? value : undefined;
}

/** The provider's answer, once it is known to be about a transaction it has. */
type FetchedOutcome = Pick<PaymentGatewayStatusResult, "moneyBack" | "raw"> & {
  status: PaymentGatewayStatus;
};

async function applyFetchedStatus(
  sql: Bun.SQL,
  tenantId: string,
  session: PendingGatewaySessionForReconcile,
  providerKey: string,
  { status, moneyBack, raw }: FetchedOutcome,
  correlationId?: string
): Promise<{ markedPaid: boolean; expiredOrder: boolean }> {
  return withTenantOrThrow(
    sql,
    tenantId,
    async (tx) => {
      // Issue #712: the same mark a webhook puts on the order, and like there
      // after the session row is written (lock order: session, then order).
      const markMoneyBack = async (): Promise<void> => {
        if (!moneyBack) return;
        await recordMoneyBackNotice(tx, tenantId, {
          orderId: session.orderId,
          provider: providerKey,
          providerRef: session.providerRef,
          report: moneyBack,
          via: "status_check",
          correlationId
        });
      };

      // Same defense-in-depth amount guard the webhook route applies
      // (`payment-webhook-intake.ts`'s `guardPaymentAmount`): a mismatch is
      // recorded as an `amount_mismatch` payment event + audit entry, never
      // marks the order paid, and moves the session only on a terminal
      // provider failure.
      const eventKey = `reconcile:${session.providerRef}:${status}`;
      const mismatch = await guardPaymentAmount(
        tx,
        tenantId,
        session.orderId,
        readReportedGrossAmount(raw),
        {
          provider: providerKey,
          providerRef: session.providerRef,
          eventKey,
          status,
          correlationId
        }
      );
      if (mismatch) {
        await tx`
          INSERT INTO awcms_commerce_payment_events (
            tenant_id, provider, event_key, provider_ref, order_id, payload, outcome
          )
          VALUES (
            ${tenantId}, ${providerKey}, ${eventKey}, ${session.providerRef},
            ${session.orderId}, ${storableProviderAnswer(raw ?? {})}::jsonb, 'amount_mismatch'
          )
          ON CONFLICT (tenant_id, provider, event_key) DO NOTHING
        `;
        if (isTerminalFailureStatus(status)) {
          await updateGatewaySessionStatus(
            tx,
            tenantId,
            session.id,
            "failed",
            raw
          );
        }
        await markMoneyBack();
        return { markedPaid: false, expiredOrder: false };
      }

      await updateGatewaySessionStatus(tx, tenantId, session.id, status, raw);
      await markMoneyBack();

      if (status === "paid") {
        const result = await markOrderPaidBySystem(
          tx,
          tenantId,
          session.orderId,
          {
            provider: providerKey,
            providerRef: session.providerRef,
            eventKey: `reconcile:${session.providerRef}`,
            grossAmount: readReportedGrossAmount(raw),
            source: "gateway_reconcile"
          },
          correlationId
        );
        return { markedPaid: result.applied, expiredOrder: false };
      }

      if (status === "expired") {
        const orderRows = (await tx`
          SELECT status FROM awcms_commerce_orders
          WHERE tenant_id = ${tenantId} AND id = ${session.orderId} AND deleted_at IS NULL
        `) as { status: string }[];
        if (orderRows[0]?.status === "pending_payment") {
          await expireOrderBySystem(
            tx,
            tenantId,
            session.orderId,
            correlationId
          );
          return { markedPaid: false, expiredOrder: true };
        }
      }

      // `pending`/`failed`/`refunded` — see `domain/order-status.ts`'s
      // header for why `refunded` never auto-transitions the order.
      return { markedPaid: false, expiredOrder: false };
    },
    { workClass: "background_sync" }
  );
}

/**
 * Issue #567 — expire the session row, and the ORDER only when the provider
 * confirmed there was nothing to collect. Shared by the batch tick and the
 * admin "check status" action so the two cannot drift: both reach it through
 * `decideExpiry`, and an unknown outcome retires the dead payment page without
 * destroying the order's money claim.
 *
 * `workClass` stays `background_sync` on both paths, which is what
 * `applyFetchedStatus` already used for this write before this issue — the
 * work-class registry is unchanged.
 */
async function expireSession(
  sql: Bun.SQL,
  tenantId: string,
  session: PendingGatewaySessionForReconcile,
  raw: unknown,
  alsoExpireOrder: boolean,
  correlationId?: string
): Promise<{ expiredSession: boolean; expiredOrder: boolean }> {
  return withTenantOrThrow(
    sql,
    tenantId,
    async (tx) => {
      const { applied: expiredSession } = await updateGatewaySessionStatus(
        tx,
        tenantId,
        session.id,
        "expired",
        raw
      );
      if (!alsoExpireOrder) return { expiredSession, expiredOrder: false };

      const orderRows = (await tx`
        SELECT status FROM awcms_commerce_orders
        WHERE tenant_id = ${tenantId} AND id = ${session.orderId} AND deleted_at IS NULL
      `) as { status: string }[];
      if (orderRows[0]?.status !== "pending_payment") {
        return { expiredSession, expiredOrder: false };
      }

      await expireOrderBySystem(tx, tenantId, session.orderId, correlationId);
      return { expiredSession, expiredOrder: true };
    },
    { workClass: "background_sync" }
  );
}

/**
 * Asks the provider about a session whose payment may be on record already. If
 * that payment is the one it canceled, the money went back (Issue #712). The
 * batch tick asks only about open sessions, where a cancellation is the end of an
 * attempt.
 */
async function askAboutRecord(
  provider: PaymentGatewayProvider,
  session: { providerRef: string; status: string; lastAnswer: unknown }
): Promise<PaymentGatewayStatusResult> {
  const answer = await provider.fetchStatus(session.providerRef);
  const { cancellation, raw } = answer;
  return cancellation &&
    cancelsRecordedPayment(cancellation, {
      status: session.status,
      transactionId: readMidtransTransactionId(session.lastAnswer)
    })
    ? { status: "refunded", moneyBack: cancellation.report, raw }
    : answer;
}

/**
 * The one last look before a session is expired (Issue #567). Shared by the batch
 * tick and the admin "check status" action for the same reason as
 * {@link expireSession}. Call it with NO transaction open.
 */
async function probeBeforeExpiry(
  ask: () => Promise<PaymentGatewayStatusResult>
): Promise<{
  probe: ExpiryProbe;
  answer: Pick<PaymentGatewayStatusResult, "moneyBack" | "raw">;
}> {
  try {
    const { status, ...answer } = await ask();
    return { probe: { kind: "answered", status }, answer };
  } catch (error) {
    const kind =
      error instanceof PaymentGatewayCallNotSentError
        ? "not_sent"
        : "unreachable";
    return { probe: { kind }, answer: { raw: null } };
  }
}

/** One tenant's worth of reconcile work — the job script's own per-tenant call. */
export async function reconcilePendingSessionsForTenant(
  sql: Bun.SQL,
  tenantId: string,
  now: Date,
  provider: PaymentGatewayProvider,
  providerKey: string,
  correlationId?: string
): Promise<ReconcileTickResult> {
  const result: ReconcileTickResult = {
    checked: 0,
    markedPaid: 0,
    expiredSessions: 0,
    expiredOrders: 0,
    fetchFailures: 0,
    expiryProbeFailures: 0,
    expiryDeferred: 0
  };

  // -- Step 1: expiry of sessions past expires_at, after one last look. -----
  const expired = await withTenantOrThrow(
    sql,
    tenantId,
    (tx) => listExpiredGatewaySessions(tx, tenantId, now),
    { workClass: "background_sync" }
  );

  for (const session of expired) {
    // Issue #567: the provider is asked ONE last time before the session and
    // the order are expired, because expiry destroys state and this row is
    // never looked at again (`listExpiredGatewaySessions` matches only
    // `created`/`pending`). The call runs with NO transaction open, like every
    // other provider call in this file. `domain/payment-expiry-decision.ts`
    // carries the rule and ADR-0059 D2 verbatim; the short version is that an
    // unanswered probe means UNKNOWN, and unknown is not `expired`: the dead
    // payment page is retired, the order's money claim is not.
    const { probe, answer } = await probeBeforeExpiry(() =>
      provider.fetchStatus(session.providerRef)
    );
    const decision = decideExpiry(probe);

    if (decision.kind === "defer") {
      result.expiryDeferred += 1;
      continue;
    }

    if (decision.kind === "apply") {
      // One status-mapped outcome, whichever door it came through: the same
      // function step 2 and the admin "check status" action call.
      const applied = await applyFetchedStatus(
        sql,
        tenantId,
        session,
        providerKey,
        { ...answer, status: decision.status },
        correlationId
      );
      if (applied.markedPaid) result.markedPaid += 1;
      if (applied.expiredOrder) result.expiredOrders += 1;
      continue;
    }

    // Only a provider that CONFIRMED no payment expires the order too. An
    // unknown outcome leaves it `pending_payment` for its own expiry job, a
    // new session, or a late provider fact (issue #568 still admits
    // `expired -> paid` on the session).
    const expiredNow = await expireSession(
      sql,
      tenantId,
      session,
      answer.raw,
      decision.kind === "expire_session_and_order",
      correlationId
    );
    if (expiredNow.expiredOrder) result.expiredOrders += 1;
    result.expiredSessions += 1;

    if (decision.kind === "expire_session_only") {
      result.expiryProbeFailures += 1;
      // Nothing looks at this session again, so this line is the only place that
      // tells an operator which order to ask about once the provider is back.
      log("warning", "commerce.payments.reconcile.expiry_unconfirmed", {
        correlationId,
        tenantId,
        moduleKey: "commerce",
        orderId: session.orderId,
        providerRef: session.providerRef
      });
    }
  }

  // -- Step 2: poll every still-pending, aged session. ----------------------
  const candidates = await withTenantOrThrow(
    sql,
    tenantId,
    (tx) =>
      listPendingGatewaySessionsForReconcile(
        tx,
        tenantId,
        now,
        PENDING_SESSION_AGE_MS
      ),
    { workClass: "background_sync" }
  );

  for (const session of candidates) {
    result.checked += 1;

    let fetched: PaymentGatewayStatusResult;
    try {
      fetched = await provider.fetchStatus(session.providerRef);
    } catch {
      // Timeout / breaker open / non-2xx — leave `pending`, retried next tick.
      result.fetchFailures += 1;
      continue;
    }

    const { status } = fetched;
    if (status === "pending") continue;
    if (status === "unknown_reference") {
      // Issue #569: the provider has no transaction under this reference,
      // although a session row here says it created one. Nothing is applied -
      // `unknown_reference` is not an order outcome and `applyFetchedStatus`
      // would have nothing to map it to - and nothing is destroyed either: the
      // row is left to reach its own `expires_at`, where step 1 asks again and
      // `decideExpiry` retires it. Counted with the other unresolved polls.
      result.fetchFailures += 1;
      continue;
    }

    const applied = await applyFetchedStatus(
      sql,
      tenantId,
      session,
      providerKey,
      { ...fetched, status },
      correlationId
    );
    if (applied.markedPaid) result.markedPaid += 1;
    if (applied.expiredOrder) result.expiredOrders += 1;
  }

  return result;
}

/** What the admin "Cek status" action found out about one order. */
export type OrderPaymentCheck =
  | { outcome: "no_session" }
  | {
      outcome: "checked";
      /** Where the check left the payment session, or the provider's word when it gave one that moves nothing. */
      status: string;
      /** The provider's own word; `null` when no answer came or nobody was asked (Issue #720). */
      providerStatus: PaymentGatewayFetchedStatus | "canceled" | null;
    };

/** The session calls a canceled payment `refunded` as well (Issue #712). For the person who asked, it is no refund. */
function providerWord(
  status: PaymentGatewayFetchedStatus,
  { moneyBack }: Pick<PaymentGatewayStatusResult, "moneyBack">
): PaymentGatewayFetchedStatus | "canceled" {
  return moneyBack?.kind === "cancellation" ? "canceled" : status;
}

/** The admin "Cek status" action's own scoped, single-order reconcile (Issue #113) — never the full tenant batch. */
export async function reconcileOneOrderPaymentSession(
  sql: Bun.SQL,
  tenantId: string,
  orderId: string,
  provider: PaymentGatewayProvider,
  providerKey: string,
  correlationId?: string
): Promise<OrderPaymentCheck> {
  const session = await withTenantOrThrow(
    sql,
    tenantId,
    async (tx) => {
      const rows = (await tx`
        SELECT id, order_id, provider, provider_ref, status, expires_at, raw_status
        FROM awcms_commerce_payment_gateway_sessions
        WHERE tenant_id = ${tenantId} AND order_id = ${orderId}
        ORDER BY created_at DESC
        LIMIT 1
      `) as {
        id: string;
        order_id: string;
        provider: string;
        provider_ref: string;
        status: string;
        expires_at: Date;
        raw_status: unknown;
      }[];
      const row = rows[0];
      return row
        ? {
            id: row.id,
            orderId: row.order_id,
            provider: row.provider,
            providerRef: row.provider_ref,
            status: row.status,
            expiresAt: row.expires_at,
            lastAnswer: readStoredAnswer(row.raw_status)
          }
        : null;
    },
    { workClass: "interactive" }
  );

  if (!session) return { outcome: "no_session" };
  const ask = () => askAboutRecord(provider, session);

  const now = new Date();
  if (session.expiresAt <= now) {
    // Issue #567: the same last look the batch tick takes. This was the other
    // half of the defect — the admin "Cek status" button destroyed a session,
    // and its order, without asking the provider either, and an operator
    // pressing it is often doing so BECAUSE a payment is in doubt.
    const { probe, answer } = await probeBeforeExpiry(ask);
    const decision = decideExpiry(probe);
    const providerStatus =
      probe.kind === "answered" ? providerWord(probe.status, answer) : null;

    // Nobody was asked, so there is nothing to write.
    if (decision.kind === "defer") {
      return { outcome: "checked", status: session.status, providerStatus };
    }

    if (decision.kind === "apply") {
      await applyFetchedStatus(
        sql,
        tenantId,
        session,
        providerKey,
        { ...answer, status: decision.status },
        correlationId
      );
      return { outcome: "checked", status: decision.status, providerStatus };
    }

    const { expiredSession } = await expireSession(
      sql,
      tenantId,
      session,
      answer.raw,
      decision.kind === "expire_session_and_order",
      correlationId
    );
    // The session is expired also when the probe was unknown. What the unknown
    // case does not do is expire the order. A session that was paid before stays
    // paid (Issue #568), so the answer must not call it expired.
    return {
      outcome: "checked",
      status: expiredSession ? "expired" : session.status,
      providerStatus
    };
  }

  let fetched: PaymentGatewayStatusResult;
  try {
    fetched = await ask();
  } catch {
    return { outcome: "checked", status: session.status, providerStatus: null };
  }

  const { status } = fetched;
  if (status === "unknown_reference") {
    // Issue #569: reported to the operator as-is, and nothing is written. A
    // still-live session row whose reference the provider does not know is a
    // real discrepancy worth seeing on the screen, but it is not an order
    // outcome, and the session is still inside its own validity window - step
    // 1 will ask again when it is not.
    return { outcome: "checked", status, providerStatus: status };
  }

  if (status !== "pending") {
    await applyFetchedStatus(
      sql,
      tenantId,
      session,
      providerKey,
      { ...fetched, status },
      correlationId
    );
  }

  return {
    outcome: "checked",
    status,
    providerStatus: providerWord(status, fetched)
  };
}
