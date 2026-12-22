/**
 * `GET|POST /api/v1/commerce/pos/orders` — POS history + counter sale
 * (Issue #116, epic #33 C7, contract #106 D6, ADR-0017). Both handlers are
 * gated by the tenant's `pos` feature flag (#118) right after their ABAC
 * guard: a tenant that turned POS off answers `409 FEATURE_DISABLED` on
 * both, exactly like the inbox/campaign owner routes.
 */
import {
  created,
  fail,
  jsonResponse,
  ok
} from "../../../../../../modules/_shared/api-response";
import { defineTenantRoute } from "../../../../../../modules/_shared/tenant-route";
import { IdempotencyRaceLostError } from "../../../../../../modules/_shared/idempotency";
import {
  bodyTooLargeResponse,
  readJsonBody
} from "../../../../../../lib/security/request-body-limit";
import {
  decodeKeysetCursor,
  type KeysetCursor
} from "../../../../../../modules/_shared/keyset-pagination";
import { mediaLibraryPortAdapter } from "../../../../../../modules/media-library/application/media-library-port-adapter";
import { requireCommerceFeatureForOwnerRoute } from "../../../../../../modules/commerce/application/commerce-feature-gate";
import { authorizeInTransaction } from "../../../../../../modules/identity-access/application/access-guard";
import {
  createPosOrder,
  listPosOrders,
  PosCartChangedError,
  PosDueRequiresCustomerError,
  PosLoyaltyRefusedError,
  PosRegisterSessionError
} from "../../../../../../modules/commerce/application/pos-directory";
import {
  InvalidTenderPlanError,
  OverpaymentError
} from "../../../../../../modules/commerce/domain/payment-allocation";
import { AllocationSourceKeyConflictError } from "../../../../../../modules/commerce/application/payment-allocation-directory";
import { IdempotencyPayloadMismatchError } from "../../../../../../modules/commerce/application/order-directory";
import { FeatureDisabledError } from "../../../../../../modules/commerce/domain/commerce-features";
import { storedValueTenderErrorResponse } from "../../../../../../modules/commerce/application/stored-value-http";
import {
  InsufficientTenderError,
  validateCreatePosOrderInput,
  type CreatePosOrderInput
} from "../../../../../../modules/commerce/domain/pos-order-validation";
import {
  COMMERCE_LOYALTY_REDEMPTIONS_ACTIVITY_CODE,
  COMMERCE_ORDERS_ACTIVITY_CODE,
  COMMERCE_POS_ACTIVITY_CODE,
  COMMERCE_POS_DUE_ACTIVITY_CODE
} from "../../../../../../modules/commerce/domain/commerce-permissions";
import { inventoryErrorResponse } from "../../../../../../modules/commerce/application/commerce-inventory-http";
import { LoyaltyIdempotencyConflictError } from "../../../../../../modules/commerce/application/loyalty-ledger";
import { loyaltyRefusalResponse } from "../../../../../../modules/commerce/application/loyalty-redemption-http";

const READ_GUARD = {
  moduleKey: "commerce",
  activityCode: COMMERCE_ORDERS_ACTIVITY_CODE,
  action: "read"
} as const;

const CREATE_GUARD = {
  moduleKey: "commerce",
  activityCode: COMMERCE_POS_ACTIVITY_CODE,
  action: "create"
} as const;

/**
 * Issue #285 (ADR-0025) — finalizing a sale with a balance DUE (`allowDue:
 * true`) is a different authority from ringing up a settled one: it hands
 * goods over on credit. The primary guard above (`commerce.pos.create`) is
 * checked for every caller before the handler runs; this second guard is made
 * in the handler, through the same chokepoint (`authorizeInTransaction`), only
 * when the body asks for a due sale — the shape `media/objects/{id}.ts`
 * established for a body-dependent second permission.
 */
const DUE_GUARD = {
  moduleKey: "commerce",
  activityCode: COMMERCE_POS_DUE_ACTIVITY_CODE,
  action: "create"
} as const;

/**
 * Issue #363 (ADR-0043, threat-model C-32) - spending a customer's points at
 * the counter is a different authority from ringing up a sale, and from
 * adjusting a balance (`commerce.loyalty_adjustments.create`): a cashier who may
 * sell may not thereby spend anyone's points. Made in the handler, through the
 * same chokepoint, only when the body asks to redeem.
 */
const LOYALTY_REDEEM_GUARD = {
  moduleKey: "commerce",
  activityCode: COMMERCE_LOYALTY_REDEMPTIONS_ACTIVITY_CODE,
  action: "create"
} as const;

const UUID_PATTERN =
  /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

type PreparedList = {
  cursor: KeysetCursor | null;
  dateFrom?: Date;
  dateTo?: Date;
  cashierTenantUserId?: string;
};

