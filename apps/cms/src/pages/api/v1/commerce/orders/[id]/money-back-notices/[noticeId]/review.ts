import { fail, ok } from "../../../../../../../../modules/_shared/api-response";
import { defineTenantRoute } from "../../../../../../../../modules/_shared/tenant-route";
import {
  bodyTooLargeResponse,
  readJsonBody
} from "../../../../../../../../lib/security/request-body-limit";
import {
  listMoneyBackNoticesForOrder,
  reviewMoneyBackNotice
} from "../../../../../../../../modules/commerce/application/money-back-notices";
import { COMMERCE_ORDERS_ACTIVITY_CODE } from "../../../../../../../../modules/commerce/domain/commerce-permissions";
import { parseMoneyBackReview } from "../../../../../../../../modules/commerce/domain/money-back-notice";
import { isUuid } from "../../../../../../../../modules/commerce/domain/register";

const UPDATE_GUARD = {
  moduleKey: "commerce",
  activityCode: COMMERCE_ORDERS_ACTIVITY_CODE,
  action: "update"
} as const;

/**
 * `POST /api/v1/commerce/orders/{id}/money-back-notices/{noticeId}/review`
 * (Issue #712, ADR-0071) — a person closes the mark that a provider's report of
 * returned money put on the order, and says why.
 *
 * It changes the mark and nothing else: recording the refund or canceling the
 * order is an action of its own. A machine credential is refused, because the
 * whole point of the mark is that somebody looked.
 *
 * No `Idempotency-Key`: a mark closes once, and a repeat answers
 * `409 ALREADY_REVIEWED`.
 */
export const POST = defineTenantRoute<{ note: string }>({
  workClass: "interactive",
  prepare: async ({ request }) => {
    const bodyRead = await readJsonBody(request);
    if (bodyRead.tooLarge) return bodyTooLargeResponse(bodyRead.limitBytes);

    const result = parseMoneyBackReview(bodyRead.value);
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
  authorize: UPDATE_GUARD,
  handler: async ({ tx, tenantId, auth, params, prepared, locals }) => {
    const { id: orderId, noticeId } = params;
    if (!isUuid(orderId) || !isUuid(noticeId)) {
      return fail(404, "RESOURCE_NOT_FOUND", "Notice not found.");
    }

    const outcome = await reviewMoneyBackNotice(tx, tenantId, {
      orderId,
      noticeId,
      note: prepared.note,
      actorTenantUserId: auth.context.tenantUserId,
      correlationId: locals.correlationId
    });
    if (outcome.kind === "not_found") {
      return fail(404, "RESOURCE_NOT_FOUND", "Notice not found.");
    }
    if (outcome.kind === "already_reviewed") {
      return fail(
        409,
        "ALREADY_REVIEWED",
        "This notice was already closed. Reload the order to see when and why."
      );
    }
    const notices = await listMoneyBackNoticesForOrder(tx, tenantId, orderId);
    return ok(notices.find((notice) => notice.id === noticeId));
  }
});
