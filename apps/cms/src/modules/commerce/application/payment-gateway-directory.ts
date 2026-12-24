/**
 * `awcms_commerce_payment_gateway_sessions` persistence — Issue #110
 * (contract #106's D3). The one place this module ever calls a
 * `PaymentGatewayProvider` (`../domain/payment-gateway-provider.ts`).
 *
 * ## The transaction discipline this file exists to enforce
 *
 * ADR-0006/0010/ADR-0017 D1: an external provider call must never run
 * inside an open DB transaction. `createGatewaySession` follows the same
 * three-step shape `shipping-rate-directory.ts`'s `resolveDestination`/
 * `getCourierRates` already established for this module: validate + check
 * for a reusable session in one short `withTenantOrThrow` transaction, call
 * the provider with NO transaction open, then persist the result in a
 * SECOND short transaction. Both transactions take the raw pool client
 * (`sql: Bun.SQL`), never a caller's already-open `tx` — the same reason
 * `createGatewaySession`'s own signature matches contract #106's literal
 * `(sql, tenantId, orderCode, auth)`.
 *
 * ## Idempotency
 *
 * Two independent guards, for two independent failure modes:
 *
 * 1. SEQUENTIAL double-create (the shopper double-clicks "Pay"): the first
 *    transaction's own `SELECT ... WHERE status IN ('created', 'pending')`
 *    finds the still-live session from the FIRST call and returns it
 *    without ever reaching the provider a second time.
 * 2. GENUINELLY CONCURRENT double-create (two requests both pass step 1
 *    before either commits): both call the provider (wasteful but
 *    harmless — Midtrans's own `order_id` is unique per ATTEMPT, so this
 *    never mints two live sessions at the provider for the same attempt
 *    number) and both try to INSERT; the loser's `INSERT` hits the
 *    `(provider, provider_ref)` UNIQUE constraint (`23505`) and, rather
 *    than 500ing, re-fetches and returns the winner's own row.
 */
import { getProviderCircuitBreaker } from "../../../lib/database/circuit-breaker";
import { withTenantOrThrow } from "../../../lib/database/tenant-context";
import { normalizeMoney, toCents } from "../domain/price-calculation";
import { normalizePhoneNumber } from "../domain/phone-normalisation";
import { isOrderPayable, type OrderStatus } from "../domain/order-status";
import {
  decideGatewayPurpose,
  decideLiveSessionReuse,
  type GatewaySessionPurpose
} from "../domain/gateway-deposit";
import {
  gatewaySessionStatusesThatMayMoveTo,
  isGatewaySessionStatus
} from "../domain/payment-session-status";
import type {
  PaymentGatewayFetchedStatus,
  PaymentGatewayProvider
} from "../domain/payment-gateway-provider";
import {
  readStoredAnswer,
  storableProviderAnswer
} from "../domain/provider-answer";
import { recordAuditEvent } from "../../logging/application/audit-log";
import { requireCustomerSession } from "./customer-session-auth";
import {
  failPendingGatewayAllocation,
  lockOrderAndReadSettledCents,
  openPendingGatewayAllocation,
  readOrderSettlement
} from "./payment-allocation-directory";

const POSTGRES_UNIQUE_VIOLATION = "23505";
const PROVIDER_REF_CONSTRAINT =
  "awcms_commerce_payment_gateway_sessions_provider_ref_key";
const LIVE_STATUSES = ["created", "pending"] as const;

export type GatewaySessionRecord = {
  id: string;
  orderId: string;
  provider: string;
  providerRef: string;
  redirectUrl: string;
  status: string;
  expiresAt: string;
  /** Issue #379 (ADR-0041 D1) - what the session collects: the whole total (`full`, every session before `sql/1025`), the down payment, or what remains after it. */
  purpose: GatewaySessionPurpose;
  /** The server-computed amount the session was created to collect (`numeric(14,2)`); `null` only for a session created before `sql/1025`, which reads as the order total. */
  expectedAmount: string | null;
};

export type CreateGatewaySessionAuth =
  { kind: "phone"; phone: string } | { kind: "bearer"; request: Request };

