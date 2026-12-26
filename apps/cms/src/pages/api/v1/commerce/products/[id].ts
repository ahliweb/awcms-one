import { fail, ok } from "../../../../../modules/_shared/api-response";
import { defineTenantRoute } from "../../../../../modules/_shared/tenant-route";
import {
  bodyTooLargeResponse,
  readJsonBody
} from "../../../../../lib/security/request-body-limit";
import { mediaLibraryPortAdapter } from "../../../../../modules/media-library/application/media-library-port-adapter";
import { attachPublicAttributes } from "../../../../../modules/commerce/application/attribute-value-directory";
import {
  attachProductRelations,
  deleteProduct,
  DuplicateProductSkuError,
  DuplicateProductSlugError,
  fetchProductById,
  IllegalProductStatusTransitionError,
  InvalidSizeChartFieldsError,
  ProductCategoryNotFoundError,
  updateProduct
} from "../../../../../modules/commerce/application/product-directory";
import { StoreImageReferenceInvalidError } from "../../../../../modules/commerce/application/store-image-reference";
import {
  validateUpdateProductInput,
  type UpdateProductInput
} from "../../../../../modules/commerce/domain/product-validation";
import { COMMERCE_PRODUCTS_ACTIVITY_CODE } from "../../../../../modules/commerce/domain/commerce-permissions";
import { isUuid } from "../../../../../modules/commerce/domain/register";
import { BundleDefinitionInvalidError } from "../../../../../modules/commerce/application/bundle-directory";
import { AllowDpManagedByPolicyError } from "../../../../../modules/commerce/application/booking-deposit-policies";
import { inventoryErrorResponse } from "../../../../../modules/commerce/application/commerce-inventory-http";

const READ_GUARD = {
  moduleKey: "commerce",
  activityCode: COMMERCE_PRODUCTS_ACTIVITY_CODE,
  action: "read"
} as const;
const UPDATE_GUARD = {
  moduleKey: "commerce",
  activityCode: COMMERCE_PRODUCTS_ACTIVITY_CODE,
  action: "update"
} as const;
const DELETE_GUARD = {
  moduleKey: "commerce",
  activityCode: COMMERCE_PRODUCTS_ACTIVITY_CODE,
  action: "delete"
} as const;

/** `GET /api/v1/commerce/products/{id}` — fetch one product, with images[]/variants[] resolved (Issue #23). */
export const GET = defineTenantRoute({
  workClass: "interactive",
  authorize: READ_GUARD,
  handler: async ({ tx, tenantId, params }) => {
    const productId = params.id;
    if (!isUuid(productId)) {
      return fail(404, "RESOURCE_NOT_FOUND", "Product not found.");
    }

    const product = await fetchProductById(tx, tenantId, productId);
    if (!product) {
      return fail(404, "RESOURCE_NOT_FOUND", "Product not found.");
    }

    const [withRelations] = await attachProductRelations(
      tx,
      tenantId,
      mediaLibraryPortAdapter,
      [product]
    );
    // Issue #291 — additive `attributes[]` (public, visible-only) on the
    // product and on each variant.
    const [withAttributes] = await attachPublicAttributes(tx, tenantId, [
      withRelations!
    ]);

    return ok(withAttributes);
  }
});

/**
 * `PATCH /api/v1/commerce/products/{id}` — update, including a status
 * transition. There is no dedicated status endpoint: `status` travels through
 * this same request, checked against `product-status.ts`'s `LEGAL_TRANSITIONS`
 * by `updateProduct` before any write. Issue #23 adds every parity field to
 * the same request; `sizeChartType`'s cross-field consistency
 * (`domain/size-chart.ts`) is checked the same way.
 */
