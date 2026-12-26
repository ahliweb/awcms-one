/**
 * Midtrans Snap adapter (Issue #110, contract #106's D3) — the first real
 * `PaymentGatewayProvider` implementation (`../domain/payment-gateway-provider.ts`).
 * Same shape `rajaongkir-provider.ts` already follows: the time limit
 * (`provider-http.ts`) and `getProviderCircuitBreaker` live HERE, in the
 * adapter, never in `application/payment-gateway-directory.ts` — that file only
 * ever calls a plain `PaymentGatewayProvider` method.
 *
 * ## Wire shape (Midtrans Snap)
 *
 * - `POST {snapBaseUrl}/snap/v1/transactions`, header
 *   `Authorization: Basic base64(ServerKey + ":")`, JSON body
 *   `{transaction_details, item_details, customer_details, expiry, callbacks}`
 *   -> `{token, redirect_url}`.
 * - `GET {statusBaseUrl}/v2/{orderId}/status`, same auth header ->
 *   `{transaction_status, fraud_status, status_code, gross_amount, order_id,
 *   transaction_id, settlement_time?}`.
 *
 * `snapBaseUrl`/`statusBaseUrl` default from `isProduction`
 * (`COMMERCE_MIDTRANS_IS_PRODUCTION`) but are always env-overridable
 * (`COMMERCE_MIDTRANS_SNAP_BASE_URL`/`COMMERCE_MIDTRANS_STATUS_BASE_URL`),
 * the same "base URL is one env away" discipline `rajaongkir-provider.ts`
 * documents for its own base URL.
 *
 * ## What counts toward the circuit breaker
 *
 * Only statements about the SERVICE — a network error, a timeout, a
 * non-2xx status, a body that is not JSON — never a legitimate business
 * outcome a caller must still handle itself. JSON that lacks what the caller
 * needs is an error for that caller but does not count: it can belong to one
 * order, and an open breaker closes the payment page for every shopper.
 */
import { getProviderCircuitBreaker } from "../../../lib/database/circuit-breaker";
import { mapMidtransStatus } from "../domain/gateway-status-mapping";
import {
  readMidtransCancellation,
  readMidtransMoneyBack
} from "../domain/midtrans-money-back";
import { verifyMidtransSignature } from "../domain/midtrans-signature";
import type { MoneyBackReport } from "../domain/money-back-notice";
import {
  PaymentGatewayCallNotSentError,
  type PaymentGatewayCreateSessionInput,
  type PaymentGatewayProvider,
  type PaymentGatewayRefundInput,
  type PaymentGatewayRefundResult,
  type PaymentGatewaySessionResult,
  type PaymentGatewayStatus,
  type PaymentGatewayStatusResult,
  type PaymentGatewayWebhookInput,
  type PaymentGatewayWebhookResult
} from "../domain/payment-gateway-provider";
import { callProvider, type ProviderRequest } from "./provider-http";

const PROVIDER_KEY = "commerce-midtrans";
const DEFAULT_TIMEOUT_MS = 15_000;
const DEFAULT_EXPIRY_MINUTES = 60;
const SNAP_BASE_URL_PRODUCTION = "https://app.midtrans.com";
const SNAP_BASE_URL_SANDBOX = "https://app.sandbox.midtrans.com";
const STATUS_BASE_URL_PRODUCTION = "https://api.midtrans.com";
const STATUS_BASE_URL_SANDBOX = "https://api.sandbox.midtrans.com";
const MAX_ITEM_NAME_LENGTH = 50; // Midtrans's own documented item_details.name limit.

/**
 * Issue #569 — Midtrans's "Transaction doesn't exist" for a status lookup. It
 * is documented as `status_code: "404"`, and observed as both a real HTTP 404
 * and an HTTP 200 carrying that body, so `fetchStatus` classifies both; the
 * two constants are kept apart because they are two different channels
 * carrying the same fact.
 */
const NOT_FOUND_HTTP_STATUS = 404;
const NOT_FOUND_STATUS_CODE = "404";

export type MidtransProviderConfig = {
  serverKey: string;
  isProduction: boolean;
  /** Override for tests/dev only. */
  snapBaseUrl?: string;
  /** Override for tests/dev only. */
  statusBaseUrl?: string;
  timeoutMs?: number;
  /** See `ProviderCallSettings`. */
  env?: NodeJS.ProcessEnv;
  expiryMinutes?: number;
  /** `callbacks.finish` — where Snap redirects the shopper back to after paying. */
  finishUrl?: string;
};

