/**
 * `GET` / `POST /api/v1/commerce/whatsapp/mode` (Issue #393) - removed.
 *
 * The per-tenant WhatsApp mode is gone with commerce's own queue (issue #394,
 * ADR-0065 D5): every message goes through `whatsapp_delivery` and there is
 * nothing to choose. Both operations keep their guards and answer `410
 * WHATSAPP_MODE_REMOVED` for one minor release, so a client gets an explicit
 * answer instead of a `404`. The POST reads nothing from the request: no body,
 * no step-up and no `Idempotency-Key`.
 *
 * v0.25.0 deletes this file and the two `commerce.whatsapp_mode.*` permissions
 * only it still enforces (issue #676).
 */
import { fail } from "../../../../../modules/_shared/api-response";
import { defineTenantRoute } from "../../../../../modules/_shared/tenant-route";
import { COMMERCE_WHATSAPP_MODE_ACTIVITY_CODE } from "../../../../../modules/commerce/domain/commerce-permissions";

const READ_GUARD = {
  moduleKey: "commerce",
  activityCode: COMMERCE_WHATSAPP_MODE_ACTIVITY_CODE,
  action: "read"
} as const;

const MANAGE_GUARD = {
  moduleKey: "commerce",
  activityCode: COMMERCE_WHATSAPP_MODE_ACTIVITY_CODE,
  action: "manage"
} as const;

const modeRemoved = () =>
  fail(
    410,
    "WHATSAPP_MODE_REMOVED",
    "The WhatsApp delivery mode was removed. Every message is sent through the whatsapp_delivery queue."
  );

export const GET = defineTenantRoute({
  workClass: "interactive",
  authorize: READ_GUARD,
  handler: modeRemoved
});

export const POST = defineTenantRoute({
  workClass: "interactive",
  authorize: MANAGE_GUARD,
  handler: modeRemoved
});
