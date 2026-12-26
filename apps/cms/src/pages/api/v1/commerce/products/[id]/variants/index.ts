import {
  created,
  fail
} from "../../../../../../../modules/_shared/api-response";
import { defineTenantRoute } from "../../../../../../../modules/_shared/tenant-route";
import {
  bodyTooLargeResponse,
  readJsonBody
} from "../../../../../../../lib/security/request-body-limit";
import {
  createProductVariant,
  DuplicateVariantSkuError,
  ProductNotFoundForVariantError
} from "../../../../../../../modules/commerce/application/product-variant-directory";
import { StoreImageReferenceInvalidError } from "../../../../../../../modules/commerce/application/store-image-reference";
import {
  validateCreateProductVariantInput,
  type CreateProductVariantInput
} from "../../../../../../../modules/commerce/domain/product-variant-validation";
import { COMMERCE_PRODUCTS_ACTIVITY_CODE } from "../../../../../../../modules/commerce/domain/commerce-permissions";
import { isUuid } from "../../../../../../../modules/commerce/domain/register";
import { inventoryErrorResponse } from "../../../../../../../modules/commerce/application/commerce-inventory-http";

const UPDATE_GUARD = {
  moduleKey: "commerce",
  activityCode: COMMERCE_PRODUCTS_ACTIVITY_CODE,
  action: "update"
} as const;

/** `POST /api/v1/commerce/products/{id}/variants` (Issue #23) — add a variant. `sku`, when set, is checked against BOTH products and variants (`sql/905`'s header). */
export const POST = defineTenantRoute({
  workClass: "interactive",
  prepare: async ({
    request
  }): Promise<CreateProductVariantInput | Response> => {
    const bodyRead = await readJsonBody(request);
    if (bodyRead.tooLarge) return bodyTooLargeResponse(bodyRead.limitBytes);

    const validation = validateCreateProductVariantInput(bodyRead.value);
    if (!validation.valid) {
      return fail(
        400,
        "VALIDATION_ERROR",
        "Product variant input is invalid.",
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
      const variant = await createProductVariant(
        tx,
        tenantId,
        auth.context.tenantUserId,
        productId,
        prepared,
        locals.correlationId
      );
      return created(variant);
    } catch (error) {
      // tx-swallow-ok: ProductNotFoundForVariantError,
      // StoreImageReferenceInvalidError,
      // DuplicateVariantSkuError, InventoryLedgerRefusedError are raised by
      // application code before a write, or after the directory rolled its
      // failed statement back to a savepoint, so the transaction is healthy.
      if (error instanceof ProductNotFoundForVariantError) {
        return fail(404, "RESOURCE_NOT_FOUND", "Product not found.");
      }
      if (error instanceof StoreImageReferenceInvalidError) {
        return fail(
          400,
          "VALIDATION_ERROR",
          "Product variant input is invalid.",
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