type SnapCreateTransactionResponse = {
  token?: string;
  redirect_url?: string;
};

type MidtransRefundResponse = {
  status_code?: string;
  status_message?: string;
  refund_key?: string;
  refund_chargeback_id?: number | string;
  transaction_status?: string;
};

type MidtransStatusResponse = {
  transaction_status?: string;
  fraud_status?: string | null;
  status_code?: string;
  gross_amount?: string;
  order_id?: string;
  transaction_id?: string;
  settlement_time?: string;
};

export class PaymentGatewayProviderCallFailedError extends Error {
  constructor(message: string) {
    super(message);
    this.name = "PaymentGatewayProviderCallFailedError";
  }
}

function buildAuthorizationHeader(serverKey: string): string {
  return `Basic ${Buffer.from(`${serverKey}:`).toString("base64")}`;
}

/**
 * Midtrans's samples give an ended attempt "202" and an open one "201", but an
 * open DANA or ShopeePay payment has the "200" of a payment
 * (docs.midtrans.com, "Get Transaction Status"). A notice like that would use up
 * the key of the payment, and the payment would be dropped as a repeat. It
 * therefore counts under the other code (Issue #712).
 */
const PAYMENT_STATUS_CODE = "200";
const UNPAID_STATUS_CODE: Partial<Record<PaymentGatewayStatus, string>> = {
  pending: "201",
  expired: "202",
  failed: "202"
};

/**
 * Issue #712 — `status_code` alone does not tell two notices apart: Midtrans
 * answers "200" for the payment, for every refund of it, and again when the
 * bank confirms a refund. A notice about money that went back therefore names
 * its kind and the total so far, so that the intake does not take it for a
 * repeat of the payment and a second refund not for a repeat of the first.
 *
 * Every other notice keeps the key it always had. That is on purpose: the
 * status in the key of a `deny` and of the `expire` that follows it (both
 * "202") would let the second one expire an order whose next payment session is
 * already open. A cancellation therefore carries a second key, for the intake
 * that finds the canceled payment on record.
 */
function buildEventKey(
  input: PaymentGatewayWebhookInput,
  status: PaymentGatewayStatus,
  report: MoneyBackReport | undefined
): string {
  const code =
    input.statusCode === PAYMENT_STATUS_CODE
      ? (UNPAID_STATUS_CODE[status] ?? PAYMENT_STATUS_CODE)
      : input.statusCode;
  const key = `${input.orderId}:${code}`;
  if (!report) return key;
  const total = report.reportedTotal ?? "unknown";
  return `${key}:${report.kind}:${total}${report.bankConfirmed ? ":confirmed" : ""}`;
}

