import type { APIRoute } from "astro";

import { getDatabaseClient } from "../../../../../../../lib/database/client";
import {
  checkSharedRateLimit,
  rateLimitKeyForIp,
  resolveClientIp
} from "../../../../../../../lib/security/rate-limit";
import { parsePositiveIntSetting } from "../../../../../../../lib/security/env-thresholds";
import { readJsonBody } from "../../../../../../../lib/security/request-body-limit";
import {
  fail,
  jsonResponse,
  ok
} from "../../../../../../../modules/_shared/api-response";
import { listAccountAddresses } from "../../../../../../../modules/commerce/application/customer-account-resources";
import { requireCustomerSession } from "../../../../../../../modules/commerce/application/customer-session-auth";
import { commercePreflightResponse } from "../../../../../../../modules/commerce/application/public-commerce-preflight";
import {
  earlyRefusalHeaders,
  refuseLargeBody,
  withPublicCommerceTenant
} from "../../../../../../../modules/commerce/application/public-commerce-tenant";
import { validateAccountAddressInput } from "../../../../../../../modules/commerce/domain/address-validation";
import { commerceIdempotentPreflightHeaders } from "../../../../../../../modules/commerce/domain/commerce-cors";
import {
  createAccountAddressIdempotent,
  type CreateAddressIdempotentOutcome
} from "../../../../../../../modules/commerce/application/storefront-idempotent-mutations";
import {
  readStorefrontIdempotencyKey,
  storefrontIdempotencyConflictResponse
} from "../../../../../../../modules/commerce/application/storefront-idempotency-http";

/**
 * `GET`/`POST /api/v1/commerce/storefront/account/addresses` (Issue #91,
 * contract #86/ADR-0016) — bearer. Max 10 live addresses per account (`409
 * ADDRESS_LIMIT_REACHED`); the FIRST address ever saved becomes the default
 * automatically (`application/customer-account-resources.ts`'s own rule).
 *
 * `POST` takes an OPTIONAL `Idempotency-Key` (Issue #513, unit C): a repeat
 * creates a second address, so the same key + same address replays the
 * original `201` (`data.replayed: true`), another address under the same key is
 * `409 IDEMPOTENCY_CONFLICT`. The record is the route's own `201` body, the
 * owner's address, no token; it is looked up by an HMAC that includes the
 * account id.
 */
const RATE_LIMIT_MAX = parsePositiveIntSetting(
  process.env.COMMERCE_STOREFRONT_RATE_LIMIT_MAX,
  60,
  "COMMERCE_STOREFRONT_RATE_LIMIT_MAX"
);
const RATE_LIMIT_WINDOW_SEC = parsePositiveIntSetting(
  process.env.COMMERCE_STOREFRONT_RATE_LIMIT_WINDOW_SEC,
  60,
  "COMMERCE_STOREFRONT_RATE_LIMIT_WINDOW_SEC"
);
const PREFLIGHT_ALLOWED_HEADERS = commerceIdempotentPreflightHeaders([
  "content-type",
  "authorization"
]);

type AddressListOutcome =
  | { kind: "unauthenticated" }
  | { kind: "blocked" }
  | { kind: "validation_error"; errors: { field: string; message: string }[] }
  | { kind: "list"; items: Awaited<ReturnType<typeof listAccountAddresses>> }
  | CreateAddressIdempotentOutcome;

async function rateLimited(
  request: Request,
  clientAddress: string,
  scope: string
): Promise<Response | null> {
  const clientIp = resolveClientIp(request, clientAddress);
  const rateLimit = await checkSharedRateLimit(
    `${scope}:${rateLimitKeyForIp(clientIp)}`,
    {
      maxAttempts: RATE_LIMIT_MAX,
      windowMs: RATE_LIMIT_WINDOW_SEC * 1000
    }
  );
  if (rateLimit.allowed) return null;
  return fail(
    429,
    "RATE_LIMITED",
    "Too many requests. Try again later.",
    {},
    undefined,
    {
      "retry-after": String(rateLimit.retryAfterSec),
      ...earlyRefusalHeaders(request)
    }
  );
}