export type CreateGatewaySessionOutcome =
  | { kind: "created" | "reused"; session: GatewaySessionRecord }
  | { kind: "not_found" }
  | { kind: "unauthenticated" }
  | { kind: "not_applicable" }
  /**
   * Issue #285 (ADR-0025): money has already been received against the order
   * (`settled > 0`), so a hosted-checkout session — which charges the whole
   * order total — would double-charge the part already paid. Part-amount
   * gateway legs are deferred; the balance is settled with a manual tender.
   */
  | { kind: "partially_settled"; outstanding: string }
  /**
   * Issue #379 (ADR-0041 D1/D3): the order's current state does not admit the
   * requested purpose (a `deposit` or `balance` on a whole-total order, a
   * `balance` before the deposit is in, a `deposit` after it, ...). `allowed`
   * lists what it does admit, for the caller to offer instead.
   */
  | { kind: "purpose_not_allowed"; allowed: GatewaySessionPurpose[] }
  /**
   * Issue #379 (ADR-0041 D5.1): one live session per order. A session is still
   * `created`/`pending` but is not the one the order's present state calls for
   * (another purpose, or an amount a payment since made stale); it must end
   * before another can be created.
   */
  | { kind: "session_in_progress" }
  /**
   * Issue #569 — the provider is already holding a PAID (or refunded)
   * transaction under a reference this deployment never managed to store: the
   * acknowledgement of an earlier `createSession` was lost, so no session row
   * exists for it. No new session is created, because offering a second
   * payment page for an order that may already be paid invites the shopper to
   * pay twice, and that is a worse defect than the one being fixed.
   *
   * It claims NO ledger fact, and its name says so. Nothing here can credit
   * that money: there is no session row for the reference, so the webhook route
   * answers `ignored` (`findGatewaySessionByProviderRef` → `null`) and the
   * reconcile job has no row to scan. Writing money from a shopper's request
   * was never approved, and ADR-0059 D2 forbids guessing
   * ("An unknown outcome is settled by reconciliation … or by a human"). So it
   * is reported, audited with the reference, and settled by a human.
   */
  | {
      kind: "payment_awaiting_reconciliation";
      providerRef: string;
      providerStatus: "paid" | "refunded";
    }
  | { kind: "gateway_unavailable" };

type OrderRow = {
  id: string;
  order_code: string;
  customer_id: string;
  status: string;
  payment_method: string;
  total: string;
  customer_name: string;
  customer_phone: string;
  customer_email: string | null;
};

type SessionRow = {
  id: string;
  order_id: string;
  provider: string;
  provider_ref: string;
  redirect_url: string;
  status: string;
  expires_at: Date;
  purpose: string;
  expected_amount: string | null;
};

function toRecord(row: SessionRow): GatewaySessionRecord {
  return {
    id: row.id,
    orderId: row.order_id,
    provider: row.provider,
    providerRef: row.provider_ref,
    redirectUrl: row.redirect_url,
    status: row.status,
    expiresAt: row.expires_at.toISOString(),
    purpose: row.purpose as GatewaySessionPurpose,
    expectedAmount:
      row.expected_amount !== null ? normalizeMoney(row.expected_amount) : null
  };
}

async function fetchOrderForGateway(
  tx: Bun.SQL,
  tenantId: string,
  orderCode: string
): Promise<OrderRow | null> {
  const rows = (await tx`
    SELECT o.id, o.order_code, o.customer_id, o.status, o.payment_method, o.total,
           c.name AS customer_name, c.phone AS customer_phone, c.email AS customer_email
    FROM awcms_commerce_orders o
    JOIN awcms_commerce_customers c ON c.id = o.customer_id
    WHERE o.tenant_id = ${tenantId} AND o.order_code = ${orderCode} AND o.deleted_at IS NULL
  `) as OrderRow[];
  return rows[0] ?? null;
}

async function fetchLiveSession(
  tx: Bun.SQL,
  tenantId: string,
  orderId: string
): Promise<SessionRow | null> {
  const rows = (await tx`
    SELECT id, order_id, provider, provider_ref, redirect_url, status, expires_at, purpose, expected_amount
    FROM awcms_commerce_payment_gateway_sessions
    WHERE tenant_id = ${tenantId} AND order_id = ${orderId}
      AND status = ANY(${tx.array([...LIVE_STATUSES], "text")}::text[])
    ORDER BY created_at DESC
    LIMIT 1
  `) as SessionRow[];
  return rows[0] ?? null;
}

async function countPriorAttempts(
  tx: Bun.SQL,
  tenantId: string,
  orderId: string
): Promise<number> {
  const rows = (await tx`
    SELECT count(*)::int AS count
    FROM awcms_commerce_payment_gateway_sessions
    WHERE tenant_id = ${tenantId} AND order_id = ${orderId}
  `) as { count: number }[];
  return rows[0]?.count ?? 0;
}

type ValidateResult =
  | { kind: "reuse"; session: SessionRow }
  | {
      kind: "call_provider";
      orderId: string;
      orderCode: string;
      customerName: string;
      customerPhone: string;
      customerEmail: string | null;
      /** Issue #379: what the session collects, decided by the server under the order lock for a deposit/balance (the order total for `full`). Exactly the `gross_amount` sent to the provider. */
      expectedAmount: string;
      purpose: GatewaySessionPurpose;
      attempt: number;
    }
  | { kind: "not_found" }
  | { kind: "unauthenticated" }
  | { kind: "not_applicable" }
  | { kind: "purpose_not_allowed"; allowed: GatewaySessionPurpose[] }
  | { kind: "session_in_progress" }
  | { kind: "partially_settled"; outstanding: string };

