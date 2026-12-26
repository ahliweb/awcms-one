import { fail, ok } from "../../../../../../modules/_shared/api-response";
import { defineTenantRoute } from "../../../../../../modules/_shared/tenant-route";
import {
  DuplicateCategorySlugError,
  restoreCategory
} from "../../../../../../modules/commerce/application/category-directory";
import { COMMERCE_CATEGORIES_ACTIVITY_CODE } from "../../../../../../modules/commerce/domain/commerce-permissions";
import { isUuid } from "../../../../../../modules/commerce/domain/register";

const RESTORE_GUARD = {
  moduleKey: "commerce",
  activityCode: COMMERCE_CATEGORIES_ACTIVITY_CODE,
  action: "restore"
} as const;

/**
 * `POST /api/v1/commerce/categories/{id}/restore` (Issue #23) — same shape
 * as `products/[id]/restore.ts`: 404 when the id is not currently
 * soft-deleted, 409 when a live category has since taken the same slug.
 */
export const POST = defineTenantRoute({
  workClass: "interactive",
  authorize: RESTORE_GUARD,
  handler: async ({ tx, tenantId, auth, params, locals }) => {
    const categoryId = params.id;
    if (!isUuid(categoryId)) {
      return fail(
        404,
        "RESOURCE_NOT_FOUND",
        "Category not found or not currently soft-deleted."
      );
    }

    try {
      const category = await restoreCategory(
        tx,
        tenantId,
        auth.context.tenantUserId,
        categoryId,
        locals.correlationId
      );

      if (!category) {
        return fail(
          404,
          "RESOURCE_NOT_FOUND",
          "Category not found or not currently soft-deleted."
        );
      }

      return ok(category);
    } catch (error) {
      // tx-swallow-ok: DuplicateCategorySlugError is raised by application
      // code before a write, or after the directory rolled its failed
      // statement back to a savepoint, so the transaction is healthy.
      if (error instanceof DuplicateCategorySlugError) {
        return fail(409, "CATEGORY_SLUG_ALREADY_EXISTS", error.message);
      }

      throw error;
    }
  }
});