function parseDateParam(
  url: URL,
  name: string,
  endOfDay: boolean
): Date | Response | undefined {
  const raw = url.searchParams.get(name);
  if (!raw) return undefined;
  // A bare `YYYY-MM-DD` (the admin screen's `<input type="date">`) is read
  // as a whole day — inclusive end for `dateTo` — rather than the midnight
  // instant `new Date()` would give it.
  const dayOnly = /^\d{4}-\d{2}-\d{2}$/.test(raw);
  const parsed = new Date(
    dayOnly ? `${raw}T${endOfDay ? "23:59:59.999" : "00:00:00.000"}Z` : raw
  );
  if (Number.isNaN(parsed.getTime())) {
    return fail(400, "VALIDATION_ERROR", `${name} is not a valid date.`);
  }
  return parsed;
}

/**
 * `GET /api/v1/commerce/pos/orders` — POS history (Issue #116). The admin
 * order-list summary shape plus `paymentMethod`/`cashierTenantUserId`,
 * filtered `channel = 'pos'`; optional `dateFrom`/`dateTo`/`cashier` query
 * filters. Gated on `commerce.orders.read` (contract's own note: a POS
 * order is still an order; see `commerce-permissions.ts`'s header).
 */
export const GET = defineTenantRoute<PreparedList>({
  workClass: "interactive",
  prepare: ({ url }): PreparedList | Response => {
    const cursorParam = url.searchParams.get("cursor");
    let cursor: KeysetCursor | null = null;
    if (cursorParam) {
      const decoded = decodeKeysetCursor(cursorParam);
      if (!decoded)
        return fail(400, "VALIDATION_ERROR", "cursor is malformed.");
      cursor = decoded;
    }

    const dateFrom = parseDateParam(url, "dateFrom", false);
    if (dateFrom instanceof Response) return dateFrom;
    const dateTo = parseDateParam(url, "dateTo", true);
    if (dateTo instanceof Response) return dateTo;

    const cashierParam = url.searchParams.get("cashier");
    if (cashierParam && !UUID_PATTERN.test(cashierParam)) {
      return fail(400, "VALIDATION_ERROR", "cashier must be a UUID.");
    }

    return {
      cursor,
      dateFrom,
      dateTo,
      cashierTenantUserId: cashierParam ?? undefined
    };
  },
  authorize: READ_GUARD,
  handler: async ({ tx, tenantId, prepared }) => {
    const gate = await requireCommerceFeatureForOwnerRoute(tx, tenantId, "pos");
    if (gate) return gate;

    return ok(
      await listPosOrders(tx, tenantId, prepared.cursor, {
        dateFrom: prepared.dateFrom,
        dateTo: prepared.dateTo,
        cashierTenantUserId: prepared.cashierTenantUserId
      })
    );
  }
});

/**
 * `POST /api/v1/commerce/pos/orders` — a counter sale, `paid` immediately
 * (Issue #116). Requires `Idempotency-Key`. Gated on `commerce.pos.create`
 * — the only order-creation path in this module that needs a permission at
 * all (every other one is anonymous or provider/system-driven).
 */
