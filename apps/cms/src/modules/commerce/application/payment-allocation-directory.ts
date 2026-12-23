/**
 * Payment-allocation ledger — the SQL half of Issue #285 (epic #281,
 * ADR-0025). `domain/payment-allocation.ts` decides what a set of ledger rows
 * MEANS; this file stores them, sums them, and keeps the order's cached
 * `payment_status` honest. Every function takes the caller's tenant
 * transaction (`tx`, RLS scoped, `app.current_tenant_id` already set) and
 * makes NO provider/network call (ADR-0006: provider calls never sit inside
 * a DB transaction) — the gateway legs are only ever RESOLVED here from a
 * status another path already obtained.
 *
 * ## The one write path, and the order-row lock
 *
 * Every function that adds a ledger row first locks the ORDER row
 * (`SELECT ... FOR UPDATE`), then reads the ledger, validates, inserts,
 * recomputes. The lock is what makes two genuinely concurrent "final
 * allocation" requests safe: the second waits for the first to commit, then
 * sees the first's row, and its own overpayment check fails — it can never
 * over-settle an order, nor release it twice. Lock order is always
 * order -> ledger rows, in every function, so two paths can never deadlock
 * each other. The unique `(tenant_id, source_key)` index is the independent
 * second guard (`sql/940`): even a bug that skipped the lock cannot insert
 * the same logical payment twice.
 *
 * ## Order lifecycle stays the order-status machine's business
 *
 * When settlement reaches the order's release threshold
 * ({@link hasReachedRelease}), the order must move `pending_payment ->
 * paid`. This file does NOT fork that transition: it is handed a
 * {@link ReleaseOrderFn} by the caller (always a thin wrapper over
 * `order-directory.ts`'s `transitionOrderStatus`, so the status timestamp,
 * `order_events` row, audit event and `order.paid`/`order.status_changed`
 * domain events are exactly the ones every other path produces). Taking it as
 * a parameter — rather than importing `order-directory.ts` — keeps the import
 * graph one-way (`order-directory` imports this file for the confirmation /
 * gateway paths).
 *
 * ## Reversals never move the lifecycle backwards
 *
 * A reversal lowers `settled` and re-derives `payment_status`
 * (`paid -> partially_paid`, or `refunded` when everything went back); the
 * order stays `paid`/`processing`/... Cancelling fulfilment because money
 * went back is a human decision (`domain/order-status.ts`'s header).
 */
import { recordAuditEvent } from "../../logging/application/audit-log";
import { utcMicrosecondTextSql } from "../../_shared/keyset-pagination";
import {
  checkReversalRegisterSession,
  resolveRegisterSessionStamp
} from "./register-session-stamp";
import { appendDomainEvent } from "../../domain-event-runtime/application/append-domain-event";
import {
  fromCents,
  normalizeMoney,
  toCents
} from "../domain/price-calculation";
import {
  COMMERCE_EVENT_VERSION,
  COMMERCE_ORDER_AGGREGATE_TYPE,
  COMMERCE_ORDER_SETTLED_EVENT_TYPE,
  COMMERCE_PAYMENT_RECORDED_EVENT_TYPE,
  COMMERCE_PAYMENT_REVERSED_EVENT_TYPE
} from "../domain/commerce-events";
import {
  checkStoredValueRedeemable,
  checkStoredValueRefundable,
  redeemForAllocation,
  refundForReversal,
  type StoredValueRedeemRefusal,
  type StoredValueRefundRefusal
} from "./stored-value-ledger";
import {
  isStoredValueTender,
  maskStoredValueCode
} from "../domain/stored-value";
import { isDepositOrder } from "../domain/gateway-deposit";
import {
  computeSettlement,
  deriveSettledAt,
  derivePaymentStatus,
  hasReachedRelease,
  releaseThresholdCents,
  orderPaymentMethodToTender,
  OverpaymentError,
  toSettlementView,
  type LedgerRow,
  type SettledAtRow,
  type PaymentAllocationKind,
  type PaymentAllocationSource,
  type PaymentAllocationStatus,
  type PaymentTenderType,
  type Settlement,
  type SettlementPaymentStatus,
  type SettlementView
} from "../domain/payment-allocation";

const AUDIT_MODULE_KEY = "commerce";
const AUDIT_RESOURCE_TYPE = "payment_allocation";
const PRODUCER_MODULE = "commerce";

// ---------------------------------------------------------------------------
// Types
// ---------------------------------------------------------------------------

/** Who recorded the leg: a tenant user (staff), or the platform itself (webhook/reconcile/backfill). */
export type AllocationActor =
  { kind: "tenant_user"; tenantUserId: string } | { kind: "system" };

/** Moves the order `pending_payment -> paid` through the order-status machine; supplied by the caller. */
export type ReleaseOrderFn = (note: string) => Promise<void>;

export type PaymentAllocationRecord = {
  id: string;
  orderId: string;
  kind: PaymentAllocationKind;
  reversesAllocationId: string | null;
  tenderType: PaymentTenderType;
  /** Applied to the order, `numeric(14,2)` string. */
  amount: string;
  status: PaymentAllocationStatus;
  provider: string | null;
  providerReference: string | null;
  /** Cash leg only. */
  tenderedAmount: string | null;
  /** Cash leg only. */
  changeAmount: string | null;
  note: string | null;
  source: PaymentAllocationSource;
  actorKind: "tenant_user" | "system";
  actorTenantUserId: string | null;
  createdAt: string;
  settledAt: string | null;
  /**
   * Issue #288 (ADR-0030) — the gift-card / store-credit account a
   * `gift_card`/`store_credit` leg drew from (or a reversal returned value
   * to); `null` for every other tender. Only the MASKED code is ever shown —
   * the plaintext is never stored.
   */
  storedValue: {
    accountId: string;
    kind: "gift_card" | "store_credit";
    maskedCode: string;
  } | null;
};

type AllocationRow = {
  id: string;
  order_id: string;
  kind: string;
  reverses_allocation_id: string | null;
  tender_type: string;
  amount: string;
  status: string;
  provider: string | null;
  provider_reference: string | null;
  tendered_amount: string | null;
  change_amount: string | null;
  note: string | null;
  source: string;
  actor_kind: string;
  actor_tenant_user_id: string | null;
  created_at: Date;
  settled_at: Date | null;
  stored_value_account_id: string | null;
};

const ALLOCATION_COLUMNS = `id, order_id, kind, reverses_allocation_id, tender_type, amount, status,
  provider, provider_reference, tendered_amount, change_amount, note, source,
  actor_kind, actor_tenant_user_id, created_at, settled_at, stored_value_account_id`;

/** Sync mapping WITHOUT the masked code (see {@link hydrateStoredValue}). */
function toRecord(row: AllocationRow): PaymentAllocationRecord {
  return {
    id: row.id,
    orderId: row.order_id,
    kind: row.kind as PaymentAllocationKind,
    reversesAllocationId: row.reverses_allocation_id,
    tenderType: row.tender_type as PaymentTenderType,
    amount: normalizeMoney(row.amount),
    status: row.status as PaymentAllocationStatus,
    provider: row.provider,
    providerReference: row.provider_reference,
    tenderedAmount:
      row.tendered_amount !== null ? normalizeMoney(row.tendered_amount) : null,
    changeAmount:
      row.change_amount !== null ? normalizeMoney(row.change_amount) : null,
    note: row.note,
    source: row.source as PaymentAllocationSource,
    actorKind: row.actor_kind as "tenant_user" | "system",
    actorTenantUserId: row.actor_tenant_user_id,
    createdAt: row.created_at.toISOString(),
    settledAt: row.settled_at ? row.settled_at.toISOString() : null,
    storedValue: row.stored_value_account_id
      ? {
          accountId: row.stored_value_account_id,
          kind: row.tender_type as "gift_card" | "store_credit",
          maskedCode: ""
        }
      : null
  };
}

/**
 * Fills in the MASKED code of every stored-value leg in one query (never the
 * plaintext — it is not stored anywhere). A no-op for a ledger without one.
 */
