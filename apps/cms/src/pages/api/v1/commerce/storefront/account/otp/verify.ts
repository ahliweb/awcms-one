import type { APIRoute } from "astro";

import { getDatabaseClient } from "../../../../../../../lib/database/client";
import {
  STOREFRONT_BODY_FIELDS,
  unknownFieldError
} from "../../../../../../../modules/commerce/domain/unknown-field";
import { persistableClientIpHash } from "../../../../../../../lib/security/client-fingerprint";
import {
  checkSharedRateLimit,
  rateLimitKeyForIp,
  resolveClientIp
} from "../../../../../../../lib/security/rate-limit";
import { parsePositiveIntSetting } from "../../../../../../../lib/security/env-thresholds";
import { readJsonBody } from "../../../../../../../lib/security/request-body-limit";
import { fail, ok } from "../../../../../../../modules/_shared/api-response";
import { verifyCustomerOtp } from "../../../../../../../modules/commerce/application/customer-auth";
import { parseOtpVerifyIdempotencyKey } from "../../../../../../../modules/commerce/domain/customer-otp-idempotency";
import { commerceIdempotentPreflightHeaders } from "../../../../../../../modules/commerce/domain/commerce-cors";
import { commercePreflightResponse } from "../../../../../../../modules/commerce/application/public-commerce-preflight";
import {
  earlyRefusalHeaders,
  refuseLargeBody,
  withPublicCommerceTenant
} from "../../../../../../../modules/commerce/application/public-commerce-tenant";

/**
 * `POST /api/v1/commerce/storefront/account/otp/verify` (Issue #89,
 * contract #86/ADR-0016 D2/D3/D4) — anonymous, cross-origin.
 *
 * Every OTP failure reason — wrong code, expired, consumed, attempts
 * exhausted, or no such request at all — collapses to the SAME
 * `401 OTP_INVALID` (see `customer-account-store.ts`'s `consumeOtp` header
 * for why: a caller must not be able to tell a wrong guess from an expired
 * code from a request that never happened). `404 ACCOUNT_NOT_FOUND`
 * (`purpose: "login"`, no account) and `409 PHONE_ALREADY_REGISTERED`
 * (`purpose: "register"`, phone already bound) are deliberately NOT folded
 * into the same 401 — both are documented, acceptable exceptions in the
 * contract (the caller already proved control of the mailbox by supplying
 * the right code, so neither response is a new oracle).
 */
const RATE_LIMIT_WINDOW_SEC = parsePositiveIntSetting(
  process.env.COMMERCE_ACCOUNT_OTP_VERIFY_RATE_LIMIT_WINDOW_SEC,
  3600,
  "COMMERCE_ACCOUNT_OTP_VERIFY_RATE_LIMIT_WINDOW_SEC"
);
const RATE_LIMIT_MAX_PER_IP = parsePositiveIntSetting(
  process.env.COMMERCE_ACCOUNT_OTP_VERIFY_RATE_LIMIT_MAX_PER_IP,
  20,
  "COMMERCE_ACCOUNT_OTP_VERIFY_RATE_LIMIT_MAX_PER_IP"
);

const PREFLIGHT_ALLOWED_HEADERS = commerceIdempotentPreflightHeaders([
  "content-type"
]);

function summarizeUserAgent(value: string | null): string | null {
  if (!value) return null;
  return value.slice(0, 200);
}