export const POST = defineTenantRoute<CreatePosOrderInput>({
  workClass: "interactive",
  prepare: async ({ request }): Promise<CreatePosOrderInput | Response> => {
    const idempotencyKey = request.headers.get("idempotency-key");
    if (!idempotencyKey || idempotencyKey.trim().length === 0) {
      return fail(
        400,
        "IDEMPOTENCY_REQUIRED",
        "Idempotency-Key header is required."
      );
    }

    const bodyRead = await readJsonBody(request);
    if (bodyRead.tooLarge) return bodyTooLargeResponse(bodyRead.limitBytes);

    const result = validateCreatePosOrderInput(
      bodyRead.value ?? {},
      idempotencyKey
    );
    if (!result.valid) {
      return fail(
        400,
        "VALIDATION_ERROR",
        "Request body failed validation.",
        {},
        result.errors
      );
    }

    return result.value;
  },
  machineWrite: "refuse",
  authorize: CREATE_GUARD,
  handler: async ({ tx, tenantId, auth, prepared, locals, tokenHash, now }) => {
    const gate = await requireCommerceFeatureForOwnerRoute(tx, tenantId, "pos");
    if (gate) return gate;

    if (prepared.allowDue) {
      const dueAuth = await authorizeInTransaction(
        tx,
        tenantId,
        tokenHash,
        now,
        DUE_GUARD
      );
      if (!dueAuth.allowed) return dueAuth.denied;
    }

    if (prepared.loyaltyRedemption) {
      const redeemAuth = await authorizeInTransaction(
        tx,
        tenantId,
        tokenHash,
        now,
        LOYALTY_REDEEM_GUARD
      );
      if (!redeemAuth.allowed) return redeemAuth.denied;
    }

    try {
      const outcome = await createPosOrder(
        tx,
        tenantId,
        auth.context.tenantUserId,
        mediaLibraryPortAdapter,
        prepared,
        new Date(),
        locals.correlationId
      );
      if (outcome.kind === "invalid_phone") {
        return fail(
          400,
          "VALIDATION_ERROR",
          "customer.phone is not a valid Indonesian phone number.",
          {},
          [
            {
              field: "customer.phone",
              message: "customer.phone is not a valid Indonesian phone number."
            }
          ]
        );
      }
      // Both `"created"` and `"replayed"` return the SAME 201 body (a
      // replay is a client network retry, not a second order), matching
      // `createOrderFromCart`'s own idempotent-replay contract.
      return created(outcome.order);
    } catch (error) {
      // tx-swallow-ok: IdempotencyRaceLostError,
      // IdempotencyPayloadMismatchError, AllocationSourceKeyConflictError,
      // LoyaltyIdempotencyConflictError, PosLoyaltyRefusedError,
      // PosCartChangedError, InsufficientTenderError, OverpaymentError,
      // InvalidTenderPlanError, FeatureDisabledError,
      // PosRegisterSessionError, PosDueRequiresCustomerError,
      // InventoryLedgerRefusedError are raised by application code before a
      // write, or after the directory rolled its failed statement back to a
      // savepoint, so the transaction is healthy.
      if (error instanceof IdempotencyRaceLostError) {
        if (error.replay) {
          return jsonResponse(error.replay.responseBody, {
            status: error.replay.responseStatus
          });
        }
        return fail(
          409,
          "IDEMPOTENCY_CONFLICT",
          "Idempotency-Key was already used with a different request."
        );
      }
      if (
        error instanceof IdempotencyPayloadMismatchError ||
        error instanceof AllocationSourceKeyConflictError ||
        error instanceof LoyaltyIdempotencyConflictError
      ) {
        return fail(
          409,
          "IDEMPOTENCY_CONFLICT",
          "Idempotency-Key was already used with a different request."
        );
      }
      if (error instanceof PosLoyaltyRefusedError) {
        return loyaltyRefusalResponse(error.refusal);
      }
      if (error instanceof PosCartChangedError) {
        return fail(
          409,
          "CART_CHANGED",
          "One or more lines changed price/stock; re-quote and resubmit.",
          {},
          { quote: error.quote }
        );
      }
      if (error instanceof InsufficientTenderError) {
        return fail(
          409,
          "INSUFFICIENT_TENDER",
          "The tenders do not cover the order total.",
          {},
          { shortfall: error.shortfall }
        );
      }
      if (error instanceof OverpaymentError) {
        return fail(
          409,
          "OVERPAYMENT",
          "The non-cash tenders exceed the order total; only a cash tender may exceed it, as change.",
          {},
          { outstanding: error.outstanding, attempted: error.attempted }
        );
      }
      if (error instanceof InvalidTenderPlanError) {
        return fail(400, "VALIDATION_ERROR", error.message, {}, [
          { field: error.field, message: error.message }
        ]);
      }
      // Issue #288 - a gift-card / store-credit tender refused before anything
      // was written (unknown code, disabled/expired account, insufficient
      // balance, lookup throttle).
      const storedValue = storedValueTenderErrorResponse(error);
      if (storedValue) return storedValue;
      if (error instanceof FeatureDisabledError) {
        return fail(
          409,
          "FEATURE_DISABLED",
          `The "${error.feature}" feature is disabled for this tenant.`
        );
      }
      if (error instanceof PosRegisterSessionError) {
        // Issue #284 (ADR-0028) - the register gate. A missing register id is
        // a validation error; an unknown/foreign register is the one neutral
        // 404; the rest are conflicts with the shift's own state.
        switch (error.code) {
          case "REGISTER_REQUIRED":
            return fail(
              400,
              "VALIDATION_ERROR",
              "registerId is required while the register feature is on.",
              {},
              [
                {
                  field: "registerId",
                  message:
                    "registerId is required while the register feature is on."
                }
              ]
            );
          case "REGISTER_NOT_FOUND":
            return fail(404, "RESOURCE_NOT_FOUND", "Register not found.");
          case "REGISTER_SESSION_REQUIRED":
            return fail(
              409,
              "REGISTER_SESSION_REQUIRED",
              "The register has no open session; open one before ringing up a sale."
            );
          case "REGISTER_SESSION_CLOSING":
            return fail(
              409,
              "REGISTER_SESSION_CLOSING",
              "The register's session is being closed and accepts no sales."
            );
          case "NOT_SESSION_CASHIER":
            return fail(
              409,
              "NOT_SESSION_CASHIER",
              "The register's session belongs to another cashier; ask for a handover."
            );
        }
      }
      if (error instanceof PosDueRequiresCustomerError) {
        return fail(
          400,
          "VALIDATION_ERROR",
          "customer.phone is required for a sale left with a balance due.",
          {},
          [
            {
              field: "customer.phone",
              message:
                "customer.phone is required for a sale left with a balance due."
            }
          ]
        );
      }
      const inventoryFailure = inventoryErrorResponse(error);
      if (inventoryFailure) return inventoryFailure;
      throw error;
    }
  }
});