async function hydrateStoredValue(
  tx: Bun.SQL,
  tenantId: string,
  records: PaymentAllocationRecord[]
): Promise<PaymentAllocationRecord[]> {
  const ids = [
    ...new Set(
      records.flatMap((record) =>
        record.storedValue ? [record.storedValue.accountId] : []
      )
    )
  ];
  if (ids.length === 0) return records;
  const rows = (await tx`
    SELECT id, code_last4
    FROM awcms_commerce_stored_value_accounts
    WHERE tenant_id = ${tenantId} AND id = ANY(${tx.array(ids, "uuid")}::uuid[])
  `) as { id: string; code_last4: string }[];
  const last4 = new Map(rows.map((row) => [row.id, row.code_last4]));
  for (const record of records) {
    if (record.storedValue) {
      record.storedValue.maskedCode = maskStoredValueCode(
        last4.get(record.storedValue.accountId) ?? "????"
      );
    }
  }
  return records;
}

export type OrderLedgerHeader = {
  id: string;
  orderCode: string;
  status: string;
  total: string;
  paymentMethod: string;
  dpAmount: string | null;
  paymentStatus: string;
  /** Issue #284 — the register session a POS sale was rung up in (`null` otherwise). */
  registerSessionId: string | null;
};

/**
 * Locks the order row and returns the columns settlement needs.
 *
 * `FOR NO KEY UPDATE`, deliberately NOT `FOR UPDATE`: every child insert that
 * has a foreign key to the order (a `payment_events` row, a ledger row)
 * takes `FOR KEY SHARE` on it, which `FOR UPDATE` conflicts with. The webhook
 * path inserts its event row (key-share on the order) and updates the gateway
 * session BEFORE it reaches this lock, so a concurrent delivery holding the
 * session row while waiting for a full `FOR UPDATE` against the first one's
 * key-share is a textbook deadlock — found by the genuinely-concurrent
 * webhook test. `FOR NO KEY UPDATE` still conflicts with itself (so ledger
 * writers serialise, which is the whole point) and with a plain `UPDATE` of
 * the row, but coexists with key-share, so FK checks never block it.
 * `null` for an unknown/soft-deleted/other-tenant order (RLS + the explicit
 * `tenant_id` filter) — one answer for all three, never distinguishable.
 */
export async function lockOrderForSettlement(
  tx: Bun.SQL,
  tenantId: string,
  orderId: string
): Promise<OrderLedgerHeader | null> {
  const rows = (await tx`
    SELECT id, order_code, status, total, payment_method, dp_amount, payment_status,
           register_session_id
    FROM awcms_commerce_orders
    WHERE tenant_id = ${tenantId} AND id = ${orderId} AND deleted_at IS NULL
    FOR NO KEY UPDATE
  `) as {
    id: string;
    order_code: string;
    status: string;
    total: string;
    payment_method: string;
    dp_amount: string | null;
    payment_status: string;
    register_session_id: string | null;
  }[];
  const row = rows[0];
  if (!row) return null;
  return {
    id: row.id,
    orderCode: row.order_code,
    status: row.status,
    total: normalizeMoney(row.total),
    paymentMethod: row.payment_method,
    dpAmount: row.dp_amount !== null ? normalizeMoney(row.dp_amount) : null,
    paymentStatus: row.payment_status,
    registerSessionId: row.register_session_id
  };
}

async function readLedgerRows(
  tx: Bun.SQL,
  tenantId: string,
  orderId: string
): Promise<LedgerRow[]> {
  const rows = (await tx`
    SELECT kind, status, amount
    FROM awcms_commerce_payment_allocations
    WHERE tenant_id = ${tenantId} AND order_id = ${orderId}
  `) as { kind: string; status: string; amount: string }[];
  return rows.map((row) => ({
    kind: row.kind as PaymentAllocationKind,
    status: row.status as PaymentAllocationStatus,
    amount: normalizeMoney(row.amount)
  }));
}

/**
 * Issue #379 - locks the order row (`FOR NO KEY UPDATE`, like every ledger
 * writer) and returns it with the net amount settled so far, for the gateway
 * session directory to compute a deposit/balance session's expected amount
 * under the same lock the ledger uses. `null` for an unknown order.
 */
export async function lockOrderAndReadSettledCents(
  tx: Bun.SQL,
  tenantId: string,
  orderId: string
): Promise<{ header: OrderLedgerHeader; settledCents: bigint } | null> {
  const header = await lockOrderForSettlement(tx, tenantId, orderId);
  if (!header) return null;
  const { settlement } = settlementOf(
    header,
    await readLedgerRows(tx, tenantId, header.id)
  );
  return { header, settledCents: settlement.settledCents };
}

/**
 * The settled time of the leg that brought `orderId` to its total (see
 * `deriveSettledAt`), as text with its microseconds; `null` while anything is
 * owed. The loyalty earner counts the orders paid up to this instant, and a
 * `Date` would drop the microseconds (Issue #708).
 */
export async function readOrderSettledAt(
  tx: Bun.SQL,
  tenantId: string,
  orderId: string,
  total: string
): Promise<string | null> {
  const rows = (await tx`
    SELECT kind, status, amount,
      ${tx.unsafe(utcMicrosecondTextSql("settled_at", "Z"))} AS settled_at
    FROM awcms_commerce_payment_allocations
    WHERE tenant_id = ${tenantId} AND order_id = ${orderId} AND status = 'succeeded'
    ORDER BY entry_seq ASC
  `) as {
    kind: string;
    status: string;
    amount: string;
    settled_at: string | null;
  }[];
  return deriveSettledAt(
    total,
    rows.map((row): SettledAtRow => ({
      kind: row.kind as PaymentAllocationKind,
      status: row.status as PaymentAllocationStatus,
      amount: normalizeMoney(row.amount),
      settledAt: row.settled_at
    }))
  );
}

function settlementOf(
  header: OrderLedgerHeader,
  rows: readonly LedgerRow[]
): { settlement: Settlement; paymentStatus: SettlementPaymentStatus } {
  const settlement = computeSettlement(header.total, rows);
  return {
    settlement,
    paymentStatus: derivePaymentStatus(settlement, header)
  };
}

/**
 * Re-derives the order's settlement from the ledger, moves the lifecycle to
 * `paid` when the release threshold has been reached, and writes the cached
 * `payment_status`. Caller MUST hold the order-row lock.
 */
async function finalizeSettlement(
  tx: Bun.SQL,
  tenantId: string,
  header: OrderLedgerHeader,
  release: ReleaseOrderFn | null,
  releaseNote: string,
  correlationId?: string
): Promise<{ view: SettlementView; released: boolean }> {
  const rows = await readLedgerRows(tx, tenantId, header.id);
  const { settlement, paymentStatus } = settlementOf(header, rows);

  let released = false;
  if (
    release &&
    header.status === "pending_payment" &&
    hasReachedRelease(settlement, header)
  ) {
    await release(releaseNote);
    released = true;
  }

  // After the (possible) release: the order-status machine stamps
  // `payment_status = 'paid'` on `-> paid`, which is wrong for a down-payment
  // release; the ledger derivation is the authority, so it always has the
  // last word on the cached column.
  await tx`
    UPDATE awcms_commerce_orders
    SET payment_status = ${paymentStatus}, updated_at = now()
    WHERE tenant_id = ${tenantId} AND id = ${header.id}
      AND payment_status IS DISTINCT FROM ${paymentStatus}
  `;

  // Issue #379 (ADR-0041 D7): a DEPOSIT order is `paid` at its deposit, so
  // `order.paid` cannot say "fully paid"; this event does - once, from the
  // ledger write that takes the cached status to `paid`, in this transaction.
  // A whole-total order fires `order.paid` at full settlement already and gets
  // none (nothing changes for a tenant that never takes a deposit).
  if (
    paymentStatus === "paid" &&
    header.paymentStatus !== "paid" &&
    settlement.settledCents > 0n &&
    isDepositOrder(header)
  ) {
    const settledAt = await readOrderSettledAt(
      tx,
      tenantId,
      header.id,
      header.total
    );
    await appendDomainEvent(tx, tenantId, {
      eventType: COMMERCE_ORDER_SETTLED_EVENT_TYPE,
      eventVersion: COMMERCE_EVENT_VERSION,
      aggregateType: COMMERCE_ORDER_AGGREGATE_TYPE,
      aggregateId: header.id,
      producerModule: PRODUCER_MODULE,
      correlationId,
      payload: {
        orderId: header.id,
        orderCode: header.orderCode,
        total: header.total,
        deposit: fromCents(releaseThresholdCents(header)),
        // Milliseconds, like every other time in a payload.
        settledAt: new Date(settledAt ?? Date.now()).toISOString()
      }
    });
  }

  return { view: toSettlementView(settlement, paymentStatus), released };
}