async function validateAndCheckReuse(
  sql: Bun.SQL,
  tenantId: string,
  orderCode: string,
  auth: CreateGatewaySessionAuth,
  purpose: GatewaySessionPurpose
): Promise<ValidateResult> {
  return withTenantOrThrow(sql, tenantId, async (tx) => {
    const order = await fetchOrderForGateway(tx, tenantId, orderCode);
    if (!order) return { kind: "not_found" };

    if (auth.kind === "phone") {
      const phoneResult = normalizePhoneNumber(auth.phone);
      if (!phoneResult.valid || phoneResult.value !== order.customer_phone) {
        return { kind: "not_found" };
      }
    } else {
      const authOutcome = await requireCustomerSession(
        auth.request,
        tx,
        tenantId
      );
      if (!authOutcome.ok) return { kind: "unauthenticated" };
      if (authOutcome.account.customerId !== order.customer_id) {
        // A live bearer session, just not THIS order's owner — the same
        // neutral answer as an unknown order or a wrong phone (contract's
        // own "same neutral 404 the order-tracking route uses" rule): a
        // caller must never learn "this order exists but is not yours"
        // from a different status code than "this order code does not
        // exist at all".
        return { kind: "not_found" };
      }
    }

    // Issue #379 (ADR-0041 D1): a deposit or balance session. The expected
    // amount is computed HERE, under the order-row lock, from the ledger -
    // never from the request - and the provider is called afterwards with no
    // transaction open. A whole-total order can never reach this branch's
    // success: its `decideGatewayPurpose` admits only `full`.
    if (purpose !== "full") {
      const locked = await lockOrderAndReadSettledCents(tx, tenantId, order.id);
      if (!locked) return { kind: "not_found" };
      const decision = decideGatewayPurpose(
        {
          status: locked.header.status as OrderStatus,
          total: locked.header.total,
          paymentMethod: locked.header.paymentMethod,
          dpAmount: locked.header.dpAmount
        },
        locked.settledCents,
        purpose
      );
      if (!decision.ok) {
        return { kind: "purpose_not_allowed", allowed: decision.allowed };
      }

      // One live session per order (ADR-0041 D5.1). The still-live session is
      // handed back only when it is exactly the one this request would create;
      // a different purpose, or an amount a payment since made stale, must
      // end first (it expires or is paid) - never a second live session.
      const live = await fetchLiveSession(tx, tenantId, order.id);
      if (live) {
        return decideLiveSessionReuse(
          { purpose: live.purpose, expectedAmount: live.expected_amount },
          { purpose: decision.purpose, expectedAmount: decision.expectedAmount }
        ) === "reuse"
          ? { kind: "reuse", session: live }
          : { kind: "session_in_progress" };
      }

      const priorAttempts = await countPriorAttempts(tx, tenantId, order.id);
      return {
        kind: "call_provider",
        orderId: order.id,
        orderCode: order.order_code,
        customerName: order.customer_name,
        customerPhone: order.customer_phone,
        customerEmail: order.customer_email,
        expectedAmount: decision.expectedAmount,
        purpose: decision.purpose,
        attempt: priorAttempts + 1
      };
    }

    if (
      order.payment_method !== "gateway" ||
      !isOrderPayable(order.status as OrderStatus)
    ) {
      return { kind: "not_applicable" };
    }

    // Issue #285: a session charges `order.total`, so it must never be
    // created OR handed back for an order that already holds received money.
    const settlement = await readOrderSettlement(tx, tenantId, order.id);
    if (settlement && toCents(settlement.view.settled) > 0n) {
      return {
        kind: "partially_settled",
        outstanding: settlement.view.outstanding
      };
    }

    const live = await fetchLiveSession(tx, tenantId, order.id);
    if (live) return { kind: "reuse", session: live };

    const priorAttempts = await countPriorAttempts(tx, tenantId, order.id);

    return {
      kind: "call_provider",
      orderId: order.id,
      orderCode: order.order_code,
      customerName: order.customer_name,
      customerPhone: order.customer_phone,
      customerEmail: order.customer_email,
      expectedAmount: normalizeMoney(order.total),
      purpose: "full",
      attempt: priorAttempts + 1
    };
  });
}

/**
 * Issue #569 — how many references the probe loop will step over before it
 * gives up. Small on purpose: each step is a provider round trip inside the
 * shopper's own request, and more than a couple of orphaned references for one
 * order is a condition another attempt will not fix. Reaching the bound answers
 * `gateway_unavailable`, the same as an unanswered probe.
 */
const MAX_ORPHAN_PROBES = 3;