export function createMidtransProvider(
  config: MidtransProviderConfig
): PaymentGatewayProvider {
  const snapBaseUrl =
    config.snapBaseUrl ??
    (config.isProduction ? SNAP_BASE_URL_PRODUCTION : SNAP_BASE_URL_SANDBOX);
  const statusBaseUrl =
    config.statusBaseUrl ??
    (config.isProduction
      ? STATUS_BASE_URL_PRODUCTION
      : STATUS_BASE_URL_SANDBOX);
  const timeoutMs = config.timeoutMs ?? DEFAULT_TIMEOUT_MS;
  const expiryMinutes = config.expiryMinutes ?? DEFAULT_EXPIRY_MINUTES;
  const authorization = buildAuthorizationHeader(config.serverKey);
  const breaker = getProviderCircuitBreaker(PROVIDER_KEY);

  async function guardedFetch<Answer>(
    label: string,
    url: string,
    request: ProviderRequest,
    /**
     * Issue #569 — HTTP statuses this call treats as a legitimate ANSWER
     * rather than a provider failure. Only `fetchStatus` passes any (its 404,
     * "Transaction doesn't exist"), and only that one code: every other
     * non-2xx, a 5xx above all, stays a failure, and a timeout never reaches
     * that branch at all.
     */
    options: { answeredHttpStatuses?: readonly number[] } = {}
  ): Promise<{ httpStatus: number; body: Answer }> {
    const now = new Date();

    // awcms-one (the ff876138 sync, upstream #1409/#1416): `canAttempt` was removed from
    // the circuit breaker. The send RESERVES the single half-open probe with
    // `tryAcquire`, and `permit.release()` in the `finally` hands it back when the
    // call gave the breaker no verdict (a rejected message, a misconfiguration);
    // a recorded verdict has already moved the state, which makes it a no-op.
    const permit = breaker.tryAcquire(now);

    if (!permit) {
      throw new PaymentGatewayCallNotSentError(
        "commerce-midtrans circuit is open."
      );
    }

    try {
      const response = await callProvider(label, url, request, {
        timeoutMs,
        env: config.env
      });

      // Issue #569: a status the provider uses to ANSWER a question is a
      // healthy round trip, so it records a SUCCESS and the caller reads the
      // body. Counting Midtrans's 404 as a failure meant five ordinary
      // first-time status probes opened the breaker and took the gateway
      // down for every shopper.
      if (
        !response.ok &&
        !options.answeredHttpStatuses?.includes(response.status)
      ) {
        throw new PaymentGatewayProviderCallFailedError(
          `Midtrans responded ${response.status} for "${label}".`
        );
      }

      const body = (await response.json().catch(() => null)) as Answer | null;
      if (body === null) {
        throw new PaymentGatewayProviderCallFailedError(
          `Midtrans returned an unparseable body for "${label}".`
        );
      }

      breaker.recordSuccess(new Date());
      return { httpStatus: response.status, body };
    } catch (error) {
      breaker.recordFailure(new Date());
      throw error;
    } finally {
      permit.release();
    }
  }

  /**
   * Midtrans's `order_id`, which is also what this deployment stores as
   * `provider_ref`. Issue #569: `createSession` and `referenceFor` MUST agree,
   * or the probe loop would ask about a reference this adapter never uses, so
   * the expression lives here once and both read it.
   */
  function midtransOrderId(orderCode: string, attempt: number): string {
    return `${orderCode}-${attempt}`;
  }

  return {
    referenceFor: midtransOrderId,

    async createSession(
      input: PaymentGatewayCreateSessionInput
    ): Promise<PaymentGatewaySessionResult> {
      const orderId = midtransOrderId(input.orderCode, input.attempt);
      const grossAmount = Number.parseFloat(input.grossAmount);

      const { body } = await guardedFetch<SnapCreateTransactionResponse>(
        "midtrans.createSession",
        `${snapBaseUrl}/snap/v1/transactions`,
        {
          method: "POST",
          headers: {
            authorization,
            "content-type": "application/json",
            accept: "application/json"
          },
          body: JSON.stringify({
            transaction_details: {
              order_id: orderId,
              gross_amount: grossAmount
            },
            item_details: [
              {
                id: orderId,
                price: grossAmount,
                quantity: 1,
                name: `Pesanan ${input.orderCode}`.slice(
                  0,
                  MAX_ITEM_NAME_LENGTH
                )
              }
            ],
            customer_details: {
              first_name: input.customerName,
              phone: input.customerPhone,
              ...(input.customerEmail ? { email: input.customerEmail } : {})
            },
            expiry: { unit: "minutes", duration: expiryMinutes },
            callbacks: config.finishUrl
              ? { finish: config.finishUrl }
              : undefined
          })
        }
      );

      if (!body.token || !body.redirect_url) {
        throw new PaymentGatewayProviderCallFailedError(
          "Midtrans createSession response is missing token/redirect_url."
        );
      }

      return {
        providerRef: orderId,
        redirectUrl: body.redirect_url,
        expiresAt: new Date(Date.now() + expiryMinutes * 60_000)
      };
    },

    async fetchStatus(
      providerRef: string
    ): Promise<PaymentGatewayStatusResult> {
      const { httpStatus, body } = await guardedFetch<MidtransStatusResponse>(
        "midtrans.fetchStatus",
        `${statusBaseUrl}/v2/${encodeURIComponent(providerRef)}/status`,
        { headers: { authorization, accept: "application/json" } },
        { answeredHttpStatuses: [NOT_FOUND_HTTP_STATUS] }
      );

      // Issue #569: "Transaction doesn't exist" is reported in TWO shapes and
      // nothing here can confirm which this provider uses, so BOTH are
      // classified — a real HTTP 404, and an HTTP 200 whose body carries
      // `status_code: "404"`. Neither may fall through to `mapMidtransStatus`,
      // whose `default` is `pending`: that made a reference the provider has
      // never seen read exactly like one it is holding unpaid, which is the
      // confusion `unknown_reference` exists to end.
      if (
        httpStatus === NOT_FOUND_HTTP_STATUS ||
        body.status_code === NOT_FOUND_STATUS_CODE
      ) {
        return { status: "unknown_reference", raw: body };
      }

      // An error inside an HTTP 200 reply names no transaction status. Read as
      // `pending`, it would pass for the provider's word that nothing was paid,
      // and an expired session would take its order with it.
      if (!body.transaction_status) {
        throw new PaymentGatewayProviderCallFailedError(
          "Midtrans fetchStatus named no transaction status."
        );
      }

      const moneyBack = readMidtransMoneyBack(body);
      const cancellation = readMidtransCancellation(body);
      return {
        status: mapMidtransStatus(
          body.transaction_status,
          body.fraud_status ?? null
        ),
        ...(moneyBack ? { moneyBack } : {}),
        ...(cancellation ? { cancellation } : {}),
        raw: body
      };
    },

    /**
     * Issue #287 (ADR-0033): `POST {statusBaseUrl}/v2/{order_id}/refund/online/direct`
     * with `{refund_key, amount, reason}` - Midtrans's "direct refund", which
     * works for cards and the e-wallets alike and de-duplicates on
     * `refund_key`, so a retry of the same leg can never refund twice. The
     * HTTP layer is guarded like every other call here (timeout + circuit
     * breaker); a business refusal arrives as HTTP 200 with a `status_code`
     * other than "200"/"201" in the body (a 4xx, or a 2xx such as "202"
     * "Refund denied by the bank") and is reported as `failed` with a SHORT
     * machine code - the raw provider message never leaves this adapter.
     */
    async refund(
      input: PaymentGatewayRefundInput
    ): Promise<PaymentGatewayRefundResult> {
      const { body } = await guardedFetch<MidtransRefundResponse>(
        "midtrans.refund",
        `${statusBaseUrl}/v2/${encodeURIComponent(input.providerRef)}/refund/online/direct`,
        {
          method: "POST",
          headers: {
            authorization,
            "content-type": "application/json",
            accept: "application/json"
          },
          body: JSON.stringify({
            refund_key: input.refundKey,
            amount: Number.parseFloat(input.amount),
            reason: input.reason.slice(0, 200)
          })
        }
      );

      const code = body.status_code ?? "";
      const providerRefundId =
        body.refund_chargeback_id !== undefined
          ? String(body.refund_chargeback_id)
          : (body.refund_key ?? input.refundKey);
      // Only "200" is an approved refund and "201" an accepted, still-pending
      // one. Every other code - including other 2xx codes such as "202"
      // ("Refund denied by the bank") - is a refusal: booking it as
      // succeeded would settle the leg and reverse the ledger for money the
      // customer never received (issue #564, case K4). An undocumented
      // success code therefore fails safe to an operator reconciliation.
      if (code === "200" || code === "201") {
        return {
          status: code === "201" ? "pending" : "succeeded",
          providerRefundId,
          failureCode: null,
          raw: body
        };
      }
      return {
        status: "failed",
        providerRefundId: null,
        failureCode: `MIDTRANS_${code || "UNKNOWN"}`,
        raw: body
      };
    },

    async verifyWebhook(
      input: PaymentGatewayWebhookInput
    ): Promise<PaymentGatewayWebhookResult> {
      const ok = verifyMidtransSignature({
        orderId: input.orderId,
        statusCode: input.statusCode,
        grossAmount: input.grossAmount,
        serverKey: config.serverKey,
        signatureKey: input.signatureKey
      });

      const { moneyBack, cancellation } = input;
      const status = mapMidtransStatus(
        input.transactionStatus,
        input.fraudStatus
      );
      return {
        ok,
        eventKey: buildEventKey(input, status, moneyBack),
        providerRef: input.orderId,
        status,
        ...(moneyBack ? { moneyBack } : {}),
        ...(cancellation
          ? {
              cancellation: {
                ...cancellation,
                eventKey: buildEventKey(input, status, cancellation.report)
              }
            }
          : {})
      };
    }
  };
}