// ---------------------------------------------------------------------------
// Reads
// ---------------------------------------------------------------------------

export async function listAllocationsForOrder(
  tx: Bun.SQL,
  tenantId: string,
  orderId: string
): Promise<PaymentAllocationRecord[]> {
  const rows = (await tx`
    SELECT ${tx.unsafe(ALLOCATION_COLUMNS)}
    FROM awcms_commerce_payment_allocations
    WHERE tenant_id = ${tenantId} AND order_id = ${orderId}
    ORDER BY created_at ASC, entry_seq ASC
  `) as AllocationRow[];
  return hydrateStoredValue(tx, tenantId, rows.map(toRecord));
}

/**
 * Takes the order-row lock and answers whether the ledger holds received money
 * for the order (`settled > 0`). The expiry job uses it: an order that holds
 * money is never expired (and so never restocked) — see ADR-0025. `null` for
 * an unknown order.
 */
export async function orderHoldsSettledMoney(
  tx: Bun.SQL,
  tenantId: string,
  orderId: string
): Promise<boolean | null> {
  const header = await lockOrderForSettlement(tx, tenantId, orderId);
  if (!header) return null;
  const { settlement } = settlementOf(
    header,
    await readLedgerRows(tx, tenantId, orderId)
  );
  return settlement.settledCents > 0n;
}

export type OrderPaymentSummary = {
  orderId: string;
  orderCode: string;
  orderStatus: string;
  settlement: SettlementView;
  allocations: PaymentAllocationRecord[];
};

/** `null` when the order does not exist for this tenant (one answer for unknown/other-tenant — BOLA). */
export async function fetchOrderPaymentSummary(
  tx: Bun.SQL,
  tenantId: string,
  orderId: string
): Promise<OrderPaymentSummary | null> {
  const orderRows = (await tx`
    SELECT id, order_code, status, total, payment_method, dp_amount, payment_status,
           register_session_id
    FROM awcms_commerce_orders
    WHERE tenant_id = ${tenantId} AND id = ${orderId} AND deleted_at IS NULL
  `) as {
    id: string;
    order_code: string;
    status: string;
    total: string;
    payment_method: string;
    dp_amount: string | null;
    payment_status: string;
    register_session_id: string | null;
  }[];
  const order = orderRows[0];
  if (!order) return null;

  const header: OrderLedgerHeader = {
    id: order.id,
    orderCode: order.order_code,
    status: order.status,
    total: normalizeMoney(order.total),
    paymentMethod: order.payment_method,
    dpAmount: order.dp_amount !== null ? normalizeMoney(order.dp_amount) : null,
    paymentStatus: order.payment_status,
    registerSessionId: order.register_session_id
  };
  const allocations = await listAllocationsForOrder(tx, tenantId, orderId);
  const { settlement, paymentStatus } = settlementOf(
    header,
    allocations.map((a) => ({
      kind: a.kind,
      status: a.status,
      amount: a.amount
    }))
  );
  const plainView = toSettlementView(settlement, paymentStatus);
  return {
    orderId: order.id,
    orderCode: order.order_code,
    orderStatus: order.status,
    // Issue #379 (ADR-0041 D6): the deposit-aware fields, derived here from the
    // same rows and never stored.
    settlement: {
      ...plainView,
      deposit: fromCents(releaseThresholdCents(header)),
      balanceDue: plainView.outstanding,
      settledAt:
        settlement.outstandingCents === 0n && settlement.settledCents > 0n
          ? deriveSettledAt(
              header.total,
              allocations.map((a) => ({
                kind: a.kind,
                status: a.status,
                amount: a.amount,
                settledAt: a.settledAt
              }))
            )
          : null
    },
    allocations
  };
}

/**
 * The settlement of an order WITHOUT a lock — for a caller that only needs
 * to decide something (e.g. the admin "mark paid" gate) inside a transaction
 * that will not write a ledger row. Anything that goes on to write must use
 * {@link lockOrderForSettlement} first.
 */
export async function readOrderSettlement(
  tx: Bun.SQL,
  tenantId: string,
  orderId: string
): Promise<{
  view: SettlementView;
  releaseReached: boolean;
} | null> {
  const summary = await fetchOrderPaymentSummary(tx, tenantId, orderId);
  if (!summary) return null;
  const orderRows = (await tx`
    SELECT total, payment_method, dp_amount
    FROM awcms_commerce_orders
    WHERE tenant_id = ${tenantId} AND id = ${orderId}
  `) as { total: string; payment_method: string; dp_amount: string | null }[];
  const order = orderRows[0]!;
  const settlement = computeSettlement(
    normalizeMoney(order.total),
    summary.allocations.map((a) => ({
      kind: a.kind,
      status: a.status,
      amount: a.amount
    }))
  );
  return {
    view: summary.settlement,
    releaseReached: hasReachedRelease(settlement, {
      total: normalizeMoney(order.total),
      paymentMethod: order.payment_method,
      dpAmount:
        order.dp_amount !== null ? normalizeMoney(order.dp_amount) : null
    })
  };
}

// ---------------------------------------------------------------------------
// Record a payment
// ---------------------------------------------------------------------------

export type RecordPaymentAllocationParams = {
  orderId: string;
  tenderType: PaymentTenderType;
  /** Applied to the order, `numeric(14,2)` string, > 0. */
  amount: string;
  provider?: string | null;
  providerReference?: string | null;
  /** Cash leg only; with `changeAmount`, `tendered = amount + change` (a CHECK on the table). */
  tenderedAmount?: string | null;
  changeAmount?: string | null;
  /**
   * Owner-side cash leg: the amount the customer HANDED OVER. When set,
   * `amount`/`tenderedAmount`/`changeAmount` are derived under the lock (see
   * the body) and the `amount` passed in is ignored. Only for `cash`.
   */
  cashHanded?: string;
  note?: string | null;
  /**
   * `gift_card` / `store_credit` only (Issue #288, ADR-0030): the account the
   * leg draws on, ALREADY RESOLVED from the code by the caller
   * (`stored-value-tender.ts`) — the code itself never reaches this file.
   * Under the order lock this function locks the account (always order ->
   * account), refuses before writing anything when it is unavailable or too
   * poor, and writes the allocation row and the mirror `redeem` ledger entry
   * in this one transaction.
   */
  storedValueAccountId?: string | null;
  source: PaymentAllocationSource;
  /** Row-level idempotency key — unique per tenant (see `sql/940`). */
  sourceKey: string;
  actor: AllocationActor;
  /**
   * `true` for an operator-entered tender (reject anything above what is
   * still owed). `false` ONLY for an externally-confirmed fact (a gateway
   * leg the provider already captured): the money exists whether or not the
   * order still wanted it, so it is recorded and the excess surfaces as
   * `overpaid` for an operator to refund via a reversal, rather than
   * silently dropped.
   */
  enforceNoOverpayment: boolean;
  /**
   * `true` for an operator ACCEPTING an amount a customer reported (a
   * manual-transfer confirmation): the applied amount is capped at what is
   * still owed instead of rejecting the acceptance, and the cap is stated in
   * the ledger row's `note` (a customer who transfers a rounded-up amount
   * must not leave the operator unable to accept it). When nothing is owed at
   * all the outcome is `nothing_to_settle` and no row is written.
   */
  clampToOutstanding?: boolean;
  /** Order statuses this payment may be recorded in; `null` = any. */
  allowedOrderStatuses: readonly string[] | null;
  release: ReleaseOrderFn | null;
  releaseNote: string;
  correlationId?: string;
  /**
   * Issue #383 (ADR-0028, ADR-0045): the OPEN register session of the till that
   * takes the balance of a BOOKING order, which carries no session of its own
   * (only `pos` orders do). The caller has already checked, under the session
   * row's `FOR SHARE` lock, that the session is open and that the actor is its
   * current cashier; the leg is stamped with it so the money is in that shift's
   * cash-up. `sql/1046`'s trigger independently refuses the stamp unless the
   * leg's source is `pos` and the order has no session and a live reservation
   * link. Absent, the stamp is the order's own session, as always.
   */
  registerSessionId?: string | null;
};

