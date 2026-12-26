/**
 * `GET /api/v1/commerce/expenses/{id}/receipt-url` — a short-lived presigned GET
 * URL for an expense's PRIVATE receipt (Issue #294, ADR-0031).
 *
 * Gated on `commerce.expense_receipts.read` - deliberately NOT implied by
 * `commerce.expenses.read` (a receipt can show a person's name or an account
 * number) and NOT satisfied by `media_library.media.download` (that key is for
 * administering the media library; this route reaches only the object attached
 * to THIS expense, resolved server-side - never a caller-supplied media id, which
 * would turn the route into a read of any private object).
 *
 * Fails closed: the object is re-verified on EVERY call by the media library's
 * own rule (`resolvePrivateDownloadTarget`: private, verified and recorded in the
 * private bucket), and there is no fallback to the public bucket. Every decision
 * about a receipt is audited (`media.download`), granted or refused.
 *
 * The link is signed before the transaction commits, which is safe here: signing
 * is a local computation (ADR-0006), and the answer leaves only after the commit,
 * so nobody receives a link whose audit row was lost. The URL is returned with
 * `Cache-Control: no-store` and is never logged.
 */
import { fail, ok } from "../../../../../../modules/_shared/api-response";
import { defineTenantRoute } from "../../../../../../modules/_shared/tenant-route";
import { fetchExpenseReceiptObjectId } from "../../../../../../modules/commerce/application/expense-directory";
import { requireExpenseFeature } from "../../../../../../modules/commerce/application/expense-http";
import {
  recordMediaDownloadIssuance,
  signPrivateMediaLink
} from "../../../../../../modules/commerce/application/private-media-download";
import { isUuid } from "../../../../../../modules/commerce/domain/register";
import { COMMERCE_EXPENSE_RECEIPTS_ACTIVITY_CODE } from "../../../../../../modules/commerce/domain/commerce-permissions";
import { resolvePrivateDownloadTarget } from "../../../../../../modules/media-library/application/media-private-download";
import { resolveReadyPrivateMediaConfig } from "../../../../../../modules/media-library/domain/private-media-readiness";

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

    const storage = resolveReadyPrivateMediaConfig();
    if (!storage) {
      return fail(
        502,
        "PROVIDER_ERROR",
        "Private media storage is not configured for this deployment."
      );
    }

    const file = await resolvePrivateDownloadTarget(
      tx,
      tenantId,
      receipt.mediaObjectId,
      storage.config.bucket
    );
    await recordMediaDownloadIssuance(tx, {
      tenantId,
      mediaObjectId: receipt.mediaObjectId,
      outcome: file.kind === "eligible" ? "issued" : "denied_not_downloadable",
      actorTenantUserId: auth.context.tenantUserId,
      correlationId: locals.correlationId
    });
    if (file.kind !== "eligible") {
      return fail(
        409,
        "EXPENSE_RECEIPT_UNAVAILABLE",
        "The receipt is not in a state that can be downloaded."
      );
    }

    return ok(
      { expenseId: params.id, ...signPrivateMediaLink(storage, file) },
      {},
      { "cache-control": "no-store" }
    );
  }
});
