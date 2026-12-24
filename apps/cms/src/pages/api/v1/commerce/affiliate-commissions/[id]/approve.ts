import {
  fail,
  jsonResponse,
  ok
} from "../../../../../../modules/_shared/api-response";
import { defineTenantRoute } from "../../../../../../modules/_shared/tenant-route";
import {
  computeRequestHash,
  saveIdempotencyRecord,
  userIdempotencyActor
} from "../../../../../../modules/_shared/idempotency";
import {
  approveAffiliateCommission,
  InvalidCommissionTransitionError
} from "../../../../../../modules/commerce/application/affiliate-directory";
import { claimIdempotencyKey } from "../../../../../../modules/commerce/application/idempotency-claim";
import { COMMERCE_AFFILIATE_COMMISSIONS_ACTIVITY_CODE } from "../../../../../../modules/commerce/domain/commerce-permissions";
import { isUuid } from "../../../../../../modules/commerce/domain/register";

const IDEMPOTENCY_SCOPE = "commerce_affiliate_commission_approve";

const UPDATE_GUARD = {
  moduleKey: "commerce",
  activityCode: COMMERCE_AFFILIATE_COMMISSIONS_ACTIVITY_CODE,
  action: "update"
} as const;

type Prepared = { idempotencyKey: string };

/** `POST /api/v1/commerce/affiliate-commissions/{id}/approve` — `pending -> approved` (Issue #92). High-risk mutation: requires `Idempotency-Key`. */
export const POST = defineTenantRoute<Prepared>({
  workClass: "interactive",
  prepare: ({ request }): Prepared | Response => {
    const idempotencyKey = request.headers.get("idempotency-key");
    if (!idempotencyKey) {
      return fail(
        400,
        "IDEMPOTENCY_REQUIRED",
        "Idempotency-Key header is required."
      );
    }
    return { idempotencyKey };
  },
  machineWrite: "refuse",
  authorize: UPDATE_GUARD,
  handler: async ({ tx, tenantId, auth, params, prepared, locals }) => {
    const commissionId = params.id;
    if (!isUuid(commissionId)) {
      return fail(404, "RESOURCE_NOT_FOUND", "Commission not found.");
    }

    const requestHash = computeRequestHash({
      commissionId,
      action: "approve"
    });

    const existing = await claimIdempotencyKey(
      tx,
      tenantId,
      IDEMPOTENCY_SCOPE,
      prepared.idempotencyKey,
      userIdempotencyActor(auth.context.tenantUserId)
    );
    if (existing) {
      if (existing.requestHash !== requestHash) {
        return fail(
          409,
          "IDEMPOTENCY_CONFLICT",
          "Idempotency-Key was already used with a different request."
        );
      }
      return jsonResponse(existing.responseBody, {
        status: existing.responseStatus
      });
    }

    try {
      const updated = await approveAffiliateCommission(
        tx,
        tenantId,
        auth.context.tenantUserId,
        commissionId,
        locals.correlationId
      );
      if (!updated) {
        return fail(404, "RESOURCE_NOT_FOUND", "Commission not found.");
      }

      const successResponse = ok(updated);
      const successBody = await successResponse.clone().json();
      await saveIdempotencyRecord(
        tx,
        tenantId,
        IDEMPOTENCY_SCOPE,
        prepared.idempotencyKey,
        userIdempotencyActor(auth.context.tenantUserId),
        requestHash,
        200,
        successBody
      );
      return successResponse;
    } catch (error) {
      // tx-swallow-ok: InvalidCommissionTransitionError is raised by
      // application code before a write, or after the directory rolled its
      // failed statement back to a savepoint, so the transaction is healthy.
      if (error instanceof InvalidCommissionTransitionError) {
        return fail(409, "COMMISSION_NOT_APPROVABLE", error.message);
      }
      throw error;
    }
  }
});
