/**
 * Request-shape validation for the anonymous `POST …/storefront/orders`
 * endpoint (Issue #29). Pure — no database, no I/O; existence checks
 * (does `productId` resolve to a live product? is `voucherCode` real?) are
 * the application layer's job (`application/order-directory.ts`), which
 * re-quotes the cart inside the transaction and answers `409 CART_CHANGED`
 * rather than a 400 for anything this file cannot see (it has no database
 * handle).
 *
 * Field paths in `details` match the storefront contract's own examples —
 * `customer.phone`, `lines[1].quantity`, `address.districtCode` — so a
 * client can highlight the right form field directly from the error list.
 */
import {
  validateAddressInput,
  type AddressInput,
  type ValidationError
} from "./address-validation";
import type { CartQuoteLineInput, CartQuoteShippingInput } from "./cart-quote";
import type { PaymentMethod } from "./commerce-order-types";
import { readLoyaltyRedemptionInput } from "./loyalty-redemption";
import { optionalId, requiredId } from "./request-ids";
import { validateOptionalBoolean } from "./optional-boolean";
import { validateOptionalText } from "./optional-text";
import { STOREFRONT_BODY_FIELDS, unknownFieldError } from "./unknown-field";

export type { ValidationError };
type ValidationResult<T> =
  { valid: true; value: T } | { valid: false; errors: ValidationError[] };

export type OrderCustomerInput = {
  name: string;
  phone: string;
  email: string | null;
};

export type CreateOrderInput = {
  idempotencyKey: string;
  customer: OrderCustomerInput;
  address: AddressInput | null;
  lines: CartQuoteLineInput[];
  shipping: CartQuoteShippingInput;
  payment: { method: PaymentMethod };
  voucherCode: string | null;
  insurance: boolean;
  notes: string | null;
  /**
   * Issue #91 — shape-validated ONLY (a string, at most 50 characters, or
   * `null`) and otherwise ignored by every application-layer function that
   * accepts a `CreateOrderInput`: Issue #92 (affiliate attribution) is what
   * actually wires this to a commission record. Accepting-but-not-using it
   * now means the storefront client (`toko-klien.ts`) can start sending it
   * today without a 400, and #92 does not have to touch this validator.
   */
  affiliateCode: string | null;
  /**
   * Issue #363 (ADR-0043) - whole loyalty points to spend on this order, or
   * `null`. The ONLY redemption figure a client sends; the discount, the rate
   * and the account are the server's. Needs a verified bearer session.
   */
  loyaltyRedemption?: { points: number } | null;
};

/**
 * Issue #116 (contract #106 D6) — `PaymentMethod` widened to include
 * `"cash"` for the POS counter-sale path, but this allow-list, guarding the
 * ANONYMOUS storefront checkout, deliberately does NOT: a shopper checking
 * out online never hands over physical cash to this platform, so
 * `"cash"` here would accept an order this codebase has no way to actually
 * collect payment for. `domain/pos-order-validation.ts`'s own
 * `POS_PAYMENT_METHODS` is the ONLY allow-list `"cash"` is ever a member of.
 */
const PAYMENT_METHODS: readonly PaymentMethod[] = [
  "manual_bank",
  "manual_qris",
  "dp",
  "gateway"
];

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}

function requiredText(
  value: unknown,
  field: string,
  max: number,
  errors: ValidationError[]
): string {
  if (typeof value !== "string" || value.trim().length === 0) {
    errors.push({ field, message: `${field} is required.` });
    return "";
  }
  if (value.trim().length > max) {
    errors.push({
      field,
      message: `${field} must be at most ${max} characters.`
    });
  }
  return value.trim().slice(0, max);
}

function optionalText(
  value: unknown,
  field: string,
  max: number,
  errors: ValidationError[]
): string | null {
  return validateOptionalText(value, field, errors)?.slice(0, max) ?? null;
}

function validateCustomer(
  value: unknown,
  errors: ValidationError[]
): OrderCustomerInput {
  const record = isRecord(value) ? value : {};
  return {
    name: requiredText(record.name, "customer.name", 200, errors),
    phone: requiredText(record.phone, "customer.phone", 30, errors),
    email: optionalText(record.email, "customer.email", 320, errors)
  };
}

function validateServiceFormValues(
  value: unknown,
  field: string,
  errors: ValidationError[]
): Record<string, string> | null {
  if (value === undefined || value === null) return null;
  if (!isRecord(value)) {
    errors.push({ field, message: `${field} must be an object, or null.` });
    return null;
  }
  const result: Record<string, string> = {};
  for (const [key, entry] of Object.entries(value)) {
    if (typeof entry === "string") result[key] = entry;
  }
  return result;
}