export const PATCH = defineTenantRoute({
  workClass: "interactive",
  prepare: async ({ request }): Promise<UpdateProductInput | Response> => {
    const bodyRead = await readJsonBody(request);
    if (bodyRead.tooLarge) return bodyTooLargeResponse(bodyRead.limitBytes);

    const validation = validateUpdateProductInput(bodyRead.value);
    if (!validation.valid) {
      return fail(
        400,
        "VALIDATION_ERROR",
        "Product update input is invalid.",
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
    const productId = params.id;
    if (!isUuid(productId)) {
      return fail(404, "RESOURCE_NOT_FOUND", "Product not found.");
    }

    try {
      const product = await updateProduct(
        tx,
        tenantId,
        auth.context.tenantUserId,
        productId,
        prepared,
        locals.correlationId
      );
      if (!product) {
        return fail(404, "RESOURCE_NOT_FOUND", "Product not found.");
      }

      const [withRelations] = await attachProductRelations(
        tx,
        tenantId,
        mediaLibraryPortAdapter,
        [product]
      );

      return ok(withRelations);
    } catch (error) {
      // tx-swallow-ok: ProductCategoryNotFoundError,
      // IllegalProductStatusTransitionError, InvalidSizeChartFieldsError,
      // StoreImageReferenceInvalidError,
      // DuplicateProductSlugError, DuplicateProductSkuError,
      // BundleDefinitionInvalidError, InventoryLedgerRefusedError are raised
      // by application code before a write, or after the directory rolled its
      // failed statement back to a savepoint, so the transaction is healthy.
      // Every one of these is raised either before the UPDATE runs
      // (`ProductCategoryNotFoundError`, `IllegalProductStatusTransitionError`,
      // `InvalidSizeChartFieldsError`, `StoreImageReferenceInvalidError`) or
      // after the directory rolled the failed UPDATE back to a savepoint (the
      // two duplicate errors) — so the transaction is still usable in every
      // branch.
      if (error instanceof ProductCategoryNotFoundError) {
        return fail(
          400,
          "VALIDATION_ERROR",
          "Product update input is invalid.",
          {},
          [{ field: "categoryId", message: error.message }]
        );
      }

      if (error instanceof IllegalProductStatusTransitionError) {
        return fail(
          400,
          "VALIDATION_ERROR",
          "Product update input is invalid.",
          {},
          error.errors
        );
      }

      if (error instanceof InvalidSizeChartFieldsError) {
        return fail(
          400,
          "VALIDATION_ERROR",
          "Product update input is invalid.",
          {},
          error.errors
        );
      }

      if (error instanceof StoreImageReferenceInvalidError) {
        return fail(
          400,
          "VALIDATION_ERROR",
          "Product update input is invalid.",
          {},
          [{ field: error.field, message: error.message }]
        );
      }

      if (error instanceof DuplicateProductSlugError) {
        return fail(409, "PRODUCT_SLUG_ALREADY_EXISTS", error.message);
      }

      if (error instanceof DuplicateProductSkuError) {
        return fail(409, "PRODUCT_SKU_ALREADY_EXISTS", error.message);
      }

      if (error instanceof BundleDefinitionInvalidError) {
        return fail(
          400,
          "VALIDATION_ERROR",
          "Product update input is invalid.",
          {},
          error.errors
        );
      }

      if (error instanceof AllowDpManagedByPolicyError) {
        return fail(409, "ALLOW_DP_MANAGED_BY_POLICY", error.message);
      }

      const inventoryFailure = inventoryErrorResponse(error);
      if (inventoryFailure) return inventoryFailure;
      throw error;
    }
  }
});

/**
 * `DELETE /api/v1/commerce/products/{id}` — soft delete (audited). Not a hard
 * delete; restore it with `POST /api/v1/commerce/products/{id}/restore`
 * (Issue #23).
 */
export const DELETE = defineTenantRoute({
  workClass: "interactive",
  authorize: DELETE_GUARD,
  handler: async ({ tx, tenantId, auth, params, locals }) => {
    const productId = params.id;
    if (!isUuid(productId)) {
      return fail(404, "RESOURCE_NOT_FOUND", "Product not found.");
    }

    const deleted = await deleteProduct(
      tx,
      tenantId,
      auth.context.tenantUserId,
      productId,
      locals.correlationId
    );
    if (!deleted) {
      return fail(404, "RESOURCE_NOT_FOUND", "Product not found.");
    }

    return ok({ id: productId, status: "deleted" });
  }
});
