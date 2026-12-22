/**
 * `whatsapp` `CustomerOtpChannel` adapter (Issue #108, contract
 * #106/ADR-0017 D5) — the third channel `domain/customer-otp-channel.ts`
 * documents. Mirrors `customer-otp-channel-adapters.ts`'s `email` shape:
 * `createWhatsappCustomerOtpChannel` enqueues through the `whatsapp_delivery`
 * port (`whatsapp-upstream-enqueue.ts#enqueueUpstreamWhatsappMessage`) inside
 * the SAME transaction as the OTP row.
 *
 * It is the only path (issue #394, ADR-0065 D3). There is no adapter that logs
 * the code: in development and CI the queue's own `WHATSAPP_PROVIDER=log`
 * takes that place, and the queue never prints a secret variable.
 *
 * `isWhatsappOtpChannelAvailableForTenant` is asked BEFORE an OTP row is
 * issued, so `otp/request`'s `via: "whatsapp"` answers `409
 * CHANNEL_UNAVAILABLE` when nothing would send the code, or the tenant has not
 * turned WhatsApp sign-in on — a configuration fact, not an e-mail/phone
 * existence oracle (ADR-0017 D5's own framing).
 */
import type {
  CustomerOtpChannel,
  CustomerOtpChannelRequest,
  CustomerOtpChannelResult
} from "../domain/customer-otp-channel";
import { fetchCommerceFeatures } from "./commerce-feature-gate";
import { isWhatsappChannelAvailable } from "./whatsapp-channel-availability";
import { enqueueUpstreamWhatsappMessage } from "./whatsapp-upstream-enqueue";

function buildVariables(
  request: CustomerOtpChannelRequest
): Record<string, string> {
  return {
    code: request.code,
    expiresInMinutes: String(request.expiresInMinutes),
    storeName: request.storeName
  };
}

/** Enqueues one message inside the SAME transaction as the OTP row: a `whatsapp_delivery` queue row of purpose `security`, with an expiry (Issue #392). */
export function createWhatsappCustomerOtpChannel(): CustomerOtpChannel {
  return {
    async sendOtp(
      tx: Bun.SQL,
      request: CustomerOtpChannelRequest
    ): Promise<CustomerOtpChannelResult> {
      // `via: "whatsapp"` always carries a non-null `phoneNormalized` —
      // `requestCustomerOtp` never resolves this adapter otherwise.
      const phoneNormalized = request.phoneNormalized!;

      // The queue can refuse or suppress; the caller still answers `202` either
      // way (ADR-0016's anti-enumeration rule) and `sent` only reaches the audit
      // row. No `idempotencyKey`: every OTP request is its own message, and a
      // replay onto the previous message would deliver the old code for the new
      // one.
      const result = await enqueueUpstreamWhatsappMessage(
        tx as Bun.TransactionSQL,
        {
          tenantId: request.tenantId,
          toPhone: phoneNormalized,
          templateKey: "commerce.customer_otp",
          variables: buildVariables(request),
          correlationId: request.correlationId
        }
      );

      return { sent: result.enqueued };
    }
  };
}

/**
 * Whether this tenant's shoppers can sign in with a WhatsApp code: the channel
 * is available (`whatsapp-channel-availability.ts`) AND the tenant turned the
 * `whatsappSignIn` feature on. The OTP request and the storefront's
 * `whatsappOtpEnabled` flag both ask this. The channel is asked first: it
 * answers without a query when the environment is off.
 */
export async function isWhatsappOtpChannelAvailableForTenant(
  tx: Bun.SQL,
  tenantId: string,
  env: NodeJS.ProcessEnv = process.env
): Promise<boolean> {
  if (!(await isWhatsappChannelAvailable(tx, tenantId, env))) return false;

  return (await fetchCommerceFeatures(tx, tenantId)).whatsappSignIn;
}

/**
 * The channel `otp/request` hands to `requestCustomerOtp`. The route resolves it
 * before the tenant is known, so it decides nothing: availability is asked per
 * tenant, by {@link isWhatsappOtpChannelAvailableForTenant}.
 */
export function resolveWhatsappCustomerOtpChannel(): CustomerOtpChannel {
  return createWhatsappCustomerOtpChannel();
}
