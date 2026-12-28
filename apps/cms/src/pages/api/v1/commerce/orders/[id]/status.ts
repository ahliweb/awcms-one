import { fail, ok } from "../../../../../../modules/_shared/api-response";
import { defineTenantRoute } from "../../../../../../modules/_shared/tenant-route";
import {
  bodyTooLargeResponse,
  readJsonBody
} from "../../../../../../lib/security/request-body-limit";
import {
  IllegalOrderStatusTransitionError,
  PaymentNotSettledError,
  updateOrderStatusByAdmin
} from "../../../../../../modules/commerce/application/order-directory";
import { COMMERCE_ORDERS_ACTIVITY_CODE } from "../../../../../../modules/commerce/domain/commerce-permissions";
import {
  ORDER_STATUSES,
  type OrderStatus
} from "../../../../../../modules/commerce/domain/order-status";
import { isUuid } from "../../../../../../modules/commerce/domain/register";
import { BookingOrderUseAdapterError } from "../../../../../../modules/commerce/application/booking-order-guards";
import { inventoryErrorResponse } from "../../../../../../modules/commerce/application/commerce-inventory-http";
import { textFieldProblem } from "../../../../../../modules/_shared/body-fields";
import { normalizeOptionalText } from "../../../../../../modules/commerce/domain/optional-text";

/** `PATCH /api/v1/commerce/orders/{id}/status` — admin status transition, enforced through `domain/order-status.ts`'s legal-transition table (Issue #29). */
const UPDATE_GUARD = {
  moduleKey: "commerce",
  activityCode: COMMERCE_ORDERS_ACTIVITY_CODE,
  action: "update"
} as const;

type PreparedStatus = { status: OrderStatus; note: string | null };

export const PATCH = defineTenantRoute({
  workClass: "interactive",
  prepare: async ({ request }): Promise<PreparedStatus | Response> => {
    const bodyRead = await readJsonBody(request);
    if (bodyRead.tooLarge) return bodyTooLargeResponse(bodyRead.limitBytes);

    const record =
      bodyRead.value && typeof bodyRead.value === "object"
        ? (bodyRead.value as Record<string, unknown>)
        : {};

    if (
      typeof record.status !== "string" ||
      !(ORDER_STATUSES as readonly string[]).includes(record.status)
    ) {
      return fail(
        400,
        "VALIDATION_ERROR",
        `status must be one of: ${ORDER_STATUSES.join(", ")}.`
      );
    }

    const noteProblem = textFieldProblem(record, [], ["note"]);
    if (noteProblem) return fail(400, "VALIDATION_ERROR", noteProblem);

    const note = normalizeOptionalText(record.note)?.slice(0, 500) ?? null;
    return { status: record.status as OrderStatus, note };
  },
  machineWrite: "refuse",
  authorize: UPDATE_GUARD,
  handler: async ({ tx, tenantId, auth, params, prepared }) => {
    const orderId = params.id;
    if (!isUuid(orderId)) {
      return fail(404, "RESOURCE_NOT_FOUND", "Order not found.");
    }

    try {
      const updated = await updateOrderStatusByAdmin(
        tx,
        tenantId,
        auth.context.tenantUserId,
        orderId,
        prepared.status,
        prepared.note
      );
      if (!updated) return fail(404, "RESOURCE_NOT_FOUND", "Order not found.");
      return ok({ status: prepared.status });
    } catch (error) {
      // tx-swallow-ok: PaymentNotSettledError,
      // IllegalOrderStatusTransitionError, InventoryLedgerRefusedError are
      // raised by application code before a write, or after the directory
      // rolled its failed statement back to a savepoint, so the transaction
      // is healthy.
      if (error instanceof PaymentNotSettledError) {
        // Issue #285: `paid` is derived from the payment ledger — record the
        // payment (`POST .../orders/{id}/payments`) and the order moves by
        // itself once settlement reaches the total.
        return fail(
          409,
          "PAYMENT_NOT_SETTLED",
          error.message,
          {},
          { outstanding: error.outstanding }
        );
      }
      if (error instanceof BookingOrderUseAdapterError) {
        // Issue #380 (ADR-0045 G11): a paid booking order is cancelled through
        // its reservation, never by the generic status edge.
        return fail(409, "BOOKING_ORDER_USE_ADAPTER", error.message);
      }
      if (error instanceof IllegalOrderStatusTransitionError) {
        return fail(
          409,
          "ILLEGAL_STATUS_TRANSITION",
          error.message,
          {},
          error.errors
        );
      }
      const inventoryFailure = inventoryErrorResponse(error);
      if (inventoryFailure) return inventoryFailure;
      throw error;
    }
  }
});