type FreeAttempt =
  | { kind: "free"; attempt: number }
  | { kind: "settled"; providerRef: string; status: "paid" | "refunded" }
  | { kind: "unknown" };

/**
 * Issue #569 — the lowest attempt number at or above `from` whose reference the
 * provider is not already holding.
 *
 * `countPriorAttempts` derives the attempt from STORED session rows, so an
 * earlier create whose acknowledgement was lost left the attempt where it was
 * while the provider kept the reference. A provider that refuses a repeated
 * order id (Midtrans Snap: "order_id has already been taken") then refuses
 * every retry for ever, and the order can never obtain a session again — the
 * liveness defect of test "A2c".
 *
 * What each answer means here, and why phase 1 of this issue had to land first:
 *
 *   - `unknown_reference` — the provider does not hold it. FREE, and this is
 *     the answer every ordinary first create gets. Before phase 1 this arrived
 *     either as `pending` (so the loop would have advanced the attempt on every
 *     create, for ever) or as a thrown error that also tripped the circuit
 *     breaker (so every create would have answered `gateway_unavailable`).
 *     Neither could be told from a real orphan, which is why this loop could
 *     not exist before.
 *   - `pending` — the provider holds it, unpaid: an orphan. That number is
 *     spent; try the next.
 *   - `expired` / `failed` — the provider has finished with it, so the number is
 *     reusable. This is what keeps an ordinary retry from burning attempts.
 *   - `paid` / `refunded` — money. Stop; the caller reports it.
 *   - a thrown error — unknown. Stop WITHOUT advancing: see the call site.
 *
 * Runs with no transaction open, and makes no call at all for an adapter
 * without `referenceFor`.
 */
async function findFreeAttempt(
  provider: PaymentGatewayProvider,
  orderCode: string,
  from: number
): Promise<FreeAttempt> {
  if (!provider.referenceFor) return { kind: "free", attempt: from };

  let attempt = from;
  for (let probe = 0; probe < MAX_ORPHAN_PROBES; probe += 1) {
    const providerRef = provider.referenceFor(orderCode, attempt);
    if (providerRef === null) return { kind: "free", attempt };

    let status: PaymentGatewayFetchedStatus;
    try {
      status = (await provider.fetchStatus(providerRef)).status;
    } catch {
      return { kind: "unknown" };
    }

    switch (status) {
      case "unknown_reference":
      case "expired":
      case "failed":
        return { kind: "free", attempt };
      case "paid":
      case "refunded":
        return { kind: "settled", providerRef, status };
      case "pending":
        attempt += 1;
        break;
    }
  }

  // Too many orphaned references for one order to walk past inside a request.
  return { kind: "unknown" };
}

/**
 * `createGatewaySession(sql, tenantId, orderCode, auth)` — contract #106's
 * own signature. `provider` is resolved by the caller (the route), not this
 * function, so a `503 GATEWAY_UNAVAILABLE` (no provider configured at all)
 * never needs to open a transaction first.
 *
 * `purpose` (Issue #379, ADR-0041) defaults to `full`, the whole-total
 * session every order without a deposit uses and the path this function
 * followed before that issue, unchanged. `deposit` / `balance` are only
 * admitted for a down-payment order in the matching state; the amount they
 * collect is computed here, never supplied by the caller.
 */
