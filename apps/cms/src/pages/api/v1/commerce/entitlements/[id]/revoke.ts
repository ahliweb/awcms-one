import { fail, ok } from "../../../../../../modules/_shared/api-response";
import { defineTenantRoute } from "../../../../../../modules/_shared/tenant-route";
import { revokeEntitlementByAdmin } from "../../../../../../modules/commerce/application/commerce-entitlement-directory";
import { COMMERCE_ENTITLEMENTS_ACTIVITY_CODE } from "../../../../../../modules/commerce/domain/commerce-permissions";
import { isUuid } from "../../../../../../modules/commerce/domain/register";

/**
 * `POST /api/v1/commerce/entitlements/{id}/revoke` (Issue #267, IRMbyDUS) —
 * an administrator ends one entitlement, whatever happens to the money of its
 * order later. A cancellation or a full refund closes access without it, but
 * after a refund the full price would open it again (ADR-0069). Sets `status = 'revoked'`/`revoked_at`;
 * `verifyEntitlement` reflects it on its very next call, no caching anywhere
 * in between.
 */
const UPDATE_GUARD = {
  moduleKey: "commerce",
  activityCode: COMMERCE_ENTITLEMENTS_ACTIVITY_CODE,
  action: "update"
} as const;

export const POST = defineTenantRoute({
  workClass: "interactive",
  machineWrite: "refuse",
  authorize: UPDATE_GUARD,
  handler: async ({ tx, tenantId, auth, params }) => {
    const entitlementId = params.id;
    if (!isUuid(entitlementId)) {
      return fail(404, "RESOURCE_NOT_FOUND", "Entitlement not found.");
    }

    const result = await revokeEntitlementByAdmin(
      tx,
      tenantId,
      entitlementId,
      auth.context.tenantUserId
    );

    if (result.kind === "not_found")
      return fail(404, "RESOURCE_NOT_FOUND", "Entitlement not found.");
    if (result.kind === "already_revoked")
      return fail(
        409,
        "ALREADY_REVOKED",
        "This entitlement has already been revoked."
      );

    return ok(result.entitlement);
  }
});
