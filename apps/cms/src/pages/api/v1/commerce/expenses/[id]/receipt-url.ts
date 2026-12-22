/**
 * `GET /api/v1/commerce/expenses/{id}/receipt-url` — a short-lived presigned GET
 * URL for an expense's PRIVATE receipt (Issue #294, ADR-0031; the same issuance
 * mechanism as `GET /api/v1/media/objects/{id}/download-url`, #268).
 *
 * Gated on `commerce.expense_receipts.read` - deliberately NOT implied by
 * `commerce.expenses.read` (a receipt can show a person's name or an account
 * number) and NOT satisfied by `media_library.media.download` (that key is for
 * administering the media library; this route reaches only the object attached
 * to THIS expense, resolved server-side - never a caller-supplied media id, which
 * would turn the route into a read of any private object).
 *
 * Fails closed: the object is re-verified on EVERY issuance (it must still be a
 * verified `private` object); a missing receipt, a soft-deleted or
 * public-by-mistake object, and an expense of another tenant are all
 * non-issuing answers. Every issuance decision that reaches a real object is
 * audited (`media.download`, `recordMediaDownloadIssuance`), granted or refused.
 * `presignDownloadUrl` is a pure local HMAC computation (no network round trip),
 * so signing inside the transaction does not breach ADR-0006 - the same
 * reasoning as the media route. The URL is returned with `Cache-Control:
 * no-store` and is never logged.
 */
import { fail } from "../../../../../../modules/_shared/api-response";
import { defineTenantRoute } from "../../../../../../modules/_shared/tenant-route";
import { fetchExpenseReceiptObjectId } from "../../../../../../modules/commerce/application/expense-directory";
import { requireExpenseFeature } from "../../../../../../modules/commerce/application/expense-http";
import { isUuid } from "../../../../../../modules/commerce/domain/register";
import { COMMERCE_EXPENSE_RECEIPTS_ACTIVITY_CODE } from "../../../../../../modules/commerce/domain/commerce-permissions";
import { recordMediaDownloadIssuance } from "../../../../../../modules/media-library/application/media-download-audit";
import { fetchNewsMediaObjectById } from "../../../../../../modules/media-library/application/media-object-directory";

const READ_GUARD = {
  moduleKey: "commerce",
  activityCode: COMMERCE_EXPENSE_RECEIPTS_ACTIVITY_CODE,
  action: "read"
} as const;

export const GET = defineTenantRoute({
  workClass: "interactive",
  authorize: READ_GUARD,
  handler: async ({ tx, tenantId, auth, params, locals }) => {
    const gate = await requireExpenseFeature(tx, tenantId);
    if (gate) return gate;
    if (!isUuid(params.id)) {
      return fail(404, "RESOURCE_NOT_FOUND", "Expense not found.");
    }

    const receipt = await fetchExpenseReceiptObjectId(tx, tenantId, params.id);
    if (!receipt.found) {
      return fail(404, "RESOURCE_NOT_FOUND", "Expense not found.");
    }
    if (receipt.mediaObjectId === null) {
      return fail(404, "RESOURCE_NOT_FOUND", "This expense has no receipt.");
    }

    const media = await fetchNewsMediaObjectById(
      tx,
      tenantId,
      receipt.mediaObjectId
    );
    if (!media) {
      return fail(404, "RESOURCE_NOT_FOUND", "This expense has no receipt.");
    }
    // awcms-one (sync v11, stage B): private objects now live in their own
    // private bucket (upstream ADR-0186). Signing with the public-bucket
    // configuration this route used would mint a link into the wrong bucket, so
    // no URL is issued until the route is ported to upstream's
    // `resolvePrivateDownloadTarget`. Every request is refused and audited.
    await recordMediaDownloadIssuance(tx, {
      tenantId,
      mediaObjectId: media.id,
      objectKey: media.objectKey,
      outcome: "denied_not_downloadable",
      actorTenantUserId: auth.context.tenantUserId,
      correlationId: locals.correlationId
    });
    return fail(
      409,
      "EXPENSE_RECEIPT_UNAVAILABLE",
      "The receipt is not in a state that can be downloaded."
    );
  }
});