export type RecordPaymentAllocationOutcome =
  | { kind: "order_not_found" }
  | { kind: "order_not_payable"; orderStatus: string }
  | {
      kind: "stored_value_refused";
      refusal: StoredValueRedeemRefusal;
      /** The account's available balance, `numeric(14,2)` (for `insufficient`). */
      available: string;
    }
  | { kind: "nothing_to_settle"; settlement: SettlementView }
  | {
      kind: "deduplicated";
      allocation: PaymentAllocationRecord;
      settlement: SettlementView;
    }
  | {
      kind: "recorded";
      allocation: PaymentAllocationRecord;
      settlement: SettlementView;
      released: boolean;
    };

export class AllocationSourceKeyConflictError extends Error {
  constructor(
    message = "The source key was already used for a different order or request."
  ) {
    super(message);
    this.name = "AllocationSourceKeyConflictError";
  }
}

/**
 * A ledger-level replay (the same `sourceKey` found on the same order) must be
 * the SAME request: a different tender or amount under a reused key is a
 * conflict, never a silent "deduplicated" answer carrying the old row. The
 * derived amounts are exempt where they legitimately differ on replay: a cash
 * leg's applied amount is derived from the outstanding balance (so its
 * handed-over figure is compared instead), and a clamped confirmation leg's
 * amount is capped by the balance at the time.
 */
function assertSamePaymentRequest(
  existing: PaymentAllocationRecord,
  params: RecordPaymentAllocationParams
): void {
  if (
    existing.kind !== "payment" ||
    existing.tenderType !== params.tenderType
  ) {
    throw new AllocationSourceKeyConflictError(
      "The source key was already used for a different payment."
    );
  }
  // Issue #288: a stored-value leg is the same request only against the same
  // account — a reused key naming another card is a conflict, not a replay.
  if (
    isStoredValueTender(params.tenderType) &&
    (existing.storedValue?.accountId ?? null) !==
      (params.storedValueAccountId ?? null)
  ) {
    throw new AllocationSourceKeyConflictError(
      "The source key was already used for a different payment."
    );
  }
  if (params.cashHanded !== undefined) {
    if (
      existing.tenderedAmount === null ||
      toCents(existing.tenderedAmount) !== toCents(params.cashHanded)
    ) {
      throw new AllocationSourceKeyConflictError(
        "The source key was already used for a different payment."
      );
    }
  } else if (
    !params.clampToOutstanding &&
    toCents(existing.amount) !== toCents(params.amount)
  ) {
    throw new AllocationSourceKeyConflictError(
      "The source key was already used for a different payment."
    );
  }
}

function assertSameReversalRequest(
  existing: PaymentAllocationRecord,
  params: RecordPaymentReversalParams
): void {
  if (
    existing.kind !== "reversal" ||
    existing.reversesAllocationId !== params.allocationId ||
    (params.amount !== null &&
      toCents(existing.amount) !== toCents(params.amount))
  ) {
    throw new AllocationSourceKeyConflictError(
      "The source key was already used for a different reversal."
    );
  }
}

async function findAllocationBySourceKey(
  tx: Bun.SQL,
  tenantId: string,
  sourceKey: string
): Promise<PaymentAllocationRecord | null> {
  const rows = (await tx`
    SELECT ${tx.unsafe(ALLOCATION_COLUMNS)}
    FROM awcms_commerce_payment_allocations
    WHERE tenant_id = ${tenantId} AND source_key = ${sourceKey}
  `) as AllocationRow[];
  if (!rows[0]) return null;
  return (await hydrateStoredValue(tx, tenantId, [toRecord(rows[0])]))[0]!;
}

function actorColumns(actor: AllocationActor): {
  kind: "tenant_user" | "system";
  tenantUserId: string | null;
} {
  return actor.kind === "tenant_user"
    ? { kind: "tenant_user", tenantUserId: actor.tenantUserId }
    : { kind: "system", tenantUserId: null };
}

async function announcePayment(
  tx: Bun.SQL,
  tenantId: string,
  header: OrderLedgerHeader,
  allocation: PaymentAllocationRecord,
  view: SettlementView,
  actor: AllocationActor,
  message: string,
  correlationId: string | undefined
): Promise<void> {
  const actorTenantUserId =
    actor.kind === "tenant_user" ? actor.tenantUserId : undefined;

  await recordAuditEvent(tx, {
    tenantId,
    actorTenantUserId,
    moduleKey: AUDIT_MODULE_KEY,
    action:
      allocation.kind === "reversal" ? "payment.reverse" : "payment.record",
    resourceType: AUDIT_RESOURCE_TYPE,
    resourceId: allocation.id,
    message,
    // Money, tender and ids only — never the customer's name/phone, never the
    // free-text payment reference (a bank/QRIS reference can identify a person).
    attributes: {
      orderId: header.id,
      orderCode: header.orderCode,
      allocationId: allocation.id,
      reversesAllocationId: allocation.reversesAllocationId,
      kind: allocation.kind,
      tenderType: allocation.tenderType,
      amount: allocation.amount,
      source: allocation.source,
      paymentStatus: view.paymentStatus,
      outstanding: view.outstanding
    },
    correlationId
  });

  await appendDomainEvent(tx, tenantId, {
    eventType:
      allocation.kind === "reversal"
        ? COMMERCE_PAYMENT_REVERSED_EVENT_TYPE
        : COMMERCE_PAYMENT_RECORDED_EVENT_TYPE,
    eventVersion: COMMERCE_EVENT_VERSION,
    aggregateType: COMMERCE_ORDER_AGGREGATE_TYPE,
    aggregateId: header.id,
    producerModule: PRODUCER_MODULE,
    correlationId,
    actorTenantUserId,
    payload: {
      orderId: header.id,
      orderCode: header.orderCode,
      allocationId: allocation.id,
      ...(allocation.reversesAllocationId
        ? { reversesAllocationId: allocation.reversesAllocationId }
        : {}),
      tenderType: allocation.tenderType,
      amount: allocation.amount,
      source: allocation.source,
      paid: view.paid,
      outstanding: view.outstanding,
      paymentStatus: view.paymentStatus
    }
  });
}

/**
 * Records one `succeeded` payment leg against an order, atomically with the
 * order-row lock described in this file's header, and — when the leg brings
 * the order to its release threshold — moves the order to `paid` through
 * `params.release`.
 *
 * Idempotent on `sourceKey`: a replay returns `{ kind: "deduplicated" }`
 * with the original row and writes nothing. A key already used for a
 * DIFFERENT order is a programming error (`AllocationSourceKeyConflictError`).
 *
 * @throws {OverpaymentError} `enforceNoOverpayment` and `amount` exceeds what is still owed.
 */