export const GET: APIRoute = async ({ request, clientAddress }) => {
  const limited = await rateLimited(
    request,
    clientAddress,
    "commerce:account:addresses:list"
  );
  if (limited) return limited;

  const sql = getDatabaseClient();

  const { result, corsHeaders } = await withPublicCommerceTenant(
    sql,
    request,
    async (tx, tenant): Promise<AddressListOutcome> => {
      const authOutcome = await requireCustomerSession(
        request,
        tx,
        tenant.tenantId
      );
      if (!authOutcome.ok) return { kind: "unauthenticated" };
      if (authOutcome.account.status === "blocked") return { kind: "blocked" };

      const items = await listAccountAddresses(
        tx,
        tenant.tenantId,
        authOutcome.account.customerId
      );
      return { kind: "list", items };
    }
  );

  return respond(result, corsHeaders);
};

export const POST: APIRoute = async ({ request, clientAddress, locals }) => {
  const limited = await rateLimited(
    request,
    clientAddress,
    "commerce:account:addresses:create"
  );
  if (limited) return limited;

  const idempotency = readStorefrontIdempotencyKey(request);
  if ("response" in idempotency) return idempotency.response;

  const bodyRead = await readJsonBody(request);
  if (bodyRead.tooLarge) return refuseLargeBody(request, bodyRead.limitBytes);

  const validation = validateAccountAddressInput(bodyRead.value);

  const sql = getDatabaseClient();

  const { result, corsHeaders } = await withPublicCommerceTenant(
    sql,
    request,
    async (tx, tenant): Promise<AddressListOutcome> => {
      const authOutcome = await requireCustomerSession(
        request,
        tx,
        tenant.tenantId
      );
      if (!authOutcome.ok) return { kind: "unauthenticated" };
      if (authOutcome.account.status === "blocked") return { kind: "blocked" };

      if (!validation.valid) {
        return { kind: "validation_error", errors: validation.errors };
      }

      return createAccountAddressIdempotent(
        tx,
        tenant.tenantId,
        authOutcome.account,
        validation.value,
        { key: idempotency.key, correlationId: locals.correlationId }
      );
    }
  );

  return respond(result, corsHeaders);
};

function respond(
  result: AddressListOutcome | null,
  corsHeaders: Record<string, string>
): Response {
  if (!result || result.kind === "unauthenticated") {
    return fail(
      401,
      "UNAUTHENTICATED",
      "Missing, invalid, or expired session.",
      {},
      undefined,
      corsHeaders
    );
  }
  if (result.kind === "blocked") {
    return fail(
      403,
      "ACCOUNT_BLOCKED",
      "This account has been blocked.",
      {},
      undefined,
      corsHeaders
    );
  }
  if (result.kind === "validation_error") {
    return fail(
      400,
      "VALIDATION_ERROR",
      "Invalid address.",
      {},
      result.errors,
      corsHeaders
    );
  }
  if (result.kind === "limit_reached") {
    return fail(
      409,
      "ADDRESS_LIMIT_REACHED",
      "Maximum number of saved addresses reached.",
      {},
      undefined,
      corsHeaders
    );
  }
  if (result.kind === "idempotency_conflict") {
    return storefrontIdempotencyConflictResponse(corsHeaders);
  }
  if (result.kind === "created") {
    return jsonResponse(
      {
        success: true,
        data: {
          address: result.address,
          ...(result.replayed ? { replayed: true } : {})
        },
        meta: {}
      },
      { status: 201, headers: corsHeaders }
    );
  }
  return ok({ items: result.items }, {}, corsHeaders);
}

export const OPTIONS: APIRoute = async ({ request, clientAddress }) =>
  commercePreflightResponse(
    getDatabaseClient(),
    request,
    clientAddress,
    "commerce:account:addresses",
    { maxAttempts: RATE_LIMIT_MAX, windowMs: RATE_LIMIT_WINDOW_SEC * 1000 },
    PREFLIGHT_ALLOWED_HEADERS
  );
