/**
 * What `api:silent-defaults:check` reports for the `commerce` routes although a
 * wrong value is refused there. This repository's own lists: they stand beside
 * those of `lib/silent-default-ledger.ts`, which are the core's.
 *
 * Every field here answers an error today, read by hand on 28 December 2026. A
 * field whose wrong value IS replaced never comes here: refuse the value.
 */
import type { Ledger } from "./silent-default-check";

const THROUGH_THE_TENANT_TRANSACTION =
  "Refused. The check runs inside `withPublicCommerceTenant`, after the session check, and hands its result out of the transaction; the scan does not follow a value from there.";

export const COMMERCE_NOT_REPLACED: readonly (Ledger["notReplaced"][number] & {
  why: string;
})[] = [
  {
    routes: ["POST /api/v1/commerce/crm-lead-links"],
    fields: ["orderId"],
    why: "Refused with 400: `paid_order` needs a UUID, and `customer_registration` takes no value at all."
  },
  {
    routes: ["POST /api/v1/commerce/returns/{id}/refunds"],
    fields: [
      "destination",
      "registerSessionId",
      "shippingRefund",
      "storeCreditAccountId"
    ],
    why: "Refused with 400. The route wraps the body as the `refund` of a return, for the validator of a return."
  },
  {
    routes: ["PATCH /api/v1/commerce/storefront/account/me"],
    fields: ["marketingConsent", "name"],
    why: THROUGH_THE_TENANT_TRANSACTION
  },
  {
    routes: [
      "POST /api/v1/commerce/storefront/account/privacy/erasure",
      "POST /api/v1/commerce/storefront/account/privacy/export"
    ],
    fields: ["code"],
    why: THROUGH_THE_TENANT_TRANSACTION
  },
  {
    routes: ["POST /api/v1/commerce/storefront/account/privacy/otp"],
    fields: ["type"],
    why: THROUGH_THE_TENANT_TRANSACTION
  },
  {
    routes: ["PUT /api/v1/commerce/storefront/account/wishlist"],
    fields: ["productIds", "productIds[]"],
    why: THROUGH_THE_TENANT_TRANSACTION
  }
];

export const COMMERCE_NOT_FOLLOWED: Ledger["notFollowed"] = {
  "POST /api/v1/commerce/products/import":
    "The body is a CSV file, not JSON. The import planner checks every row and names the column."
};