export async function recordPaymentAllocation(
  tx: Bun.SQL,
  tenantId: string,
  params: RecordPaymentAllocationParams
): Promise<RecordPaymentAllocationOutcome> {
  const header = await lockOrderForSettlement(tx, tenantId, params.orderId);
  if (!header) return { kind: "order_not_found" };

  const existing = await findAllocationBySourceKey(
    tx,
    tenantId,
    params.sourceKey
  );
  if (existing) {
    if (existing.orderId !== params.orderId) {
      throw new AllocationSourceKeyConflictError();
    }
    assertSamePaymentRequest(existing, params);
    const rows = await readLedgerRows(tx, tenantId, header.id);
    const { settlement, paymentStatus } = settlementOf(header, rows);
    return {
      kind: "deduplicated",
      allocation: existing,
      settlement: toSettlementView(settlement, paymentStatus)
    };
  }

  if (
    params.allowedOrderStatuses !== null &&
    !params.allowedOrderStatuses.includes(header.status)
  ) {
    return { kind: "order_not_payable", orderStatus: header.status };
  }

  const beforeLedger = settlementOf(
    header,
    await readLedgerRows(tx, tenantId, header.id)
  );
  const before = beforeLedger.settlement;
  let amount = params.amount;
  let note = params.note ?? null;
  let tenderedAmount = params.tenderedAmount ?? null;
  let changeAmount = params.changeAmount ?? null;
  if (params.cashHanded !== undefined) {
    // The owner-side cash leg: the operator typed what the customer handed
    // over; what is APPLIED and what goes back as change are derived HERE,
    // under the order-row lock, from the cash leg alone (`applied =
    // min(handed, outstanding)`), so a concurrent payment can never turn a
    // correct change figure into a stale one. Nothing owed -> reject: cash
    // against a settled order would be change out of thin air.
    if (params.tenderType !== "cash") {
      throw new RangeError("cashHanded is only valid for a cash tender.");
    }
    if (before.outstandingCents <= 0n) {
      throw new OverpaymentError("0.00", normalizeMoney(params.cashHanded));
    }
    const handed = toCents(params.cashHanded);
    const applied =
      handed >= before.outstandingCents ? before.outstandingCents : handed;
    amount = fromCents(applied);
    tenderedAmount = fromCents(handed);
    changeAmount = fromCents(handed - applied);
  }
  if (params.clampToOutstanding) {
    if (before.outstandingCents <= 0n) {
      return {
        kind: "nothing_to_settle",
        settlement: toSettlementView(before, beforeLedger.paymentStatus)
      };
    }
    if (toCents(amount) > before.outstandingCents) {
      const applied = fromCents(before.outstandingCents);
      note = `Accepted amount ${normalizeMoney(amount)} exceeds the outstanding balance; ${applied} applied.`;
      amount = applied;
    }
  } else if (
    params.enforceNoOverpayment &&
    toCents(amount) > before.outstandingCents
  ) {
    throw new OverpaymentError(
      fromCents(before.outstandingCents),
      normalizeMoney(amount)
    );
  }

  const actor = actorColumns(params.actor);
  // Issue #284 — a leg recorded while its sale's register session is open
  // belongs to that session's cash-up (see `register-session-stamp.ts`).
  const registerSessionId =
    params.registerSessionId ??
    (await resolveRegisterSessionStamp(
      tx,
      tenantId,
      header.registerSessionId,
      // A counter/admin payment into a session that is `closing` would fall
      // into no cash-up: refuse it (409 REGISTER_SESSION_CLOSING). Gateway and
      // confirmation legs are not drawer money and are never refused.
      { rejectClosing: params.source === "pos" || params.source === "admin" }
    ));

  // Issue #288 — a stored-value tender locks and checks its account BEFORE any
  // row is written (so a refusal leaves nothing behind), in the order this
  // file always uses: order row (above), then account.
  const storedValueTender = isStoredValueTender(params.tenderType);
  if (storedValueTender) {
    if (!params.storedValueAccountId) {
      throw new RangeError(
        "A gift_card / store_credit tender requires storedValueAccountId."
      );
    }
    const check = await checkStoredValueRedeemable(tx, tenantId, {
      accountId: params.storedValueAccountId,
      tenderType: params.tenderType as "gift_card" | "store_credit",
      amount
    });
    if (!check.ok) {
      return {
        kind: "stored_value_refused",
        refusal: check.refusal,
        available: check.available
      };
    }
  } else if (params.storedValueAccountId) {
    throw new RangeError(
      "storedValueAccountId is only valid for a gift_card / store_credit tender."
    );
  }

  const rows = (await tx`
    INSERT INTO awcms_commerce_payment_allocations (
      tenant_id, order_id, kind, tender_type, amount, status,
      provider, provider_reference, tendered_amount, change_amount, note,
      source, source_key, actor_kind, actor_tenant_user_id, register_session_id,
      stored_value_account_id, settled_at
    )
    VALUES (
      ${tenantId}, ${header.id}, 'payment', ${params.tenderType}, ${amount}, 'succeeded',
      ${params.provider ?? null}, ${params.providerReference ?? null},
      ${tenderedAmount}, ${changeAmount}, ${note},
      ${params.source}, ${params.sourceKey}, ${actor.kind}, ${actor.tenantUserId}, ${registerSessionId},
      ${params.storedValueAccountId ?? null}, now()
    )
    RETURNING ${tx.unsafe(ALLOCATION_COLUMNS)}
  `) as AllocationRow[];
  const allocation = (
    await hydrateStoredValue(tx, tenantId, [toRecord(rows[0]!)])
  )[0]!;

  if (storedValueTender) {
    // The mirror ledger entry, in this same transaction, no network call. The
    // database trigger refuses it unless it matches this allocation row
    // exactly (account, tender, amount), and the deferred pairing trigger
    // refuses this row without it.
    await redeemForAllocation(tx, tenantId, {
      accountId: params.storedValueAccountId!,
      allocationId: allocation.id,
      amount: allocation.amount,
      allocationSourceKey: params.sourceKey,
      actor: params.actor,
      correlationId: params.correlationId
    });
  }

  const { view, released } = await finalizeSettlement(
    tx,
    tenantId,
    header,
    params.release,
    params.releaseNote,
    params.correlationId
  );

  await announcePayment(
    tx,
    tenantId,
    header,
    allocation,
    view,
    params.actor,
    `Payment of ${allocation.amount} (${allocation.tenderType}) recorded against order ${header.orderCode}.`,
    params.correlationId
  );

  return { kind: "recorded", allocation, settlement: view, released };
}

// ---------------------------------------------------------------------------
// Manual "mark paid" — the backward-compatible status override
// ---------------------------------------------------------------------------

export type SettleForManualPaidOutcome =
  | { kind: "order_not_found" }
  /** Nothing to do before the status transition (already settled, not a `pending_payment` order, or a free order). */
  | { kind: "proceed" }
  /** The order has ledger legs but is not settled: the operator must record the missing payment. */
  | { kind: "not_settled"; outstanding: string }
  /** A leg for the full total was recorded and the ledger released the order to `paid`. */
  | { kind: "recorded"; allocation: PaymentAllocationRecord };

/**
 * The payment gate of `PATCH .../orders/{id}/status -> paid`, entirely under
 * the order-row lock (ADR-0025 "behaviour changes"):
 *
 *   * the order has NO ledger leg at all (a COD / offline tenant that never
 *     recorded money through the ledger): ONE succeeded leg for the whole
 *     total is recorded, with source `admin`, source key
 *     `status-paid:{order id}` (a replay is a no-op) and a tender derived from
 *     the order's payment method; it is audited like any payment, and the
 *     ledger releases the order to `paid`;
 *   * the order has legs and is settled: `proceed` (the plain transition runs);
 *   * the order has legs but is not settled: `not_settled`
 *     (`409 PAYMENT_NOT_SETTLED`) -- money the ledger never saw is not invented.
 */
