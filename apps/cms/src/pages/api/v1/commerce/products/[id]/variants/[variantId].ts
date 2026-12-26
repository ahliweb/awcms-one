import { fail, ok } from "../../../../../../../modules/_shared/api-response";
import { defineTenantRoute } from "../../../../../../../modules/_shared/tenant-route";
import {
  bodyTooLargeResponse,
  readJsonBody
} from "../../../../../../../lib/security/request-body-limit";
import {
  deleteProductVariant,
  DuplicateVariantSkuError,
  updateProductVariant
} from "../../../../../../../modules/commerce/application/product-variant-directory";
import { StoreImageReferenceInvalidError } from "../../../../../../../modules/commerce/application/store-image-reference";
import {
  validateUpdateProductVariantInput,
  type UpdateProductVariantInput
} from "../../../../../../../modules/commerce/domain/product-variant-validation";
import { COMMERCE_PRODUCTS_ACTIVITY_CODE } from "../../../../../../../modules/commerce/domain/commerce-permissions";
import { isUuid } from "../../../../../../../modules/commerce/domain/register";
import { inventoryErrorResponse } from "../../../../../../../modules/commerce/application/commerce-inventory-http";

const UPDATE_GUARD = {
  moduleKey: "commerce",
  activityCode: COMMERCE_PRODUCTS_ACTIVITY_CODE,
  action: "update"
} as const;

/** `PATCH /api/v1/commerce/products/{id}/variants/{variantId}` (Issue #23). */
export const PATCH = defineTenantRoute({
  workClass: "interactive",
  prepare: async ({
    request
  }): Promise<UpdateProductVariantInput | Response> => {
    const bodyRead = await readJsonBody(request);
    if (bodyRead.tooLarge) return bodyTooLargeResponse(bodyRead.limitBytes);

    const validation = validateUpdateProductVariantInput(bodyRead.value);
    if (!validation.valid) {
      return fail(
        400,
        "VALIDATION_ERROR",
        "Product variant update input is invalid.",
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
    const variantId = params.variantId;
    if (!isUuid(productId) || !isUuid(variantId)) {
      return fail(404, "RESOURCE_NOT_FOUND", "Product variant not found.");
    }

    try {
      const variant = await updateProductVariant(
        tx,
        tenantId,
        auth.context.tenantUserId,
        productId,
        variantId,
        prepared,
        locals.correlationId
      );
      if (!variant) {
        return fail(404, "RESOURCE_NOT_FOUND", "Product variant not found.");
      }

      return ok(variant);
    } catch (error) {
      // tx-swallow-ok: StoreImageReferenceInvalidError,
      // DuplicateVariantSkuError, InventoryLedgerRefusedError
      // are raised by application code before a write, or after the directory
      // rolled its failed statement back to a savepoint, so the transaction
      // is healthy.
      if (error instanceof StoreImageReferenceInvalidError) {
        return fail(
          400,
          "VALIDATION_ERROR",
          "Product variant update input is invalid.",
          {},
          [{ field: error.field, message: error.message }]
        );
      }
      if (error instanceof DuplicateVariantSkuError) {
        return fail(409, "VARIANT_SKU_ALREADY_EXISTS", error.message);
      }

      const inventoryFailure = inventoryErrorResponse(error);
      if (inventoryFailure) return inventoryFailure;
      throw error;
    }
  }
});

/** `DELETE /api/v1/commerce/products/{id}/variants/{variantId}` (Issue #23) — soft delete (audited). */
export const DELETE = defineTenantRoute({
  workClass: "interactive",
  machineWrite: "refuse",
  authorize: UPDATE_GUARD,
  handler: async ({ tx, tenantId, auth, params, locals }) => {
    const productId = params.id;
    const variantId = params.variantId;
    if (!isUuid(productId) || !isUuid(variantId)) {
      return fail(404, "RESOURCE_NOT_FOUND", "Product variant not found.");
    }

    const deleted = await deleteProductVariant(
      tx,
      tenantId,
      auth.context.tenantUserId,
      productId,
      variantId,
      locals.correlationId
    );
    if (!deleted) {
      return fail(404, "RESOURCE_NOT_FOUND", "Product variant not found.");
    }

    return ok({ id: variantId, status: "deleted" });
  }
});
