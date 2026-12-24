/**
 * Midtrans `transaction_status`/`fraud_status` -> `PaymentGatewayStatus`
 * (Issue #110, contract #106's D3). Pure, no I/O — both
 * `infrastructure/midtrans-provider.ts`'s `fetchStatus` and its
 * `verifyWebhook` (D3's port shape; the webhook INTAKE route itself is
 * #113's scope) call this so a status check and a webhook callback can never
 * disagree about what a given Midtrans status pair means.
 *
 * Midtrans's own vocabulary: `capture` (card, needs `fraud_status`),
 * `settlement` (e-wallet/VA, no fraud check), `pending`, `deny`, `cancel`,
 * `expire`, `refund`, `partial_refund`, `chargeback`, `partial_chargeback`.
 * The last four all mean that money of a settled payment went back;
 * `midtrans-money-back.ts` reads which one it was and how much (Issue #712).
 *
 * The words are read without regard to case: Midtrans's own sample of an open
 * DANA or ShopeePay payment says `PENDING`.
 */
import type { PaymentGatewayStatus } from "./payment-gateway-provider";

export function mapMidtransStatus(
  transactionStatus: string,
  fraudStatus: string | null
): PaymentGatewayStatus {
  switch (transactionStatus.toLowerCase()) {
    case "capture":
      // A card transaction only ever carries a fraud_status; treat a
      // missing one (should not happen for `capture`) as still pending
      // rather than guessing "paid".
      if (fraudStatus === "accept") return "paid";
      if (fraudStatus === "deny") return "failed";
      return "pending"; // "challenge", or a fraud_status this mapping does not yet know.
    case "settlement":
      return "paid";
    case "pending":
      return "pending";
    case "deny":
      return "failed";
    case "cancel":
    case "expire":
      return "expired";
    case "refund":
    case "partial_refund":
    case "chargeback":
    case "partial_chargeback":
      return "refunded";
    default:
      return "pending";
  }
}