export async function settleOrderForManualPaid(
  tx: Bun.SQL,
  tenantId: string,
  params: {
    orderId: string;
    actorTenantUserId: string;
    release: ReleaseOrderFn;
    note: string | null;
    correlationId?: string;
  }
): Promise<SettleForManualPaidOutcome> {
  const header = await lockOrderForSettlement(tx, tenantId, params.orderId);
  if (!header) return { kind: "order_not_found" };

  const legCountRows = (await tx`
    SELECT COUNT(*) AS legs
    FROM awcms_commerce_payment_allocations
    WHERE tenant_id = ${tenantId} AND order_id = ${header.id}
  `) as { legs: string | number }[];
  const hasLegs = Number(legCountRows[0]!.legs) > 0;

  if (hasLegs) {
    const { settlement } = settlementOf(
      header,
      await readLedgerRows(tx, tenantId, header.id)
    );
    if (!hasReachedRelease(settlement, header)) {
      return {
        kind: "not_settled",
        outstanding: fromCents(settlement.outstandingCents)
      };
    }
    return { kind: "proceed" };
  }

  // No leg at all. Only a `pending_payment` order with something owed can
  // take one; anything else goes to the status machine, which accepts or
  // rejects the transition on its own terms (and writes no ledger row).
  if (header.status !== "pending_payment" || toCents(header.total) <= 0n) {
    return { kind: "proceed" };
  }

  const tender = orderPaymentMethodToTender(header.paymentMethod);
  const outcome = await recordPaymentAllocation(tx, tenantId, {
    orderId: header.id,
    tenderType: tender,
    amount: header.total,
    provider: tender === "gateway" ? "legacy" : null,
    note: params.note
      ? `Marked paid by status change: ${params.note}`
      : "Marked paid by status change (no payment had been recorded in the ledger).",
    source: "admin",
    sourceKey: `status-paid:${header.id}`,
    actor: { kind: "tenant_user", tenantUserId: params.actorTenantUserId },
    enforceNoOverpayment: true,
    allowedOrderStatuses: ["pending_payment"],
    release: params.release,
    releaseNote: params.note ?? "Marked paid by an administrator.",
    correlationId: params.correlationId
  });
  if (outcome.kind === "recorded" || outcome.kind === "deduplicated") {
    return { kind: "recorded", allocation: outcome.allocation };
  }
  return { kind: "proceed" };
}

// ---------------------------------------------------------------------------
// Gateway legs — pending at checkout, resolved by webhook/reconcile
// ---------------------------------------------------------------------------

export function gatewaySourceKey(
  provider: string,
  providerReference: string
): string {
  return `gateway:${provider}:${providerReference}`;
}

/**
 * Opens the PENDING gateway leg for a hosted-checkout session (called from
 * `createGatewaySession`'s persist transaction, AFTER the provider call
 * returned — never during it). A pending leg is the in-flight record: it
 * never counts toward settlement, fires no event, and is resolved to
 * `succeeded`/`failed` by {@link resolveGatewayAllocation} /
 * {@link failPendingGatewayAllocation}. `ON CONFLICT DO NOTHING` on the source
 * key makes the (rare) concurrent double-create of the same provider
 * reference a no-op.
 */
export async function openPendingGatewayAllocation(
  tx: Bun.SQL,
  tenantId: string,
  params: {
    orderId: string;
    amount: string;
    provider: string;
    providerReference: string;
  }
): Promise<void> {
  if (toCents(params.amount) <= 0n) return;
  await tx`
    INSERT INTO awcms_commerce_payment_allocations (
      tenant_id, order_id, kind, tender_type, amount, status,
      provider, provider_reference, source, source_key, actor_kind
    )
    VALUES (
      ${tenantId}, ${params.orderId}, 'payment', 'gateway', ${params.amount}, 'pending',
      ${params.provider}, ${params.providerReference}, 'gateway_checkout',
      ${gatewaySourceKey(params.provider, params.providerReference)}, 'system'
    )
    ON CONFLICT (tenant_id, source_key) DO NOTHING
  `;
}

/**
 * Resolves a still-`pending` gateway leg to `failed` for the given session
 * status change (`failed`/`expired`). No order lock: a failed row never
 * counts toward settlement, so there is nothing to serialise.
 */
export async function failPendingGatewayAllocation(
  tx: Bun.SQL,
  tenantId: string,
  provider: string,
  providerReference: string
): Promise<void> {
  await tx`
    UPDATE awcms_commerce_payment_allocations
    SET status = 'failed', settled_at = now()
    WHERE tenant_id = ${tenantId}
      AND source_key = ${gatewaySourceKey(provider, providerReference)}
      AND status = 'pending'
  `;
}

export type ResolveGatewayAllocationParams = {
  orderId: string;
  provider: string;
  providerReference: string;
  /** The provider's own reported amount (`gross_amount`), already passed through the amount guard. `undefined` for a provider that reports none (the `log` adapter) — the leg then carries the session's charge basis, the order total. */
  grossAmount?: string;
  source: "gateway_webhook" | "gateway_reconcile";
  release: ReleaseOrderFn;
  releaseNote: string;
  correlationId?: string;
};

export type ResolveGatewayAllocationOutcome =
  | { kind: "order_not_found" }
  | { kind: "deduplicated"; settlement: SettlementView; orderStatus: string }
  | {
      kind: "recorded";
      settlement: SettlementView;
      released: boolean;
      orderStatus: string;
    };

/**
 * A confirmed (verified, amount-guarded) gateway payment: resolves the
 * pending leg to `succeeded` (or inserts a `succeeded` leg when the session
 * pre-dates the ledger), then settles the order. Idempotent under webhook
 * replays AND under the webhook racing the reconcile job: both reach the same
 * `gateway:{provider}:{ref}` key under the order-row lock, the loser finds the
 * leg already `succeeded` and writes nothing.
 *
 * Records the money even when the order is no longer payable (cancelled,
 * expired, already paid by another tender): the provider captured it, so the
 * ledger must say so — the excess shows up as `overpaid` and an operator
 * refunds it with a reversal. The caller decides what that means for the
 * ORDER (`markOrderPaidBySystem`'s `not_payable`/`already_paid`).
 */
export async function resolveGatewayAllocation(
  tx: Bun.SQL,
  tenantId: string,
  params: ResolveGatewayAllocationParams
): Promise<ResolveGatewayAllocationOutcome> {
  const header = await lockOrderForSettlement(tx, tenantId, params.orderId);
  if (!header) return { kind: "order_not_found" };

  const sourceKey = gatewaySourceKey(params.provider, params.providerReference);
  const existing = await findAllocationBySourceKey(tx, tenantId, sourceKey);

  if (existing && existing.status === "succeeded") {
    const { settlement, paymentStatus } = settlementOf(
      header,
      await readLedgerRows(tx, tenantId, header.id)
    );
    return {
      kind: "deduplicated",
      settlement: toSettlementView(settlement, paymentStatus),
      orderStatus: header.status
    };
  }

  // Issue #379 (ADR-0041 D2): a deposit/balance leg is recorded at the amount
  // its session was created to collect (the server's figure, which the guard
  // has already matched to the provider's report), never the order total. A
  // `full` session, and a session created before `sql/1025`, are recorded
  // exactly as before: the reported amount, else the order total.
  const sessionRows = (await tx`
    SELECT purpose, expected_amount
    FROM awcms_commerce_payment_gateway_sessions
    WHERE tenant_id = ${tenantId} AND provider = ${params.provider}
      AND provider_ref = ${params.providerReference}
  `) as { purpose: string; expected_amount: string | null }[];
  const sessionAmount =
    sessionRows[0] &&
    sessionRows[0].purpose !== "full" &&
    sessionRows[0].expected_amount !== null
      ? normalizeMoney(sessionRows[0].expected_amount)
      : null;
  const amount =
    sessionAmount ?? normalizeMoney(params.grossAmount ?? header.total);
  let allocation: PaymentAllocationRecord;

  if (existing && existing.status === "pending") {
    const rows = (await tx`
      UPDATE awcms_commerce_payment_allocations
      SET status = 'succeeded', settled_at = now()
      WHERE tenant_id = ${tenantId} AND id = ${existing.id} AND status = 'pending'
      RETURNING ${tx.unsafe(ALLOCATION_COLUMNS)}
    `) as AllocationRow[];
    allocation = toRecord(rows[0]!);
  } else {
    // No pending leg (a session opened before the ledger existed), or a leg
    // that was already marked `failed` and is now reported paid after all: a
    // new `succeeded` leg. The `failed` row cannot be edited (append-only),
    // so a late payment takes a distinct key rather than colliding with it.
    const key = existing ? `${sourceKey}:late` : sourceKey;
    const lateExisting = existing
      ? await findAllocationBySourceKey(tx, tenantId, key)
      : null;
    if (lateExisting) {
      const { settlement, paymentStatus } = settlementOf(
        header,
        await readLedgerRows(tx, tenantId, header.id)
      );
      return {
        kind: "deduplicated",
        settlement: toSettlementView(settlement, paymentStatus),
        orderStatus: header.status
      };
    }
    const rows = (await tx`
      INSERT INTO awcms_commerce_payment_allocations (
        tenant_id, order_id, kind, tender_type, amount, status,
        provider, provider_reference, source, source_key, actor_kind, settled_at
      )
      VALUES (
        ${tenantId}, ${header.id}, 'payment', 'gateway', ${amount}, 'succeeded',
        ${params.provider}, ${params.providerReference}, ${params.source}, ${key}, 'system', now()
      )
      RETURNING ${tx.unsafe(ALLOCATION_COLUMNS)}
    `) as AllocationRow[];
    allocation = toRecord(rows[0]!);
  }

  const { view, released } = await finalizeSettlement(
    tx,
    tenantId,
    header,
    params.release,
    params.releaseNote,
    params.correlationId
  );

  await announcePayment(
    tx,
    tenantId,
    header,
    allocation,
    view,
    { kind: "system" },
    `Gateway payment of ${allocation.amount} (${params.provider}) confirmed for order ${header.orderCode}.`,
    params.correlationId
  );

  return {
    kind: "recorded",
    settlement: view,
    released,
    orderStatus: header.status
  };
}