export async function createGatewaySession(
  sql: Bun.SQL,
  tenantId: string,
  orderCode: string,
  auth: CreateGatewaySessionAuth,
  provider: PaymentGatewayProvider,
  providerKey: "midtrans" | "log",
  purpose: GatewaySessionPurpose = "full"
): Promise<CreateGatewaySessionOutcome> {
  const validated = await validateAndCheckReuse(
    sql,
    tenantId,
    orderCode,
    auth,
    purpose
  );

  if (validated.kind === "not_found") return { kind: "not_found" };
  if (validated.kind === "unauthenticated") return { kind: "unauthenticated" };
  if (validated.kind === "not_applicable") return { kind: "not_applicable" };
  if (validated.kind === "partially_settled") return validated;
  if (validated.kind === "purpose_not_allowed") return validated;
  if (validated.kind === "session_in_progress") return validated;
  if (validated.kind === "reuse") {
    return { kind: "reused", session: toRecord(validated.session) };
  }

  // -- Step past references the provider already holds (Issue #569). --------
  //
  // Asked BEFORE the create, with no transaction open. It runs even for the
  // first attempt, because the defect is precisely that `countPriorAttempts`
  // reads 0 while the provider is holding `${orderCode}-1`.
  const attempt = await findFreeAttempt(
    provider,
    validated.orderCode,
    validated.attempt
  );

  if (attempt.kind === "settled") {
    // A payment appears to exist for this order under a reference nothing here
    // can settle. No second payment page, and no money is written from this
    // request path (never approved; ADR-0059 D2 forbids guessing). One audit
    // row carries the reference, so an operator has a surface to work from.
    await withTenantOrThrow(sql, tenantId, async (tx) => {
      await recordAuditEvent(tx, {
        tenantId,
        actorTenantUserId: undefined,
        moduleKey: "commerce",
        action: "update",
        resourceType: "order",
        resourceId: validated.orderId,
        message: `Gateway session NOT created for order ${validated.orderCode}: ${providerKey} already reports '${attempt.status}' for reference ${attempt.providerRef}, which this deployment holds no session row for (a lost createSession acknowledgement). The payment awaits manual settlement; no money was recorded.`,
        attributes: {
          orderCode: validated.orderCode,
          provider: providerKey,
          providerRef: attempt.providerRef,
          providerStatus: attempt.status,
          reason: "orphaned_provider_reference"
        }
      });
    });

    return {
      kind: "payment_awaiting_reconciliation",
      providerRef: attempt.providerRef,
      providerStatus: attempt.status
    };
  }

  if (attempt.kind === "unknown") {
    // A probe this deployment could not complete, or too many orphans to walk
    // past. The attempt is NOT advanced: minting a new reference while the
    // provider may still be holding the old one is how a shopper ends up with
    // two live payment pages for one order.
    return { kind: "gateway_unavailable" };
  }

  if (attempt.attempt > validated.attempt) {
    // Issue #569: the provider IS holding one or more earlier references as
    // `pending`, and this request walked past them. Advancing is right — an
    // orphaned reference's redirect URL was in the `createSession` response
    // that was lost, so nobody can reach that page, and the shopper ends up
    // with ONE reachable payment page rather than two.
    //
    // What it leaves behind is a slot that stays payable at the provider until
    // that reference lapses by itself, and nothing else in this system records
    // it: the reconcile job scans session ROWS, and a reference that was never
    // persisted has none. So the audit trail is the only operator surface, and
    // it names every reference walked past — enough to cancel one at the
    // provider if a deployment's configuration can put a payment page in front
    // of a shopper through any channel other than our own response.
    const skipped: string[] = [];
    for (
      let earlier = validated.attempt;
      earlier < attempt.attempt;
      earlier += 1
    ) {
      const orphan = provider.referenceFor?.(validated.orderCode, earlier);
      if (orphan) skipped.push(orphan);
    }
    await withTenantOrThrow(sql, tenantId, async (tx) => {
      await recordAuditEvent(tx, {
        tenantId,
        actorTenantUserId: undefined,
        moduleKey: "commerce",
        action: "update",
        resourceType: "order",
        resourceId: validated.orderId,
        message: `Gateway session for order ${validated.orderCode} stepped past ${skipped.length} provider reference(s) ${providerKey} still reports as 'pending' (${skipped.join(", ")}). Each was orphaned by a lost createSession acknowledgement and remains payable at the provider until it lapses; no session row exists for any of them.`,
        attributes: {
          orderCode: validated.orderCode,
          provider: providerKey,
          skippedProviderRefs: skipped,
          attempt: attempt.attempt,
          reason: "orphaned_provider_reference_skipped"
        }
      });
    });
  }

  // -- Provider call — NO transaction open (ADR-0006/0010/ADR-0017 D1). ----
  const breaker = getProviderCircuitBreaker(`commerce-${providerKey}`);
  let created: Awaited<ReturnType<PaymentGatewayProvider["createSession"]>>;
  try {
    created = await provider.createSession({
      orderCode: validated.orderCode,
      attempt: attempt.attempt,
      grossAmount: validated.expectedAmount,
      customerName: validated.customerName,
      customerPhone: validated.customerPhone,
      customerEmail: validated.customerEmail
    });
  } catch {
    return { kind: "gateway_unavailable" };
  }
  void breaker; // the adapter itself owns breaker bookkeeping; referenced here only to keep the provider-family key visible to a reader of this file.

  // -- Persist — second, independent short transaction. --------------------
  try {
    return await withTenantOrThrow(sql, tenantId, async (tx) => {
      if (validated.purpose === "full") {
        // Serialise with a concurrent create for this order (the deposit/balance
        // branch below takes the same lock via `lockOrderAndReadSettledCents`).
        await tx`
          SELECT id FROM awcms_commerce_orders
          WHERE tenant_id = ${tenantId} AND id = ${validated.orderId}
          FOR UPDATE
        `;
        // Re-check: a payment may have been recorded while the provider call
        // was in flight (no lock is held across it). Nothing is inserted, so
        // the provider-side session is simply never used.
        const recheck = await readOrderSettlement(
          tx,
          tenantId,
          validated.orderId
        );
        if (recheck && toCents(recheck.view.settled) > 0n) {
          return {
            kind: "partially_settled" as const,
            outstanding: recheck.view.outstanding
          };
        }
      } else {
        // Issue #379: the same re-check for a deposit/balance, under the lock.
        // If the ledger moved while the provider call was in flight, the
        // amount the provider was given is no longer what the order calls
        // for: nothing is inserted and the provider-side session is never used.
        const locked = await lockOrderAndReadSettledCents(
          tx,
          tenantId,
          validated.orderId
        );
        const decision = locked
          ? decideGatewayPurpose(
              {
                status: locked.header.status as OrderStatus,
                total: locked.header.total,
                paymentMethod: locked.header.paymentMethod,
                dpAmount: locked.header.dpAmount
              },
              locked.settledCents,
              validated.purpose
            )
          : null;
        if (!decision || !decision.ok) {
          return {
            kind: "purpose_not_allowed" as const,
            allowed: decision && !decision.ok ? decision.allowed : []
          };
        }
        if (decision.expectedAmount !== validated.expectedAmount) {
          return { kind: "session_in_progress" as const };
        }
      }

      // One live session per order (ADR-0041 D5.1), re-checked under the
      // order-row lock taken above: two requests can both pass the validate
      // step while no session exists, and each calls the provider with no
      // lock held. The later persist must not insert a second live session -
      // it hands back the first when it is the very session this request
      // would have made, else reports one in progress. The provider-side
      // session this request created is simply never used.
      const liveNow = await fetchLiveSession(tx, tenantId, validated.orderId);
      if (liveNow) {
        return decideLiveSessionReuse(
          { purpose: liveNow.purpose, expectedAmount: liveNow.expected_amount },
          {
            purpose: validated.purpose,
            expectedAmount: validated.expectedAmount
          }
        ) === "reuse"
          ? { kind: "reused" as const, session: toRecord(liveNow) }
          : { kind: "session_in_progress" as const };
      }
      const rows = (await tx`
        INSERT INTO awcms_commerce_payment_gateway_sessions (
          tenant_id, order_id, provider, provider_ref, redirect_url, status, expires_at,
          purpose, expected_amount
        )
        VALUES (
          ${tenantId}, ${validated.orderId}, ${providerKey}, ${created.providerRef},
          ${created.redirectUrl}, 'pending', ${created.expiresAt},
          ${validated.purpose}, ${validated.expectedAmount}
        )
        RETURNING id, order_id, provider, provider_ref, redirect_url, status, expires_at, purpose, expected_amount
      `) as SessionRow[];

      // Issue #285 (ADR-0025): the in-flight leg of the payment-allocation
      // ledger. Pending — it counts toward nothing until the verified
      // webhook/reconcile outcome resolves it — and written here, in the
      // persist transaction AFTER the provider call returned, never during it.
      await openPendingGatewayAllocation(tx, tenantId, {
        orderId: validated.orderId,
        amount: validated.expectedAmount,
        provider: providerKey,
        providerReference: created.providerRef
      });

      return { kind: "created", session: toRecord(rows[0]!) };
    });
  } catch (error) {
    const isCollision =
      error instanceof Bun.SQL.PostgresError &&
      String(error.errno) === POSTGRES_UNIQUE_VIOLATION &&
      error.constraint === PROVIDER_REF_CONSTRAINT;
    if (!isCollision) throw error;

    // A genuinely concurrent create won the (provider, provider_ref) race —
    // re-fetch and hand back ITS row rather than 500ing.
    return withTenantOrThrow(sql, tenantId, async (tx) => {
      const rows = (await tx`
        SELECT id, order_id, provider, provider_ref, redirect_url, status, expires_at, purpose, expected_amount
        FROM awcms_commerce_payment_gateway_sessions
        WHERE tenant_id = ${tenantId} AND provider = ${providerKey} AND provider_ref = ${created.providerRef}
      `) as SessionRow[];

      if (!rows[0]) throw error; // Should be unreachable — the row that just lost this INSERT must exist.
      return { kind: "reused", session: toRecord(rows[0]) };
    });
  }
}