function validateLines(
  value: unknown,
  errors: ValidationError[]
): CartQuoteLineInput[] {
  if (!Array.isArray(value) || value.length === 0) {
    errors.push({
      field: "lines",
      message: "lines must be a non-empty array."
    });
    return [];
  }
  if (value.length > 100) {
    errors.push({
      field: "lines",
      message: "lines must contain at most 100 entries."
    });
  }

  return value.slice(0, 100).map((entry, index) => {
    const record = isRecord(entry) ? entry : {};
    const prefix = `lines[${index}]`;

    const productId = requiredId(
      record.productId,
      `${prefix}.productId`,
      errors
    );
    const variantId = optionalId(
      record.variantId,
      `${prefix}.variantId`,
      errors
    );

    let quantity = 0;
    if (
      typeof record.quantity !== "number" ||
      !Number.isInteger(record.quantity) ||
      record.quantity < 1 ||
      record.quantity > 10000
    ) {
      errors.push({
        field: `${prefix}.quantity`,
        message: `${prefix}.quantity must be an integer between 1 and 10000.`
      });
    } else {
      quantity = record.quantity;
    }

    const serviceFormValues = validateServiceFormValues(
      record.serviceFormValues,
      `${prefix}.serviceFormValues`,
      errors
    );

    return { productId, variantId, quantity, serviceFormValues };
  });
}

function validateShipping(
  value: unknown,
  errors: ValidationError[]
): CartQuoteShippingInput {
  if (value === null || value === undefined) return null;
  if (!isRecord(value)) {
    errors.push({
      field: "shipping",
      message: "shipping must be an object, or null."
    });
    return null;
  }

  if (value.method === "self_pickup") return { method: "self_pickup" };
  if (value.method === "courier") {
    const serviceId = requiredText(
      value.serviceId,
      "shipping.serviceId",
      50,
      errors
    );
    return { method: "courier", serviceId };
  }
  if (value.method === "alternative") {
    const serviceId = requiredText(
      value.serviceId,
      "shipping.serviceId",
      50,
      errors
    );
    return { method: "alternative", serviceId };
  }

  errors.push({
    field: "shipping.method",
    message:
      'shipping.method must be one of: "alternative", "self_pickup", "courier".'
  });
  return null;
}

function validatePayment(
  value: unknown,
  errors: ValidationError[]
): { method: PaymentMethod } {
  const record = isRecord(value) ? value : {};
  if (
    typeof record.method !== "string" ||
    !(PAYMENT_METHODS as readonly string[]).includes(record.method)
  ) {
    errors.push({
      field: "payment.method",
      message: `payment.method must be one of: ${PAYMENT_METHODS.join(", ")}.`
    });
    return { method: "manual_qris" };
  }
  return { method: record.method as PaymentMethod };
}

export function validateCreateOrderInput(
  body: unknown
): ValidationResult<CreateOrderInput> {
  const record = isRecord(body) ? body : {};
  const errors: ValidationError[] = [];

  const unknown = unknownFieldError(body, STOREFRONT_BODY_FIELDS.order);
  if (unknown) errors.push(unknown);

  const idempotencyKey = requiredText(
    record.idempotencyKey,
    "idempotencyKey",
    100,
    errors
  );
  const customer = validateCustomer(record.customer, errors);
  const shipping = validateShipping(record.shipping, errors);

  let address: AddressInput | null = null;
  if (shipping && shipping.method === "self_pickup") {
    if (record.address !== null && record.address !== undefined) {
      const addressResult = validateAddressInput(record.address);
      if (!addressResult.valid) errors.push(...addressResult.errors);
      else address = addressResult.value;
    }
  } else {
    const addressResult = validateAddressInput(record.address);
    if (!addressResult.valid) errors.push(...addressResult.errors);
    else address = addressResult.value;
  }

  const lines = validateLines(record.lines, errors);
  const payment = validatePayment(record.payment, errors);

  let voucherCode: string | null = null;
  if (record.voucherCode !== undefined && record.voucherCode !== null) {
    if (typeof record.voucherCode !== "string") {
      errors.push({
        field: "voucherCode",
        message: "voucherCode must be a string, or null."
      });
    } else {
      voucherCode = record.voucherCode.trim().slice(0, 50);
    }
  }

  const insurance = validateOptionalBoolean(
    record.insurance,
    "insurance",
    errors,
    false
  );
  const notes = optionalText(record.notes, "notes", 1000, errors);

  let affiliateCode: string | null = null;
  if (record.affiliateCode !== undefined && record.affiliateCode !== null) {
    if (typeof record.affiliateCode !== "string") {
      errors.push({
        field: "affiliateCode",
        message: "affiliateCode must be a string, or null."
      });
    } else {
      affiliateCode = record.affiliateCode.trim().slice(0, 50);
    }
  }

  const redemption = readLoyaltyRedemptionInput(record.loyaltyRedemption);
  if (!redemption.ok) errors.push(...redemption.errors);

  if (errors.length > 0) return { valid: false, errors };

  return {
    valid: true,
    value: {
      idempotencyKey,
      customer,
      address,
      lines,
      shipping,
      payment,
      voucherCode,
      insurance,
      notes,
      affiliateCode,
      loyaltyRedemption:
        redemption.ok && redemption.points !== null
          ? { points: redemption.points }
          : null
    }
  };
}