// ---------------------------------------------------------------------------
// Reversal
// ---------------------------------------------------------------------------

export class ReversalExceedsPaymentError extends Error {
  public readonly reversible: string;
  constructor(reversible: string) {
    super("The reversal exceeds what remains reversible on the payment.");
    this.name = "ReversalExceedsPaymentError";
    this.reversible = reversible;
  }
}

export type RecordPaymentReversalParams = {
  orderId: string;
  allocationId: string;
  /** `null` = everything that remains reversible. */
  amount: string | null;
  note: string;
  sourceKey: string;
  actor: AllocationActor;
  /**
   * Issue #284 (ADR-0028 D2): stamp the reversal with THIS open register
   * session (the drawer the refund is paid from) instead of the order's own.
   * Must be an open session of the tenant whose current cashier is the actor.
   */
  registerSessionId?: string | null;
  correlationId?: string;
};

export type RecordPaymentReversalOutcome =
  | { kind: "not_found" }
  | { kind: "register_session_not_found" }
  | { kind: "register_session_not_open"; status: string }
  | { kind: "register_session_not_cashier" }
  | {
      kind: "not_reversible";
      reason:
        | "not_a_payment"
        | "not_succeeded"
        | "fully_reversed"
        // Issue #288: a gift-card / store-credit payment can only be reversed
        // back onto its own account, and only when the program allows it and
        // the account can still take value.
        | StoredValueRefundRefusal;
    }
  | {
      kind: "deduplicated";
      allocation: PaymentAllocationRecord;
      settlement: SettlementView;
    }
  | {
      kind: "recorded";
      allocation: PaymentAllocationRecord;
      settlement: SettlementView;
    };

/**
 * A compensating reversal of (part of) a `succeeded` payment. Locks the order
 * first, so concurrent reversals of the same payment serialise and the cap
 * ("never reverse more than was paid") holds under any interleaving.
 * Idempotent on `sourceKey`.
 *
 * Records the ledger fact only — it makes no provider call. Moving the money
 * back (a bank transfer, a provider refund) is the operator's act, performed
 * outside this transaction; this row is the book-keeping of it.
 *
 * @throws {ReversalExceedsPaymentError} `amount` > what remains reversible.
 */
export async function recordPaymentReversal(
  tx: Bun.SQL,
  tenantId: string,
  params: RecordPaymentReversalParams
): Promise<RecordPaymentReversalOutcome> {
  const header = await lockOrderForSettlement(tx, tenantId, params.orderId);
  if (!header) return { kind: "not_found" };

  const existing = await findAllocationBySourceKey(
    tx,
    tenantId,
    params.sourceKey
  );
  if (existing) {
    if (existing.orderId !== params.orderId) {
      throw new AllocationSourceKeyConflictError();
    }
    assertSameReversalRequest(existing, params);
    const { settlement, paymentStatus } = settlementOf(
      header,
      await readLedgerRows(tx, tenantId, header.id)
    );
    return {
      kind: "deduplicated",
      allocation: existing,
      settlement: toSettlementView(settlement, paymentStatus)
    };
  }

  // Tenant + order scoped: an allocation id belonging to another order or
  // another tenant resolves to nothing — the same answer as an unknown id.
  const originalRows = (await tx`
    SELECT ${tx.unsafe(ALLOCATION_COLUMNS)}
    FROM awcms_commerce_payment_allocations
    WHERE tenant_id = ${tenantId} AND order_id = ${header.id} AND id = ${params.allocationId}
  `) as AllocationRow[];
  const original = originalRows[0]
    ? (await hydrateStoredValue(tx, tenantId, [toRecord(originalRows[0])]))[0]!
    : null;
  if (!original) return { kind: "not_found" };
  if (original.kind !== "payment") {
    return { kind: "not_reversible", reason: "not_a_payment" };
  }
  if (original.status !== "succeeded") {
    return { kind: "not_reversible", reason: "not_succeeded" };
  }

  const reversedRows = (await tx`
    SELECT COALESCE(SUM(amount), 0) AS reversed
    FROM awcms_commerce_payment_allocations
    WHERE tenant_id = ${tenantId} AND reverses_allocation_id = ${original.id}
      AND status = 'succeeded'
  `) as { reversed: string }[];
  const reversibleCents =
    toCents(original.amount) -
    toCents(normalizeMoney(reversedRows[0]!.reversed));
  if (reversibleCents <= 0n) {
    return { kind: "not_reversible", reason: "fully_reversed" };
  }

  const amountCents =
    params.amount === null ? reversibleCents : toCents(params.amount);
  if (amountCents <= 0n || amountCents > reversibleCents) {
    throw new ReversalExceedsPaymentError(fromCents(reversibleCents));
  }

  // Issue #288 — a stored-value payment goes back to the account it came
  // from (a compensating `refund` entry, no cash-out), never anywhere else.
  // The account is locked and checked BEFORE the reversal row is written, in
  // this file's order (order row above, then account); a refusal writes
  // nothing.
  const storedValueAccountId = original.storedValue?.accountId ?? null;
  if (storedValueAccountId) {
    const refundCheck = await checkStoredValueRefundable(tx, tenantId, {
      accountId: storedValueAccountId
    });
    if (!refundCheck.ok) {
      return { kind: "not_reversible", reason: refundCheck.refusal };
    }
  }

  const actor = actorColumns(params.actor);
  // Issue #284 — a reversal recorded while the sale's register session is
  // still open (a cash refund at the counter) is part of that cash-up.
  let registerSessionId: string | null;
  if (params.registerSessionId) {
    const check = await checkReversalRegisterSession(
      tx,
      tenantId,
      params.registerSessionId,
      params.actor.kind === "tenant_user" ? params.actor.tenantUserId : null
    );
    if (check.kind === "not_found") {
      return { kind: "register_session_not_found" };
    }
    if (check.kind === "not_open") {
      return { kind: "register_session_not_open", status: check.status };
    }
    if (check.kind === "not_session_cashier") {
      return { kind: "register_session_not_cashier" };
    }
    registerSessionId = check.sessionId;
  } else {
    registerSessionId = await resolveRegisterSessionStamp(
      tx,
      tenantId,
      header.registerSessionId
    );
  }
  const rows = (await tx`
    INSERT INTO awcms_commerce_payment_allocations (
      tenant_id, order_id, kind, reverses_allocation_id, tender_type, amount, status,
      provider, provider_reference, note, source, source_key,
      actor_kind, actor_tenant_user_id, register_session_id, stored_value_account_id, settled_at
    )
    VALUES (
      ${tenantId}, ${header.id}, 'reversal', ${original.id}, ${original.tenderType},
      ${fromCents(amountCents)}, 'succeeded',
      ${original.provider}, ${original.providerReference}, ${params.note}, 'admin', ${params.sourceKey},
      ${actor.kind}, ${actor.tenantUserId}, ${registerSessionId}, ${storedValueAccountId}, now()
    )
    RETURNING ${tx.unsafe(ALLOCATION_COLUMNS)}
  `) as AllocationRow[];
  const allocation = (
    await hydrateStoredValue(tx, tenantId, [toRecord(rows[0]!)])
  )[0]!;

  if (storedValueAccountId) {
    await refundForReversal(tx, tenantId, {
      accountId: storedValueAccountId,
      allocationId: allocation.id,
      amount: allocation.amount,
      allocationSourceKey: params.sourceKey,
      actor: params.actor,
      correlationId: params.correlationId
    });
  }

  // `release: null` — a reversal never moves the lifecycle.
  const { view } = await finalizeSettlement(tx, tenantId, header, null, "");

  await announcePayment(
    tx,
    tenantId,
    header,
    allocation,
    view,
    params.actor,
    `Reversal of ${allocation.amount} (${allocation.tenderType}) recorded against order ${header.orderCode}.`,
    params.correlationId
  );

  return { kind: "recorded", allocation, settlement: view };
}

