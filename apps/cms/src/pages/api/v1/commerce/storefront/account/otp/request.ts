import type { APIRoute } from "astro";

import { getDatabaseClient } from "../../../../../../../lib/database/client";
import {
  STOREFRONT_BODY_FIELDS,
  unknownFieldError
} from "../../../../../../../modules/commerce/domain/unknown-field";
import {
  otpEmailRateLimitKey,
  otpPhoneRateLimitKey
} from "../../../../../../../modules/commerce/domain/otp-rate-limit-key";
import {
  checkSharedRateLimit,
  rateLimitKeyForIp,
  resolveClientIp
} from "../../../../../../../lib/security/rate-limit";
import { parsePositiveIntSetting } from "../../../../../../../lib/security/env-thresholds";
import { readJsonBody } from "../../../../../../../lib/security/request-body-limit";
import { fail, ok } from "../../../../../../../modules/_shared/api-response";
import { requestCustomerOtp } from "../../../../../../../modules/commerce/application/customer-auth";
import { resolveCustomerOtpChannel } from "../../../../../../../modules/commerce/application/customer-otp-channel-adapters";
import { resolveWhatsappCustomerOtpChannel } from "../../../../../../../modules/commerce/application/whatsapp-otp-channel-adapter";
import { commerceIdempotentPreflightHeaders } from "../../../../../../../modules/commerce/domain/commerce-cors";
import { commercePreflightResponse } from "../../../../../../../modules/commerce/application/public-commerce-preflight";
import {
  earlyRefusalHeaders,
  refuseLargeBody,
  withPublicCommerceTenant
} from "../../../../../../../modules/commerce/application/public-commerce-tenant";

/**
 * `POST /api/v1/commerce/storefront/account/otp/request` (Issue #89,
 * contract #86/ADR-0016 D2) — anonymous, cross-origin. An unknown tenant, an
 * address with no account and a code that was really issued all answer the
 * identical `200 {sent:true, expiresInSeconds}` (ADR-0016's own
 * anti-enumeration rule, same posture `newsletter/subscribe.ts` already takes
 * for its address). The other answers speak about the request or the store and
 * leak nothing about an address: `400` for its shape, `413` for its size, `429`
 * for too many of them, `409` for a channel this store has not set up.
 *
 * Two independent rate-limit axes, same reasoning
 * `orders/index.ts` already documents for order creation: a per-IP ceiling
 * alone cannot protect the MAILBOX an OTP is sent to, since its owner
 * contributes no IP to this request at all.
 */
const RATE_LIMIT_WINDOW_SEC = parsePositiveIntSetting(
  process.env.COMMERCE_ACCOUNT_OTP_RATE_LIMIT_WINDOW_SEC,
  3600,
  "COMMERCE_ACCOUNT_OTP_RATE_LIMIT_WINDOW_SEC"
);
const RATE_LIMIT_MAX_PER_IP = parsePositiveIntSetting(
  process.env.COMMERCE_ACCOUNT_OTP_RATE_LIMIT_MAX_PER_IP,
  10,
  "COMMERCE_ACCOUNT_OTP_RATE_LIMIT_MAX_PER_IP"
);
const RATE_LIMIT_MAX_PER_EMAIL = parsePositiveIntSetting(
  process.env.COMMERCE_ACCOUNT_OTP_RATE_LIMIT_MAX_PER_EMAIL,
  5,
  "COMMERCE_ACCOUNT_OTP_RATE_LIMIT_MAX_PER_EMAIL"
);

// The storefront sends an `Idempotency-Key` on its mutating calls; this route
// ignores it (the resend window is its guard) but must not make the browser's
// preflight refuse it.
const PREFLIGHT_ALLOWED_HEADERS = commerceIdempotentPreflightHeaders([
  "content-type"
]);