// ---------------------------------------------------------------------------
// Issue #113 (contract #106's D2) — webhook intake / reconcile job's own
// reads and status writes against this table. None of these call the
// provider (that stays the webhook route's and the reconcile job's own
// concern, per `PaymentGatewayProvider`'s own header) — this file only ever
// persists a status a caller already obtained.
// ---------------------------------------------------------------------------

export type LockedGatewaySession = GatewaySessionRecord & {
  /** What the provider last said about the session. */
  lastAnswer: unknown;
};

/**
 * The webhook route's own lookup — `(tenant, provider, providerRef)` uniquely
 * identifies one session (`sql/926`'s own UNIQUE index). The row stays locked
 * until the transaction ends, so of two notices about one payment the second
 * one sees what the first one wrote (Issue #712).
 */
export async function findGatewaySessionByProviderRef(
  tx: Bun.SQL,
  tenantId: string,
  provider: string,
  providerRef: string
): Promise<LockedGatewaySession | null> {
  const rows = (await tx`
    SELECT id, order_id, provider, provider_ref, redirect_url, status, expires_at, purpose, expected_amount,
           raw_status
    FROM awcms_commerce_payment_gateway_sessions
    WHERE tenant_id = ${tenantId} AND provider = ${provider} AND provider_ref = ${providerRef}
    FOR NO KEY UPDATE
  `) as (SessionRow & { raw_status: unknown })[];
  const row = rows[0];
  return row
    ? { ...toRecord(row), lastAnswer: readStoredAnswer(row.raw_status) }
    : null;
}

