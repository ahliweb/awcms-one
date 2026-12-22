import { defineTenantRoute } from "../../../../../../modules/_shared/tenant-route";
import { COMMERCE_WHATSAPP_ACTIVITY_CODE } from "../../../../../../modules/commerce/domain/commerce-permissions";

/**
 * `GET /api/v1/commerce/whatsapp/messages` (Issue #108) - moved.
 *
 * Commerce no longer has a WhatsApp outbox of its own (issue #394, ADR-0065
 * D5). For one minor release this operation keeps its guard and answers `308`
 * to upstream's view of the one queue. It is a redirect and not a second
 * handler: that view covers every module's messages under its own permission
 * (`whatsapp_delivery.messages.read`), and serving it here would widen what
 * `commerce.whatsapp.read` grants. The query string is not forwarded, because
 * the upstream view has its own filters and no cursor.
 *
 * v0.25.0 deletes this file and the permission only it still enforces (issue
 * #676).
 */
const READ_GUARD = {
  moduleKey: "commerce",
  activityCode: COMMERCE_WHATSAPP_ACTIVITY_CODE,
  action: "read"
} as const;

const SUCCESSOR_PATH = "/api/v1/whatsapp/diagnostics";

export const GET = defineTenantRoute({
  workClass: "interactive",
  authorize: READ_GUARD,
  handler: () =>
    new Response(null, { status: 308, headers: { Location: SUCCESSOR_PATH } })
});