export const POST: APIRoute = async ({ request, clientAddress, locals }) => {
  const clientIp = resolveClientIp(request, clientAddress);
  const ipLimit = await checkSharedRateLimit(
    `commerce:account:otp:request:ip:${rateLimitKeyForIp(clientIp)}`,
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

  const bodyRead = await readJsonBody(request);
  if (bodyRead.tooLarge) return refuseLargeBody(request, bodyRead.limitBytes);

  const body = (bodyRead.value ?? {}) as Record<string, unknown>;
  // Per-identifier ceilings beside the per-IP one: an attacker who rotates
  // IPs must still not be able to flood one mailbox, or — costlier for the
  // store and worse for the victim — one WhatsApp number (OTP bombing).
  for (const [key, message] of [
    [
      otpEmailRateLimitKey(body.email),
      "Too many requests for this e-mail address. Try again later."
    ],
    [
      otpPhoneRateLimitKey(body.phone),
      "Too many requests for this phone number. Try again later."
    ]
  ] as const) {
    if (!key) continue;
    const limit = await checkSharedRateLimit(key, {
      maxAttempts: RATE_LIMIT_MAX_PER_EMAIL,
      windowMs: RATE_LIMIT_WINDOW_SEC * 1000
    });
    if (!limit.allowed) {
      return fail(429, "RATE_LIMITED", message, {}, undefined, {
        "retry-after": String(limit.retryAfterSec),
        ...earlyRefusalHeaders(request)
      });
    }
  }

  const sql = getDatabaseClient();
  const via = body.via === "whatsapp" ? "whatsapp" : "email";
  const channel =
    via === "whatsapp"
      ? resolveWhatsappCustomerOtpChannel()
      : resolveCustomerOtpChannel();

  const { result, corsHeaders } = await withPublicCommerceTenant(
    sql,
    request,
    async (tx, tenant) => {
      // Before a code is created or sent (Issue #760).
      const unknown = unknownFieldError(
        body,
        STOREFRONT_BODY_FIELDS.otpRequest
      );
      if (unknown) {
        return { kind: "validation_error" as const, errors: [unknown] };
      }

      return requestCustomerOtp(
        tx,
        tenant.tenantId,
        tenant.tenantName,
        body as {
          email: unknown;
          purpose: unknown;
          name?: unknown;
          phone?: unknown;
          via?: unknown;
        },
        channel,
        locals.correlationId
      );
    }
  );

  // Unresolved tenant (already latency-padded by `withPublicCommerceTenant`)
  // and a validation failure both answer here — the FIRST is the anti-
  // enumeration floor (the same 200, never leaking "this host has no tenant"),
  // the second is about the request shape, not any e-mail, so it is safe to
  // surface as a real 400.
  if (!result) {
    return ok({ sent: true, expiresInSeconds: 600 }, {}, corsHeaders);
  }

  if (result.kind === "validation_error") {
    return fail(
      400,
      "VALIDATION_ERROR",
      "Invalid OTP request.",
      {},
      result.errors,
      corsHeaders
    );
  }

  if (result.kind === "channel_unavailable") {
    // Configuration, not enumeration (ADR-0017 D5) — WhatsApp is not
    // enabled/configured for this deployment, independent of whether the
    // phone supplied has an account.
    return fail(
      409,
      "CHANNEL_UNAVAILABLE",
      "The WhatsApp channel is not available for this store.",
      {},
      undefined,
      corsHeaders
    );
  }

  return ok(
    { sent: true, expiresInSeconds: result.expiresInSeconds },
    {},
    corsHeaders
  );
};

export const OPTIONS: APIRoute = async ({ request, clientAddress }) =>
  commercePreflightResponse(
    getDatabaseClient(),
    request,
    clientAddress,
    "commerce:account:otp:request",
    {
      maxAttempts: RATE_LIMIT_MAX_PER_IP,
      windowMs: RATE_LIMIT_WINDOW_SEC * 1000
    },
    PREFLIGHT_ALLOWED_HEADERS
  );