export type UpdateGatewaySessionStatusResult =
  | { applied: true }
  /**
   * Issue #568: the row's status already claims as much as (or more than) the
   * one reported, so NOTHING was written — not the status, not `raw_status`,
   * not `last_checked_at`. A late `pending` or `expired` callback for a session
   * the provider has already settled lands here. A row that does not exist at
   * all (another tenant's id) is indistinguishable and reported the same way;
   * every caller holds a session row it read in the same transaction, so that
   * case does not arise.
   */
  | { applied: false; reason: "status_not_forward" };

/**
 * Persists a new session status (webhook intake / reconcile job's own
 * mapped outcome). `rawStatus` is the provider's own untrusted response
 * body, stored for operator debugging. Only the number and the cancellation of
 * the transaction it is about are read back, to tell whether a payment on record
 * was canceled later (Issue #712).
 *
 * Issue #568: a session status only moves FORWARD
 * (`../domain/payment-session-status.ts`, and `sql/1026` as the database
 * floor). The rule is the `WHERE` predicate of the statement below rather than
 * a read followed by a write, so a webhook racing the reconcile tick cannot
 * read a stale status and then write over the winner's. A refused transition is
 * a zero-row UPDATE, never an error: the caller decides what it means, and
 * since the `failed`/`expired` ledger resolution below is already gated on
 * `updated[0]`, a refusal has no side effect at all.
 */
export async function updateGatewaySessionStatus(
  tx: Bun.SQL,
  tenantId: string,
  sessionId: string,
  status: string,
  rawStatus: unknown
): Promise<UpdateGatewaySessionStatusResult> {
  if (!isGatewaySessionStatus(status)) {
    // Not a caller's runtime concern: every caller maps a
    // `PaymentGatewayStatus` (or the literal `failed`/`expired` of its own
    // guard), and `sql/926`'s CHECK would refuse anything else anyway. Thrown
    // rather than returned so a new status value fails loudly in one place.
    throw new Error(`unknown gateway session status: ${status}`);
  }

  const movableFrom = gatewaySessionStatusesThatMayMoveTo(status);

  const updated = (await tx`
    UPDATE awcms_commerce_payment_gateway_sessions
    SET status = ${status},
        raw_status = ${storableProviderAnswer(rawStatus)}::jsonb,
        last_checked_at = now(),
        updated_at = now()
    WHERE tenant_id = ${tenantId} AND id = ${sessionId}
      AND status = ANY(${tx.array([...movableFrom], "text")}::text[])
    RETURNING provider, provider_ref
  `) as { provider: string; provider_ref: string }[];

  // Issue #285: a session that ended without a payment resolves its pending
  // ledger leg to `failed` (an expired/failed leg never counted toward
  // settlement; this only makes the ledger say what happened). `paid` is
  // resolved by `markOrderPaidBySystem`, never here.
  if ((status === "failed" || status === "expired") && updated[0]) {
    await failPendingGatewayAllocation(
      tx,
      tenantId,
      updated[0].provider,
      updated[0].provider_ref
    );
  }

  return updated[0]
    ? { applied: true }
    : { applied: false, reason: "status_not_forward" };
}

export type PendingGatewaySessionForReconcile = {
  id: string;
  orderId: string;
  provider: string;
  providerRef: string;
  expiresAt: Date;
};

/**
 * `commerce:payments:reconcile`'s own scan (Issue #113): every session in
 * `pending` older than `olderThanMs` and not past its own `expires_at`, for
 * tenant `tenantId`. A session past it belongs to `listExpiredGatewaySessions`,
 * and one that step 1 had to defer must not be asked about twice in one run or
 * take a place from a session that is still open (Issue #683). `FOR UPDATE
 * SKIP LOCKED` the same way `listExpirableOrderIds` bounds the expiry job's
 * own scan, so two overlapping reconcile ticks (or the job racing an
 * inbound webhook that is about to mark the same session `paid`) never
 * double-process a row.
 */