export const POST: APIRoute = async ({ request, clientAddress, locals }) => {
  const clientIp = resolveClientIp(request, clientAddress);
  const ipLimit = await checkSharedRateLimit(
    `commerce:account:otp:verify:ip:${rateLimitKeyForIp(clientIp)}`,
    {
      maxAttempts: RATE_LIMIT_MAX_PER_IP,
      windowMs: RATE_LIMIT_WINDOW_SEC * 1000
    }
  );
  if (!ipLimit.allowed) {
    return fail(
      429,
      "RATE_LIMITED",
      "Too many requests from this source. Try again later.",
      {},
      undefined,
      {
        "retry-after": String(ipLimit.retryAfterSec),
        ...earlyRefusalHeaders(request)
      }
    );
  }

  // Issue #513 — OPTIONAL `Idempotency-Key`: `[A-Za-z0-9_-]{16,128}`, anything
  // else is a 400 (never silently ignored, or a client with a malformed key
  // would believe it was protected). Same key + same request replays with a
  // fresh session; same key + another request is `409 IDEMPOTENCY_CONFLICT`.
  const idempotencyHeader = parseOtpVerifyIdempotencyKey(
    request.headers.get("idempotency-key")
  );
  if (idempotencyHeader.kind === "invalid") {
    return fail(
      400,
      "IDEMPOTENCY_KEY_INVALID",
      "Idempotency-Key must be 16 to 128 characters of A-Z, a-z, 0-9, '_' or '-'.",
      {},
      undefined,
      earlyRefusalHeaders(request)
    );
  }

  const bodyRead = await readJsonBody(request);
  if (bodyRead.tooLarge) return refuseLargeBody(request, bodyRead.limitBytes);

  const body = (bodyRead.value ?? {}) as Record<string, unknown>;

  const sql = getDatabaseClient();

  const { result, corsHeaders } = await withPublicCommerceTenant(
    sql,
    request,
    async (tx, tenant) => {
      // Before a code is looked at or consumed (Issue #760).
      const unknown = unknownFieldError(body, STOREFRONT_BODY_FIELDS.otpVerify);
      if (unknown) {
        return { kind: "validation_error" as const, errors: [unknown] };
      }

      return verifyCustomerOtp(
        tx,
        tenant.tenantId,
        body as {
          email: unknown;
          phone?: unknown;
          code: unknown;
          purpose: unknown;
        },
        {
          clientIpHash: persistableClientIpHash(clientIp),
          userAgentSummary: summarizeUserAgent(
            request.headers.get("user-agent")
          )
        },
        locals.correlationId,
        undefined,
        {
          idempotencyKey:
            idempotencyHeader.kind === "valid" ? idempotencyHeader.key : null
        }
      );
    }
  );

  if (!result) {
    // Unresolved tenant — the same neutral floor every other anonymous
    // commerce route uses; `withPublicCommerceTenant` already paid the
    // padded latency.
    return fail(404, "NOT_FOUND", "Not found.", {}, undefined, corsHeaders);
  }

  if (result.kind === "validation_error") {
    return fail(
      400,
      "VALIDATION_ERROR",
      "Invalid OTP verification request.",
      {},
      result.errors,
      corsHeaders
    );
  }

  if (result.kind === "otp_invalid") {
    return fail(
      401,
      "OTP_INVALID",
      "The code is invalid, expired, or has already been used.",
      {},
      undefined,
      corsHeaders
    );
  }

  if (result.kind === "account_not_found") {
    return fail(
      404,
      "ACCOUNT_NOT_FOUND",
      "No account exists for this e-mail address.",
      {},
      undefined,
      corsHeaders
    );
  }

  if (result.kind === "phone_already_registered") {
    return fail(
      409,
      "PHONE_ALREADY_REGISTERED",
      "This phone number is already registered to another account.",
      {},
      undefined,
      corsHeaders
    );
  }

  if (result.kind === "idempotency_conflict") {
    return fail(
      409,
      "IDEMPOTENCY_CONFLICT",
      "Idempotency-Key was already used with a different request.",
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

  return ok(
    {
      token: result.token,
      expiresAt: result.expiresAt,
      account: result.account,
      // Same place the booking routes put it (`{ reservation, replayed }`).
      ...(result.replayed ? { replayed: true } : {})
    },
    {},
    corsHeaders
  );
};

export const OPTIONS: APIRoute = async ({ request, clientAddress }) =>
  commercePreflightResponse(
    getDatabaseClient(),
    request,
    clientAddress,
    "commerce:account:otp:verify",
    {
      maxAttempts: RATE_LIMIT_MAX_PER_IP,
      windowMs: RATE_LIMIT_WINDOW_SEC * 1000
    },
    PREFLIGHT_ALLOWED_HEADERS
  );