// ---------------------------------------------------------------------------
// Reporting reads
// ---------------------------------------------------------------------------

export type TenderMixRow = {
  tenderType: PaymentTenderType;
  paymentCount: number;
  payments: string;
  reversalCount: number;
  reversals: string;
  net: string;
};

export type TenderMixReport = {
  from: string;
  to: string;
  /** `Asia/Jakarta` — the same report day the sales projections use (`sales-report-deltas.ts`). */
  timeZone: string;
  items: TenderMixRow[];
  totalPayments: string;
  totalReversals: string;
  totalNet: string;
};

const TENDER_ORDER: readonly PaymentTenderType[] = [
  "cash",
  "manual_qris",
  "manual_bank_transfer",
  "gateway",
  "gift_card",
  "store_credit"
];

/**
 * Money movement by tender over an inclusive `[from, to]` range of report
 * days (`SALES_REPORT_TIME_ZONE`), read straight off the ledger — the ledger
 * IS the source of truth, so there is no second projection to drift or
 * reconcile. Each row is attributed to the day it was RECORDED (a refund is
 * the day the refund happened, not the day of the sale it undoes), counts
 * only `succeeded` legs, and a tender with no activity in the range is
 * absent rather than shown as zero.
 */
export async function listTenderMix(
  tx: Bun.SQL,
  tenantId: string,
  range: { from: string; to: string },
  timeZone: string
): Promise<TenderMixReport> {
  const rows = (await tx`
    SELECT tender_type,
      COUNT(*) FILTER (WHERE kind = 'payment') AS payment_count,
      COALESCE(SUM(amount) FILTER (WHERE kind = 'payment'), 0) AS payments,
      COUNT(*) FILTER (WHERE kind = 'reversal') AS reversal_count,
      COALESCE(SUM(amount) FILTER (WHERE kind = 'reversal'), 0) AS reversals
    FROM awcms_commerce_payment_allocations
    WHERE tenant_id = ${tenantId}
      AND status = 'succeeded'
      AND created_at >= (${range.from}::date)::timestamp AT TIME ZONE ${timeZone}
      AND created_at < ((${range.to}::date + 1)::timestamp AT TIME ZONE ${timeZone})
    GROUP BY tender_type
  `) as {
    tender_type: string;
    payment_count: string | number;
    payments: string;
    reversal_count: string | number;
    reversals: string;
  }[];

  let totalPayments = 0n;
  let totalReversals = 0n;
  const items = rows
    .map((row) => {
      const payments = toCents(normalizeMoney(String(row.payments)));
      const reversals = toCents(normalizeMoney(String(row.reversals)));
      totalPayments += payments;
      totalReversals += reversals;
      return {
        tenderType: row.tender_type as PaymentTenderType,
        paymentCount: Number(row.payment_count),
        payments: fromCents(payments),
        reversalCount: Number(row.reversal_count),
        reversals: fromCents(reversals),
        net: fromCents(payments - reversals)
      };
    })
    .sort(
      (a, b) =>
        TENDER_ORDER.indexOf(a.tenderType) - TENDER_ORDER.indexOf(b.tenderType)
    );

  return {
    from: range.from,
    to: range.to,
    timeZone,
    items,
    totalPayments: fromCents(totalPayments),
    totalReversals: fromCents(totalReversals),
    totalNet: fromCents(totalPayments - totalReversals)
  };
}

export type OutstandingBalanceRow = {
  orderId: string;
  orderCode: string;
  channel: string;
  status: string;
  paymentStatus: string;
  total: string;
  settled: string;
  outstanding: string;
  createdAt: string;
};

export type OutstandingBalancesReport = {
  channel: string | null;
  items: OutstandingBalanceRow[];
  /** `true` when more rows matched than `items` carries (`limit`). */
  truncated: boolean;
  count: number;
  totalOutstanding: string;
};

export const OUTSTANDING_BALANCES_DEFAULT_LIMIT = 100;
export const OUTSTANDING_BALANCES_MAX_LIMIT = 500;

/**
 * Orders that still owe money: not cancelled/expired, not soft-deleted, with
 * `total − settled > 0` where `settled` is the ledger sum (never the cached
 * `payment_status` alone — that column only narrows the scan to the partial
 * index `sql/940` adds; the figure is always re-derived from the rows).
 * Largest balance first. `count`/`totalOutstanding` cover EVERY matching
 * order, `items` only the first `limit`.
 */
export async function listOutstandingBalances(
  tx: Bun.SQL,
  tenantId: string,
  options: { channel: string | null; limit: number }
): Promise<OutstandingBalancesReport> {
  const channel = options.channel;
  // One statement: the window aggregates run over EVERY matching order before
  // LIMIT trims the page, so a tenant with thousands of unsettled orders
  // never loads them into memory just to count and sum them.
  const rows = (await tx`
    WITH unsettled AS (
      SELECT o.id, o.order_code, o.channel, o.status, o.payment_status, o.total, o.created_at,
             COALESCE(p.settled, 0) AS settled,
             o.total - COALESCE(p.settled, 0) AS outstanding
      FROM awcms_commerce_orders o
      LEFT JOIN LATERAL (
        SELECT SUM(CASE WHEN a.kind = 'payment' THEN a.amount ELSE -a.amount END) AS settled
        FROM awcms_commerce_payment_allocations a
        WHERE a.tenant_id = o.tenant_id AND a.order_id = o.id AND a.status = 'succeeded'
      ) p ON true
      WHERE o.tenant_id = ${tenantId}
        AND o.deleted_at IS NULL
        AND o.status NOT IN ('cancelled', 'expired')
        AND o.payment_status IN ('unpaid', 'partially_paid', 'dp_paid')
        AND (${channel}::text IS NULL OR o.channel = ${channel})
        AND o.total - COALESCE(p.settled, 0) > 0
    )
    SELECT id, order_code, channel, status, payment_status, total, created_at, settled, outstanding,
           COUNT(*) OVER () AS match_count,
           SUM(outstanding) OVER () AS match_outstanding
    FROM unsettled
    ORDER BY outstanding DESC, created_at DESC, id DESC
    LIMIT ${options.limit}
  `) as {
    id: string;
    order_code: string;
    channel: string;
    status: string;
    payment_status: string;
    total: string;
    created_at: Date;
    settled: string;
    outstanding: string;
    match_count: string | number;
    match_outstanding: string;
  }[];

  const items = rows.map((row) => ({
    orderId: row.id,
    orderCode: row.order_code,
    channel: row.channel,
    status: row.status,
    paymentStatus: row.payment_status,
    total: normalizeMoney(row.total),
    settled: normalizeMoney(String(row.settled)),
    outstanding: normalizeMoney(String(row.outstanding)),
    createdAt: row.created_at.toISOString()
  }));

  const first = rows[0];
  const count = first ? Number(first.match_count) : 0;
  return {
    channel,
    items,
    truncated: count > items.length,
    count,
    totalOutstanding: first
      ? normalizeMoney(String(first.match_outstanding))
      : "0.00"
  };
}