export async function listPendingGatewaySessionsForReconcile(
  tx: Bun.SQL,
  tenantId: string,
  now: Date,
  olderThanMs: number,
  limit = 200
): Promise<PendingGatewaySessionForReconcile[]> {
  const cutoff = new Date(now.getTime() - olderThanMs);
  const rows = (await tx`
    SELECT id, order_id, provider, provider_ref, expires_at
    FROM awcms_commerce_payment_gateway_sessions
    WHERE tenant_id = ${tenantId}
      AND status = 'pending'
      AND created_at <= ${cutoff}
      AND expires_at > ${now}
    ORDER BY created_at ASC
    LIMIT ${limit}
    FOR UPDATE SKIP LOCKED
  `) as {
    id: string;
    order_id: string;
    provider: string;
    provider_ref: string;
    expires_at: Date;
  }[];

  return rows.map((row) => ({
    id: row.id,
    orderId: row.order_id,
    provider: row.provider,
    providerRef: row.provider_ref,
    expiresAt: row.expires_at
  }));
}

/**
 * Every session past `expires_at` that is still `created`/`pending` — the
 * candidates for step 1 of `application/payment-reconcile.ts`.
 *
 * Issue #567: these are candidates for expiry, NOT a verdict. Issue #113's own
 * "expire past expires_at either way" rule is reversed — the job asks the
 * provider one last time per row first, because expiry destroys state and this
 * query never matches the row again once it is no longer `created`/`pending`.
 * The decision is `../domain/payment-expiry-decision.ts`; this function only
 * finds the rows.
 */
export async function listExpiredGatewaySessions(
  tx: Bun.SQL,
  tenantId: string,
  now: Date,
  limit = 200
): Promise<PendingGatewaySessionForReconcile[]> {
  const rows = (await tx`
    SELECT id, order_id, provider, provider_ref, expires_at
    FROM awcms_commerce_payment_gateway_sessions
    WHERE tenant_id = ${tenantId}
      AND status = ANY(${tx.array([...LIVE_STATUSES], "text")}::text[])
      AND expires_at <= ${now}
    ORDER BY expires_at ASC
    LIMIT ${limit}
    FOR UPDATE SKIP LOCKED
  `) as {
    id: string;
    order_id: string;
    provider: string;
    provider_ref: string;
    expires_at: Date;
  }[];

  return rows.map((row) => ({
    id: row.id,
    orderId: row.order_id,
    provider: row.provider,
    providerRef: row.provider_ref,
    expiresAt: row.expires_at
  }));
}

/** Fetches one gateway session by its own id, tenant-scoped — the admin "Cek status" action's own single-row lookup. */
export async function findGatewaySessionById(
  tx: Bun.SQL,
  tenantId: string,
  sessionId: string
): Promise<GatewaySessionRecord | null> {
  const rows = (await tx`
    SELECT id, order_id, provider, provider_ref, redirect_url, status, expires_at, purpose, expected_amount
    FROM awcms_commerce_payment_gateway_sessions
    WHERE tenant_id = ${tenantId} AND id = ${sessionId}
  `) as SessionRow[];
  return rows[0] ? toRecord(rows[0]) : null;
}

/** The order detail admin screen's own read — the most recent session for one order, plus every payment event, oldest first. */
export type PaymentEventSummary = {
  id: string;
  provider: string;
  eventKey: string;
  outcome: string;
  receivedAt: string;
};

export async function fetchLatestGatewaySessionForOrder(
  tx: Bun.SQL,
  tenantId: string,
  orderId: string
): Promise<GatewaySessionRecord | null> {
  const rows = (await tx`
    SELECT id, order_id, provider, provider_ref, redirect_url, status, expires_at, purpose, expected_amount
    FROM awcms_commerce_payment_gateway_sessions
    WHERE tenant_id = ${tenantId} AND order_id = ${orderId}
    ORDER BY created_at DESC
    LIMIT 1
  `) as SessionRow[];
  return rows[0] ? toRecord(rows[0]) : null;
}

export async function listPaymentEventsForOrder(
  tx: Bun.SQL,
  tenantId: string,
  orderId: string
): Promise<PaymentEventSummary[]> {
  const rows = (await tx`
    SELECT id, provider, event_key, outcome, received_at
    FROM awcms_commerce_payment_events
    WHERE tenant_id = ${tenantId} AND order_id = ${orderId}
    ORDER BY received_at DESC
    LIMIT 100
  `) as {
    id: string;
    provider: string;
    event_key: string;
    outcome: string;
    received_at: Date;
  }[];

  return rows.map((row) => ({
    id: row.id,
    provider: row.provider,
    eventKey: row.event_key,
    outcome: row.outcome,
    receivedAt: row.received_at.toISOString()
  }));
}
