import { created, fail, ok } from "../../../../../modules/_shared/api-response";
import { defineTenantRoute } from "../../../../../modules/_shared/tenant-route";
import {
  bodyTooLargeResponse,
  readJsonBody
} from "../../../../../lib/security/request-body-limit";
import {
  decodeKeysetCursor,
  type KeysetCursor
} from "../../../../../modules/_shared/keyset-pagination";
import {
  createTestimonial,
  listTestimonials
} from "../../../../../modules/commerce/application/testimonial-directory";
import { StoreImageReferenceInvalidError } from "../../../../../modules/commerce/application/store-image-reference";
import {
  validateCreateTestimonialInput,
  type CreateTestimonialInput
} from "../../../../../modules/commerce/domain/testimonial-validation";
import { COMMERCE_TESTIMONIALS_ACTIVITY_CODE } from "../../../../../modules/commerce/domain/commerce-permissions";

const READ_GUARD = {
  moduleKey: "commerce",
  activityCode: COMMERCE_TESTIMONIALS_ACTIVITY_CODE,
  action: "read"
} as const;
const CREATE_GUARD = {
  moduleKey: "commerce",
  activityCode: COMMERCE_TESTIMONIALS_ACTIVITY_CODE,
  action: "create"
} as const;

export const GET = defineTenantRoute({
  workClass: "interactive",
  prepare: ({ url }): { cursor: KeysetCursor | null } | Response => {
    const cursorParam = url.searchParams.get("cursor");
    if (!cursorParam) return { cursor: null };

    const decoded = decodeKeysetCursor(cursorParam);
    if (!decoded) return fail(400, "VALIDATION_ERROR", "cursor is malformed.");
    return { cursor: decoded };
  },
  authorize: READ_GUARD,
  handler: async ({ tx, tenantId, prepared }) =>
    ok(await listTestimonials(tx, tenantId, prepared.cursor))
});

export const POST = defineTenantRoute({
  workClass: "interactive",
  prepare: async ({ request }): Promise<CreateTestimonialInput | Response> => {
    const bodyRead = await readJsonBody(request);
    if (bodyRead.tooLarge) return bodyTooLargeResponse(bodyRead.limitBytes);

    const validation = validateCreateTestimonialInput(bodyRead.value);
    if (!validation.valid) {
      return fail(
        400,
        "VALIDATION_ERROR",
        "Testimonial creation input is invalid.",
        {},
        validation.errors
      );
    }

    return validation.value;
  },
  machineWrite: "refuse",
  authorize: CREATE_GUARD,
  handler: async ({ tx, tenantId, auth, prepared, locals }) => {
    try {
      const testimonial = await createTestimonial(
        tx,
        tenantId,
        auth.context.tenantUserId,
        prepared,
        locals.correlationId
      );
      return created(testimonial);
    } catch (error) {
      // tx-swallow-ok: StoreImageReferenceInvalidError is raised by application
      // code before a write, so the transaction is healthy.
      if (error instanceof StoreImageReferenceInvalidError) {
        return fail(
          400,
          "VALIDATION_ERROR",
          "Testimonial creation input is invalid.",
          {},
          [{ field: error.field, message: error.message }]
        );
      }
      throw error;
    }
  }
});
