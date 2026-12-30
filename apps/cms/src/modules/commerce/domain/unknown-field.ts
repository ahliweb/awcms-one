/**
 * An unknown field of a request body is refused, not ignored (Issue #760).
 * Pure: no database, no I/O.
 *
 * Top-level fields only. A nested object (`customer`, `address`, `lines`,
 * `shipping`, `payment`, ...) is not looked at here.
 *
 * {@link STOREFRONT_BODY_FIELDS} holds the fields of every public store
 * operation that takes a JSON body. A test compares it with the contract
 * (`tests/commerce-storefront-unknown-fields.test.ts`), so the two cannot drift.
 */

const ADDRESS_FIELDS = [
  "label",
  "recipientName",
  "phone",
  "provinceCode",
  "provinceName",
  "cityCode",
  "cityName",
  "districtCode",
  "districtName",
  "postalCode",
  "street",
  "latitude",
  "longitude",
  "notes"
] as const;

export const STOREFRONT_BODY_FIELDS = {
  accountAddress: ADDRESS_FIELDS,
  conversationOpen: ["subject", "body"],
  conversationMessage: ["body"],
  profile: ["name", "marketingConsent"],
  otpRequest: ["email", "purpose", "name", "phone", "via"],
  otpVerify: ["email", "phone", "code", "purpose"],
  privacyOtp: ["type"],
  privacyCode: ["code"],
  wishlist: ["productIds"],
  bookingReservation: [
    "offeringId",
    "resourceId",
    "startsAt",
    "stay",
    "partySize",
    "guest",
    "payment",
    "notes"
  ],
  cartQuote: ["lines", "shipping", "destination", "voucherCode", "insurance"],
  order: [
    "idempotencyKey",
    "customer",
    "address",
    "lines",
    "shipping",
    "payment",
    "voucherCode",
    "insurance",
    "notes",
    "affiliateCode",
    "loyaltyRedemption"
  ],
  orderCancel: ["phone", "reason"],
  paymentConfirmation: [
    "phone",
    "method",
    "amount",
    "bankName",
    "accountName",
    "transferredAt",
    "proofMediaObjectId"
  ],
  gatewaySession: ["phone", "purpose"],
  proofUploadSession: ["phone", "contentType", "byteLength"],
  proofUploadFinalize: ["phone", "sha256"],
  review: ["orderCode", "phone", "productId", "rating", "body"]
} as const satisfies Record<string, readonly string[]>;

/** The longest part of an unknown field's name that an answer repeats. */
export const UNKNOWN_FIELD_NAME_MAX_LENGTH = 64;

export type UnknownFieldError = { field: string; message: string };

/**
 * The first field of `body` that is not in `allowed`, as a validation error.
 * `null` when there is none, and for a body that is not an object: the caller's
 * own checks answer that. Only the first one is reported, because a body can
 * hold thousands of them.
 */
export function unknownFieldError(
  body: unknown,
  allowed: readonly string[],
  message: (name: string) => string = (name) => `${name} is not a known field.`
): UnknownFieldError | null {
  if (typeof body !== "object" || body === null || Array.isArray(body)) {
    return null;
  }

  const unknown = Object.keys(body).find((key) => !allowed.includes(key));
  if (unknown === undefined) return null;

  const name = unknown.slice(0, UNKNOWN_FIELD_NAME_MAX_LENGTH);
  return { field: name, message: message(name) };
}
