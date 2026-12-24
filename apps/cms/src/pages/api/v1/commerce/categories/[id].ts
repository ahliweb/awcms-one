import { fail, ok } from "../../../../../modules/_shared/api-response";
import { defineTenantRoute } from "../../../../../modules/_shared/tenant-route";
import {
  bodyTooLargeResponse,
  readJsonBody
} from "../../../../../lib/security/request-body-limit";
import {
  deleteCategory,
  DuplicateCategorySlugError,
  fetchCategoryById,
  updateCategory
} from "../../../../../modules/commerce/application/category-directory";
import {
  validateUpdateCategoryInput,
  type UpdateCategoryInput
} from "../../../../../modules/commerce/domain/category-validation";
import { COMMERCE_CATEGORIES_ACTIVITY_CODE } from "../../../../../modules/commerce/domain/commerce-permissions";
import { isUuid } from "../../../../../modules/commerce/domain/register";

const READ_GUARD = {
  moduleKey: "commerce",
  activityCode: COMMERCE_CATEGORIES_ACTIVITY_CODE,
  action: "read"
} as const;
const UPDATE_GUARD = {
  moduleKey: "commerce",
  activityCode: COMMERCE_CATEGORIES_ACTIVITY_CODE,
  action: "update"
} as const;
const DELETE_GUARD = {
  moduleKey: "commerce",
  activityCode: COMMERCE_CATEGORIES_ACTIVITY_CODE,
  action: "delete"
} as const;

/** `GET /api/v1/commerce/categories/{id}` — fetch one category. */
export const GET = defineTenantRoute({
  workClass: "interactive",
  authorize: READ_GUARD,
  handler: async ({ tx, tenantId, params }) => {
    const categoryId = params.id;
    if (!isUuid(categoryId)) {
      return fail(404, "RESOURCE_NOT_FOUND", "Category not found.");
    }

    const category = await fetchCategoryById(tx, tenantId, categoryId);
    if (!category) {
      return fail(404, "RESOURCE_NOT_FOUND", "Category not found.");
    }

    return ok(category);
  }
});

/** `PATCH /api/v1/commerce/categories/{id}` — update name/slug/icon. No `parentId` — see `category-validation.ts`. */
export const PATCH = defineTenantRoute({
  workClass: "interactive",
  prepare: async ({ request }): Promise<UpdateCategoryInput | Response> => {
    const bodyRead = await readJsonBody(request);
    if (bodyRead.tooLarge) return bodyTooLargeResponse(bodyRead.limitBytes);

    const validation = validateUpdateCategoryInput(bodyRead.value);
    if (!validation.valid) {
      return fail(
        400,
        "VALIDATION_ERROR",
        "Category update input is invalid.",
        {},
        validation.errors
      );
    }

    return validation.value;
  },
  machineWrite: {
    admit:
      "catalog data (products, variants, images, categories); ADR-0092 write credentials are meant for catalog integrations"
  },
  authorize: UPDATE_GUARD,
  handler: async ({ tx, tenantId, auth, params, prepared, locals }) => {
    const categoryId = params.id;
    if (!isUuid(categoryId)) {
      return fail(404, "RESOURCE_NOT_FOUND", "Category not found.");
    }

    try {
      const category = await updateCategory(
        tx,
        tenantId,
        auth.context.tenantUserId,
        categoryId,
        prepared,
        locals.correlationId
      );
      if (!category) {
        return fail(404, "RESOURCE_NOT_FOUND", "Category not found.");
      }

      return ok(category);
    } catch (error) {
      // tx-swallow-ok: DuplicateCategorySlugError is raised by application
      // code before a write, or after the directory rolled its failed
      // statement back to a savepoint, so the transaction is healthy.
      // `DuplicateCategorySlugError` is thrown after the directory rolled the
      // failed statement back to a savepoint, so the transaction is still
      // usable (same rule as `POST /categories`).
      if (error instanceof DuplicateCategorySlugError) {
        return fail(409, "CATEGORY_SLUG_ALREADY_EXISTS", error.message);
      }

      throw error;
    }
  }
});

/**
 * `DELETE /api/v1/commerce/categories/{id}` — soft delete (audited). Not a
 * hard delete, and this slice ships no restore endpoint — see the module
 * README's "No restore endpoint" section.
 */
export const DELETE = defineTenantRoute({
  workClass: "interactive",
  authorize: DELETE_GUARD,
  handler: async ({ tx, tenantId, auth, params, locals }) => {
    const categoryId = params.id;
    if (!isUuid(categoryId)) {
      return fail(404, "RESOURCE_NOT_FOUND", "Category not found.");
    }

    const deleted = await deleteCategory(
      tx,
      tenantId,
      auth.context.tenantUserId,
      categoryId,
      locals.correlationId
    );
    if (!deleted) {
      return fail(404, "RESOURCE_NOT_FOUND", "Category not found.");
    }

    return ok({ id: categoryId, status: "deleted" });
  }
});
