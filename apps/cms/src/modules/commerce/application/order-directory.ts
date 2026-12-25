/**
 * `awcms_commerce_orders` (+ `_order_items`, `_order_events`,
 * `_payment_confirmations`) persistence — Issue #29. The transactional
 * heart of the module: `createOrderFromCart` is the ONE place that writes an
 * order, decrements stock/a flash-sale's quota, and redeems a voucher, all
 * inside one transaction — the anonymous route
 * (`src/pages/api/v1/commerce/storefront/orders.ts`) never does any of that
 * itself.
 *
 * ## Idempotency: the shared store, not a per-row column
 *
 * The brief flagged a risk that `_shared/idempotency.ts`'s store might
 * assume an authenticated principal. It does not — `findIdempotencyRecord`/
 * `saveIdempotencyRecord` take only `(tx, tenantId, requestScope,
 * idempotencyKey)`, no principal of any kind, and the anonymous tenant
 * wrapper (`application/public-commerce-tenant.ts`) already hands this
 * module a `tenantId` and a `tx` before `createOrderFromCart` ever runs. So
 * this module uses the SAME shared `awcms_idempotency_keys` table every
 * other high-risk mutation in this codebase uses, keyed
 * `(tenantId, "commerce.orders.create", idempotencyKey)` — not a bespoke
 * `idempotency_key` column on `awcms_commerce_orders`. A double submit,
 * sequential or concurrent, is caught by `claimIdempotencyKey` before any
 * write. A writer that does not queue on the key can still win
 * `saveIdempotencyRecord`'s `ON CONFLICT`, which then throws
 * `IdempotencyRaceLostError`: the ROUTE catches that outside the rolled-back
 * transaction (this is a plain `APIRoute`, so there is no `withTenant` doing it
 * centrally) and runs the request once more, which replays the winner's order.
 *
 * ## Payment-proof upload: 503, not a bespoke anonymous auth seam
 *
 * `media-library`'s existing upload-session flow
 * (`createPendingNewsMediaObject`/`finalizeNewsMediaUploadSession`) requires
 * a real `actorTenantUserId` and a session `tokenHash` checked via
 * `authorizeInTransaction` — there is no way to call it from an anonymous
 * context without either widening that guard (a real security regression:
 * ANY caller could then mint upload sessions) or building a second,
 * parallel anonymous auth seam bound to `(orderCode, phoneHash)` that this
 * increment did not have room to design and review carefully enough to
 * trust. Both payment-proof routes therefore answer `503 MEDIA_UNAVAILABLE`
 * unconditionally, and the public store-settings read model says
 * `payment.proofUpload: false` so the storefront hides the control — a
 * payment confirmation WITHOUT a proof image is still fully accepted
 * (`createPaymentConfirmation` below never requires one).
 */
import {
  finaliseOrderTax,
  reverseOrderTaxForCancellation
} from "./tax-adapter-directory";
import { createHash } from "node:crypto";
import { log } from "../../../lib/logging/logger";
import { sanitizeErrorForLog } from "../../../lib/logging/error-sanitizer";
import {
  DatabaseBusyError,
  withTenantOrThrow
} from "../../../lib/database/tenant-context";
import { recordAuditEvent } from "../../logging/application/audit-log";
import { appendDomainEvent } from "../../domain-event-runtime/application/append-domain-event";
import {
  computeRequestHash,
  saveIdempotencyRecord,
  userIdempotencyActor,
  ANONYMOUS_IDEMPOTENCY_ACTOR,
  type IdempotencyActor,
  type IdempotencyRecord
} from "../../_shared/idempotency";
import {
  keysetCursorCreatedAtSql,
  encodeKeysetCursor,
  type KeysetCursor
} from "../../_shared/keyset-pagination";
import type {
  MediaLibraryPort,
  ResolvedMediaReferenceDTO
} from "../../_shared/ports/media-library-port";
import {
  fromCents,
  normalizeMoney,
  toCents
} from "../domain/price-calculation";
import {
  goodsBasisCents,
  LOYALTY_REDEMPTION_ERROR_CODES
} from "../domain/loyalty-redemption";
import {
  commitRedemption,
  fetchRedemptionForOrder,
  prepareRedemption,
  restoreRedemptionForOrder,
  type PreparedRedemption,
  type RedemptionRefusal
} from "./loyalty-redemption";
import {
  normalizePhoneNumber,
  maskPhone,
  POS_WALK_IN_CUSTOMER_SENTINEL_PHONE
} from "../domain/phone-normalisation";
import { generateOrderCode } from "../domain/order-code";
import {
  applyOrderStatusTransition,
  isOrderCancellableByCustomer,
  isOrderPayable,
  isOrderReviewable,
  ORDER_STATUSES,
  type OrderStatus,
  type OrderStatusActor
} from "../domain/order-status";
import type { CartQuoteResult } from "../domain/cart-quote";
import type { CreateOrderInput } from "../domain/order-request-validation";
import type { HoldRefusal } from "../domain/booking-hold-to-order";
import {
  COMMERCE_EVENT_VERSION,
  COMMERCE_ORDER_AGGREGATE_TYPE,
  COMMERCE_ORDER_CANCELLED_EVENT_TYPE,
  COMMERCE_ORDER_CREATED_EVENT_TYPE,
  COMMERCE_ORDER_EXPIRED_EVENT_TYPE,
  COMMERCE_ORDER_PAID_EVENT_TYPE,
  COMMERCE_ORDER_STATUS_CHANGED_EVENT_TYPE,
  COMMERCE_VOUCHER_AGGREGATE_TYPE,
  COMMERCE_VOUCHER_REDEEMED_EVENT_TYPE
} from "../domain/commerce-events";
import { buildCartQuote } from "./cart-quote-service";
import {
  BookingOrderUseAdapterError,
  orderHasBookingLink,
  orderTookNoStock
} from "./booking-order-guards";
import {
  loadComponentFactsByItem,
  restockBundleComponentCounters,
  sellBundleLine
} from "./bundle-directory";
import { lockOrderCounts, lockQuotedCounts } from "./order-counts";
import { countOrder } from "../domain/order-counts";
import { expandBundleLines } from "../domain/bundle";
import {
  fetchCustomerById,
  findOrCreateCustomerByPhone,
  saveCustomerAddress
} from "./customer-directory";
import { fetchStoreSettings } from "./store-settings-directory";
import {
  InventoryLedgerRefusedError,
  postOrderRestock,
  postOrderSale,
  refreshStockCache,
  resolveInventoryConfig,
  withInventorySavepoint,
  type InventoryConfig,
  type SaleLine
} from "./commerce-inventory";
import { listLiveProductImagesByProductIds } from "./product-image-directory";
import {
  fetchOrderPaymentSummary,
  orderHoldsSettledMoney,
  recordPaymentAllocation,
  settleOrderForManualPaid,
  resolveGatewayAllocation,
  type PaymentAllocationRecord,
  type ReleaseOrderFn
} from "./payment-allocation-directory";
import {
  confirmationMethodToTender,
  type SettlementView
} from "../domain/payment-allocation";
import {
  recordAffiliateCommissionOnOrderCompleted,
  resolveAffiliateForOrder,
  voidAffiliateCommissionForOrder
} from "./affiliate-directory";
import { claimIdempotencyKey } from "./idempotency-claim";

const AUDIT_MODULE_KEY = "commerce";
const AUDIT_RESOURCE_TYPE = "order";
const PRODUCER_MODULE = "commerce";
const IDEMPOTENCY_SCOPE = "commerce.orders.create";
const POSTGRES_UNIQUE_VIOLATION = "23505";
const ORDER_CODE_CONSTRAINT = "awcms_commerce_orders_tenant_code_key";
const MAX_ORDER_CODE_ATTEMPTS = 5;

export const ORDER_LIST_LIMIT = 100;

/**
 * Whose idempotency namespace a storefront checkout key lives in (issue #449,
 * ADR-0043 D5 amendment, ADR-0145). A guest checkout has no identity and shares
 * the one anonymous namespace per `(tenant, scope)`, as before. A checkout that
 * presented a valid customer bearer session (`accountCustomerId`, set by the
 * route only after `requireCustomerSession`) is keyed to THAT customer: another
 * visitor, guest or signed-in, can neither claim the key first (the account
 * holder's own request would answer `409`) nor replay the stored order.
 *
 * `ADR-0145` offers only user, machine and anonymous actors, and the table's
 * shape CHECK admits only those prefixes. A customer is not a tenant user, so it
 * is the `user:` constructor with a `customer:` sub-namespace
 * (`user:customer:<uuid>`): it cannot collide with a real tenant user id (a bare
 * uuid) and needs no upstream-owned change. A first-class `customer:` kind
 * belongs upstream; moving to it later only renames this one function.
 */
export function checkoutIdempotencyActor(
  accountCustomerId: string | undefined
): IdempotencyActor {
  return accountCustomerId
    ? userIdempotencyActor(`customer:${accountCustomerId}`)
    : ANONYMOUS_IDEMPOTENCY_ACTOR;
}

/**
 * The stored checkout record for `key`, in the actor's own namespace.
 *
 * TRANSITION (remove once the retention window of the idempotency table, 30
 * days, has passed since this shipped): before issue #449 a bearer checkout
 * stored its order under the anonymous actor. A client that was mid-retry across
 * the deploy would miss its record in the new namespace and create a SECOND
 * order. So a signed-in checkout that finds nothing of its own also looks in the
 * anonymous namespace, and honours that record ONLY when it is the very same
 * request (equal request hash) AND the order it points to belongs to this
 * customer. Anything else there - a different payload, somebody else's order, a
 * record a guest planted - is ignored: never replayed and never answered `409`,
 * which is what stops the fallback from restoring the squat it exists to close.
 * (A guest who plants the IDENTICAL request under a customer's own phone could
 * get that identical order replayed to her; that is what the anonymous namespace
 * always allowed, it needs the key and the whole body, and the window closes
 * with the retention.)
 */
async function findCheckoutIdempotencyRecord(
  tx: Bun.SQL,
  tenantId: string,
  idempotencyKey: string,
  accountCustomerId: string | undefined,
  requestHash: string
): Promise<IdempotencyRecord | null> {
  const own = await claimIdempotencyKey(
    tx,
    tenantId,
    IDEMPOTENCY_SCOPE,
    idempotencyKey,
    checkoutIdempotencyActor(accountCustomerId)
  );
  if (own || !accountCustomerId) return own;

  const legacy = await claimIdempotencyKey(
    tx,
    tenantId,
    IDEMPOTENCY_SCOPE,
    idempotencyKey,
    ANONYMOUS_IDEMPOTENCY_ACTOR
  );
  if (!legacy || legacy.requestHash !== requestHash) return null;
  const orderCode = (legacy.responseBody as { orderCode?: unknown } | null)
    ?.orderCode;
  if (typeof orderCode !== "string") return null;

  const owned = (await tx`
    SELECT 1 AS owned FROM awcms_commerce_orders
    WHERE tenant_id = ${tenantId} AND order_code = ${orderCode}
      AND customer_id = ${accountCustomerId}
    LIMIT 1
  `) as unknown[];
  return owned.length > 0 ? legacy : null;
}

export class IdempotencyPayloadMismatchError extends Error {
  constructor() {
    super("idempotencyKey was already used for a different request payload.");
    this.name = "IdempotencyPayloadMismatchError";
  }
}

export class OrderNotPayableError extends Error {
  constructor() {
    super("Order is not payable (not pending_payment).");
    this.name = "OrderNotPayableError";
  }
}

/**
 * Thrown by `updateOrderStatusByAdmin` for a manual `-> paid` while the
 * payment-allocation ledger (Issue #285, ADR-0025) says the order has not
 * reached its release threshold. "Paid" is derived from recorded money, so an
 * operator who received it records it (`POST .../orders/{id}/payments`) and
 * the order moves by itself — a status override can no longer claim money the
 * ledger never saw.
 */
export class PaymentNotSettledError extends Error {
  public readonly outstanding: string;
  constructor(outstanding: string) {
    super(
      "The order has not been paid in full according to its payment ledger; record the payment instead."
    );
    this.name = "PaymentNotSettledError";
    this.outstanding = outstanding;
  }
}

export class OrderNotCancellableError extends Error {
  constructor() {
    super("Order can no longer be cancelled.");
    this.name = "OrderNotCancellableError";
  }
}

export class IllegalOrderStatusTransitionError extends Error {
  public readonly errors: { field: string; message: string }[];
  constructor(errors: { field: string; message: string }[]) {
    super(errors.map((error) => error.message).join(" "));
    this.name = "IllegalOrderStatusTransitionError";
    this.errors = errors;
  }
}

// ---------------------------------------------------------------------------
// Row / record shapes
// ---------------------------------------------------------------------------

type OrderHeaderRow = {
  id: string;
  order_code: string;
  customer_id: string;
  status: string;
  payment_method: string;
  payment_status: string;
  /** Issue #116 (contract #106 D6) — `"storefront"` for every order created before #116 landed. */
  channel: string;
  shipping_method: string;
  shipping_service_name: string | null;
  shipping_cost: string;
  address: OrderAddressSnapshot | null;
  subtotal: string;
  discount: string;
  voucher_code: string | null;
  voucher_discount: string;
  insurance_fee: string;
  tax: string;
  total: string;
  /** Issue #363 - the points-redemption discount; `total` is already net of it. */
  loyalty_discount: string;
  dp_amount: string | null;
  notes: string | null;
  paid_at: Date | null;
  shipped_at: Date | null;
  completed_at: Date | null;
  cancelled_at: Date | null;
  expires_at: Date | null;
  created_at: Date;
  customer_name: string;
  customer_phone: string;
  customer_email: string | null;
};

type OrderItemRow = {
  product_id: string;
  variant_id: string | null;
  name: string;
  variant_name: string | null;
  sku: string | null;
  unit_price: string;
  quantity: number;
  line_total: string;
  service_form_values: Record<string, string> | null;
};

type OrderEventRow = {
  from_status: string | null;
  to_status: string;
  note: string | null;
  created_at: Date;
};

type PaymentConfirmationRow = {
  id: string;
  method: string;
  amount: string;
  bank_name: string | null;
  account_name: string | null;
  status: string;
  created_at: Date;
};

export type OrderAddressSnapshot = {
  recipientName: string;
  phone: string;
  provinceCode: string;
  provinceName: string;
  cityCode: string;
  cityName: string;
  districtCode: string;
  districtName: string;
  postalCode: string | null;
  street: string;
  latitude: number | null;
  longitude: number | null;
  notes: string | null;
};

export type OrderDetail = {
  id: string;
  orderCode: string;
  customerId: string;
  status: OrderStatus;
  paymentMethod: string;
  paymentStatus: string;
  /** Issue #116 (contract #106 D6) — `"storefront"` for every order created before #116 landed. */
  channel: string;
  shippingMethod: string;
  shippingServiceName: string | null;
  shippingCost: string;
  address: OrderAddressSnapshot | null;
  subtotal: string;
  discount: string;
  voucherCode: string | null;
  voucherDiscount: string;
  insuranceFee: string;
  tax: string;
  total: string;
  /** Issue #363 (ADR-0043) - the points-redemption discount (`"0.00"` when none); `total` is already net of it. */
  loyaltyDiscount: string;
  /** Issue #363 - whole points the order spent (0 when none). */
  loyaltyPointsRedeemed: number;
  dpAmount: string | null;
  notes: string | null;
  paidAt: string | null;
  shippedAt: string | null;
  completedAt: string | null;
  cancelledAt: string | null;
  expiresAt: string | null;
  createdAt: string;
  customer: { name: string; phone: string; email: string | null };
  lines: {
    productId: string;
    variantId: string | null;
    name: string;
    variantName: string | null;
    sku: string | null;
    unitPrice: string;
    quantity: number;
    lineTotal: string;
    serviceFormValues: Record<string, string> | null;
    image: { url: string; alt: string } | null;
  }[];
  timeline: { status: string; at: string; note: string | null }[];
  paymentConfirmations: {
    id: string;
    method: string;
    amount: string;
    bankName: string | null;
    accountName: string | null;
    status: string;
    submittedAt: string;
  }[];
};

async function fetchOrderDetailByWhere(
  tx: Bun.SQL,
  tenantId: string,
  mediaPort: MediaLibraryPort,
  where: { id: string } | { orderCode: string }
): Promise<OrderDetail | null> {
  const headerRows =
    "id" in where
      ? ((await tx`
          SELECT o.id, o.order_code, o.customer_id, o.status, o.payment_method, o.payment_status,
                 o.channel, o.shipping_method, o.shipping_service_name, o.shipping_cost, o.address,
                 o.subtotal, o.discount, o.voucher_code, o.voucher_discount, o.insurance_fee,
                 o.tax, o.total, o.loyalty_discount, o.dp_amount, o.notes, o.paid_at, o.shipped_at, o.completed_at,
                 o.cancelled_at, o.expires_at, o.created_at,
                 c.name AS customer_name, c.phone AS customer_phone, c.email AS customer_email
          FROM awcms_commerce_orders o
          JOIN awcms_commerce_customers c ON c.id = o.customer_id
          WHERE o.tenant_id = ${tenantId} AND o.id = ${where.id} AND o.deleted_at IS NULL
        `) as OrderHeaderRow[])
      : ((await tx`
          SELECT o.id, o.order_code, o.customer_id, o.status, o.payment_method, o.payment_status,
                 o.channel, o.shipping_method, o.shipping_service_name, o.shipping_cost, o.address,
                 o.subtotal, o.discount, o.voucher_code, o.voucher_discount, o.insurance_fee,
                 o.tax, o.total, o.loyalty_discount, o.dp_amount, o.notes, o.paid_at, o.shipped_at, o.completed_at,
                 o.cancelled_at, o.expires_at, o.created_at,
                 c.name AS customer_name, c.phone AS customer_phone, c.email AS customer_email
          FROM awcms_commerce_orders o
          JOIN awcms_commerce_customers c ON c.id = o.customer_id
          WHERE o.tenant_id = ${tenantId} AND o.order_code = ${where.orderCode} AND o.deleted_at IS NULL
        `) as OrderHeaderRow[]);

  const header = headerRows[0];
  if (!header) return null;

  const itemRows = (await tx`
    SELECT product_id, variant_id, name, variant_name, sku, unit_price, quantity, line_total, service_form_values
    FROM awcms_commerce_order_items
    WHERE tenant_id = ${tenantId} AND order_id = ${header.id} AND deleted_at IS NULL
    ORDER BY created_at ASC
  `) as OrderItemRow[];

  const eventRows = (await tx`
    SELECT from_status, to_status, note, created_at
    FROM awcms_commerce_order_events
    WHERE tenant_id = ${tenantId} AND order_id = ${header.id}
    ORDER BY created_at ASC
  `) as OrderEventRow[];

  const confirmationRows = (await tx`
    SELECT id, method, amount, bank_name, account_name, status, created_at
    FROM awcms_commerce_payment_confirmations
    WHERE tenant_id = ${tenantId} AND order_id = ${header.id} AND deleted_at IS NULL
    ORDER BY created_at ASC
  `) as PaymentConfirmationRow[];

  const productIds = [...new Set(itemRows.map((item) => item.product_id))];
  const imageRows = await listLiveProductImagesByProductIds(
    tx,
    tenantId,
    productIds
  );
  const firstImageMediaIdByProduct = new Map<string, string>();
  for (const image of imageRows) {
    if (!firstImageMediaIdByProduct.has(image.product_id)) {
      firstImageMediaIdByProduct.set(image.product_id, image.media_object_id);
    }
  }
  const mediaIds = [...new Set(firstImageMediaIdByProduct.values())];
  const resolvedMedia =
    mediaIds.length > 0
      ? await mediaPort.resolveMediaReferences(tx, tenantId, mediaIds)
      : new Map<string, ResolvedMediaReferenceDTO>();

  return {
    id: header.id,
    orderCode: header.order_code,
    customerId: header.customer_id,
    status: header.status as OrderStatus,
    paymentMethod: header.payment_method,
    paymentStatus: header.payment_status,
    channel: header.channel,
    shippingMethod: header.shipping_method,
    shippingServiceName: header.shipping_service_name,
    shippingCost: normalizeMoney(header.shipping_cost),
    address: header.address,
    subtotal: normalizeMoney(header.subtotal),
    discount: normalizeMoney(header.discount),
    voucherCode: header.voucher_code,
    voucherDiscount: normalizeMoney(header.voucher_discount),
    insuranceFee: normalizeMoney(header.insurance_fee),
    tax: normalizeMoney(header.tax),
    total: normalizeMoney(header.total),
    loyaltyDiscount: normalizeMoney(String(header.loyalty_discount)),
    loyaltyPointsRedeemed:
      (await fetchRedemptionForOrder(tx, tenantId, header.id))?.points ?? 0,
    dpAmount:
      header.dp_amount !== null ? normalizeMoney(header.dp_amount) : null,
    notes: header.notes,
    paidAt: header.paid_at?.toISOString() ?? null,
    shippedAt: header.shipped_at?.toISOString() ?? null,
    completedAt: header.completed_at?.toISOString() ?? null,
    cancelledAt: header.cancelled_at?.toISOString() ?? null,
    expiresAt: header.expires_at?.toISOString() ?? null,
    createdAt: header.created_at.toISOString(),
    customer: {
      name: header.customer_name,
      phone: header.customer_phone,
      email: header.customer_email
    },
    lines: itemRows.map((item) => {
      const mediaObjectId = firstImageMediaIdByProduct.get(item.product_id);
      const resolved = mediaObjectId
        ? resolvedMedia.get(mediaObjectId)
        : undefined;
      return {
        productId: item.product_id,
        variantId: item.variant_id,
        name: item.name,
        variantName: item.variant_name,
        sku: item.sku,
        unitPrice: normalizeMoney(item.unit_price),
        quantity: item.quantity,
        lineTotal: normalizeMoney(item.line_total),
        serviceFormValues: item.service_form_values,
        image: resolved
          ? { url: resolved.publicUrl, alt: resolved.altText ?? item.name }
          : null
      };
    }),
    timeline: eventRows.map((event) => ({
      status: event.to_status,
      at: event.created_at.toISOString(),
      note: event.note
    })),
    paymentConfirmations: confirmationRows.map((row) => ({
      id: row.id,
      method: row.method,
      amount: normalizeMoney(row.amount),
      bankName: row.bank_name,
      accountName: row.account_name,
      status: row.status,
      submittedAt: row.created_at.toISOString()
    }))
  };
}

// ---------------------------------------------------------------------------
// Public (anonymous) read model — GET .../orders/{orderCode}?phone=
// ---------------------------------------------------------------------------

export type PublicOrderRecord = {
  orderCode: string;
  status: OrderStatus;
  paymentStatus: string;
  paymentMethod: string;
  /** Issue #116 (contract #106 D6) — `"storefront"` for every order created before #116 landed. */
  channel: string;
  shippingMethod: string;
  shippingServiceName: string | null;
  customer: { name: string; phoneMasked: string; email: string | null };
  address:
    (Omit<OrderAddressSnapshot, "phone"> & { phoneMasked: string }) | null;
  lines: {
    name: string;
    variantName: string | null;
    sku: string | null;
    quantity: number;
    unitPrice: string;
    lineTotal: string;
    image: { url: string; alt: string } | null;
    serviceFormValues: Record<string, string> | null;
  }[];
  subtotal: string;
  discount: string;
  voucherCode: string | null;
  shippingCost: string;
  insuranceFee: string;
  tax: string;
  total: string;
  /** Issue #363 - the points-redemption discount (`"0.00"` when none); `total` is already net of it. */
  loyaltyDiscount: string;
  /** Issue #363 - whole points the order spent (0 when none). */
  loyaltyPointsRedeemed: number;
  downPayment: { amount: string; paid: boolean } | null;
  paymentInstructions: {
    method: string;
    qrisImage: { url: string } | null;
    banks: { bankName: string; accountNumber: string; accountName: string }[];
    amountDue: string;
    expiresAt: string | null;
    proofUpload: boolean;
  } | null;
  paymentConfirmations: {
    id: string;
    method: string;
    amount: string;
    status: string;
    submittedAt: string;
  }[];
  timeline: { status: string; at: string; note: string | null }[];
  canCancel: boolean;
  canConfirmPayment: boolean;
  canReview: boolean;
  createdAt: string;
  expiresAt: string | null;
  paidAt: string | null;
  shippedAt: string | null;
  completedAt: string | null;
  cancelledAt: string | null;
  whatsapp: { number: string; text: string };
};

function buildWhatsapp(
  storeName: string,
  whatsapp: string | null,
  orderCode: string
): { number: string; text: string } {
  const digits = (whatsapp ?? "").replace(/\D/g, "");
  const number = digits.startsWith("0") ? `62${digits.slice(1)}` : digits;
  return {
    number,
    text: `Halo ${storeName}, saya ingin menanyakan pesanan ${orderCode}`
  };
}

export async function toPublicOrderRecord(
  tx: Bun.SQL,
  tenantId: string,
  detail: OrderDetail
): Promise<PublicOrderRecord> {
  const settings = await fetchStoreSettings(tx, tenantId);
  const payable = isOrderPayable(detail.status);

  const paymentInstructions = payable
    ? {
        method: detail.paymentMethod,
        qrisImage: null, // Media resolution for the QRIS image is intentionally
        // deferred — this increment never resolves
        // `payment.manualQris.mediaObjectId` to a public URL from the order
        // path (it is owner-only data, `store-settings-directory.ts`'s
        // header); a storefront reads the QRIS image from the public
        // store-settings read model instead.
        banks: settings.payment.manualBank.active
          ? settings.payment.manualBank.accounts.map((account) => ({
              bankName: account.bankName,
              accountNumber: account.accountNumber,
              accountName: account.accountHolder
            }))
          : [],
        amountDue: detail.total,
        expiresAt: detail.expiresAt,
        proofUpload: false
      }
    : null;

  return {
    orderCode: detail.orderCode,
    status: detail.status,
    paymentStatus: detail.paymentStatus,
    paymentMethod: detail.paymentMethod,
    channel: detail.channel,
    shippingMethod: detail.shippingMethod,
    shippingServiceName: detail.shippingServiceName,
    customer: {
      name: detail.customer.name,
      phoneMasked: maskPhone(detail.customer.phone),
      email: detail.customer.email
    },
    address: detail.address
      ? {
          recipientName: detail.address.recipientName,
          phoneMasked: maskPhone(detail.address.phone),
          provinceCode: detail.address.provinceCode,
          provinceName: detail.address.provinceName,
          cityCode: detail.address.cityCode,
          cityName: detail.address.cityName,
          districtCode: detail.address.districtCode,
          districtName: detail.address.districtName,
          postalCode: detail.address.postalCode,
          street: detail.address.street,
          latitude: detail.address.latitude,
          longitude: detail.address.longitude,
          notes: detail.address.notes
        }
      : null,
    lines: detail.lines.map((line) => ({
      name: line.name,
      variantName: line.variantName,
      sku: line.sku,
      quantity: line.quantity,
      unitPrice: line.unitPrice,
      lineTotal: line.lineTotal,
      image: line.image,
      serviceFormValues: line.serviceFormValues
    })),
    subtotal: detail.subtotal,
    discount: detail.discount,
    voucherCode: detail.voucherCode,
    shippingCost: detail.shippingCost,
    insuranceFee: detail.insuranceFee,
    tax: detail.tax,
    total: detail.total,
    loyaltyDiscount: detail.loyaltyDiscount,
    loyaltyPointsRedeemed: detail.loyaltyPointsRedeemed,
    downPayment:
      detail.dpAmount !== null
        ? {
            amount: detail.dpAmount,
            paid:
              detail.paymentStatus === "dp_paid" ||
              detail.paymentStatus === "paid"
          }
        : null,
    paymentInstructions,
    paymentConfirmations: detail.paymentConfirmations.map((confirmation) => ({
      id: confirmation.id,
      method: confirmation.method,
      amount: confirmation.amount,
      status: confirmation.status,
      submittedAt: confirmation.submittedAt
    })),
    timeline: detail.timeline,
    canCancel: isOrderCancellableByCustomer(detail.status),
    canConfirmPayment: payable,
    canReview: isOrderReviewable(detail.status),
    createdAt: detail.createdAt,
    expiresAt: detail.expiresAt,
    paidAt: detail.paidAt,
    shippedAt: detail.shippedAt,
    completedAt: detail.completedAt,
    cancelledAt: detail.cancelledAt,
    whatsapp: buildWhatsapp(
      settings.storeName,
      settings.whatsapp,
      detail.orderCode
    )
  };
}

/**
 * Issue #116 (contract #106 D6) — the storefront surface serves STOREFRONT
 * orders only. A `channel = 'pos'` counter sale never appears through the
 * anonymous tracking lookup or the bearer account history: the walk-in
 * customer's sentinel phone is documented (`docs/kamus-data.md`), so a
 * tracking lookup that honoured it would let anyone holding an order code
 * read every walk-in receipt of the tenant; and a POS receipt is the
 * cashier's record (`GET /api/v1/commerce/pos/orders`), not a storefront
 * order a shopper can cancel, confirm payment on, or review.
 */
const STOREFRONT_CHANNEL = "storefront";

/**
 * The current public record of the order named by `(orderCode, phone)` - the
 * same credential check `createPaymentConfirmation` and `cancelOrderByCustomer`
 * apply (no channel filter, unlike the tracking lookup below). Issue #513: a
 * replayed keyed request answers with the order as it is NOW, so nothing of the
 * order is copied into the idempotency table.
 */
export async function fetchOrderRecordForCredential(
  tx: Bun.SQL,
  tenantId: string,
  mediaPort: MediaLibraryPort,
  orderCode: string,
  phone: string
): Promise<PublicOrderRecord | null> {
  const detail = await fetchOrderDetailByWhere(tx, tenantId, mediaPort, {
    orderCode
  });
  if (!detail || detail.customer.phone !== phone) return null;
  return toPublicOrderRecord(tx, tenantId, detail);
}

/**
 * The tracking lookup — `orderCode` + `phone` is the credential, and the
 * check happens INSIDE this query (not merely in the route's `prepare`):
 * unknown code, wrong phone, a POS counter sale, and another tenant's order
 * all fall through to the same `null`, which the route maps to one neutral
 * `404`.
 */
export async function fetchOrderForTracking(
  tx: Bun.SQL,
  tenantId: string,
  mediaPort: MediaLibraryPort,
  orderCode: string,
  phone: string
): Promise<PublicOrderRecord | null> {
  const detail = await fetchOrderDetailByWhere(tx, tenantId, mediaPort, {
    orderCode
  });
  if (
    !detail ||
    detail.customer.phone !== phone ||
    detail.channel !== STOREFRONT_CHANNEL
  ) {
    return null;
  }
  return toPublicOrderRecord(tx, tenantId, detail);
}

// ---------------------------------------------------------------------------
// Order creation
// ---------------------------------------------------------------------------

export type CreateOrderOutcome =
  | { kind: "replayed"; order: PublicOrderRecord }
  | { kind: "created"; order: PublicOrderRecord }
  /**
   * Issue #107 — also covers a `shipping.method: "courier"` selection whose
   * `{serviceId, cost}` does not match a non-expired
   * `awcms_commerce_shipping_rates` cache row (unknown service, rate
   * expired since the quote that offered it, or no cache row at all):
   * `quote.shipping` stays `null`, exactly like any other stale
   * price/stock/shipping mismatch, and the route answers the SAME
   * `409 CART_CHANGED` with a fresh quote — never a bespoke `400` (contract
   * alignment with `apps/storefront`'s #109, which only ever handles
   * `CART_CHANGED` for a stale shipping selection).
   */
  | { kind: "cart_changed"; quote: CartQuoteResult }
  | { kind: "invalid_phone" }
  /**
   * Issue #363 (ADR-0043) - the points redemption could not be honoured. Found
   * BEFORE any row of the order was written, so nothing is half-built.
   */
  | { kind: "loyalty_refused"; refusal: OrderLoyaltyRefusal };

/**
 * Issue #380 (ADR-0045 G2/G4) - what the hold-to-order path hands the generic
 * order writer. The booking adapter owns the hold, the pre-allocated order id
 * and the link; this file owns everything an order is. Both functions write
 * through the handle they are given: it is the savepoint that takes their rows
 * back when the booking has to be priced again (ADR-0072 D8).
 */
export type BookingOrderExtras = {
  /** G4: the order's id, allocated before the hold so Booking's `externalRef` can name it. */
  orderId: string;
  /**
   * Called AFTER the cart re-quote validated and BEFORE any order row exists:
   * places the hold through the port. A refusal is returned (nothing written);
   * success carries the hold's expiry, which becomes the order's `expires_at`.
   */
  hold: (
    tx: Bun.TransactionSQL,
    quote: CartQuoteResult
  ) => Promise<
    { ok: true; expiresAt: Date } | { ok: false; refusal: HoldRefusal }
  >;
  /** Called after the header and every item row exist: writes the reservation link. */
  onItemsWritten: (
    tx: Bun.TransactionSQL,
    order: { id: string; orderCode: string },
    itemIds: readonly string[]
  ) => Promise<void>;
};

export type BookingOrderOutcome =
  CreateOrderOutcome | { kind: "booking_refused"; refusal: HoldRefusal };

/**
 * Somebody else took the flash-sale quantity that the price of a booking rests
 * on, while its hold was placed (ADR-0072 D8). Carries the cart as it is now.
 */
class FlashPriceTakenError extends Error {
  constructor(readonly quote: CartQuoteResult) {
    super("The flash-sale quantity of this booking was taken.");
    this.name = "FlashPriceTakenError";
  }
}

export type OrderLoyaltyRefusal =
  | RedemptionRefusal
  | { code: typeof LOYALTY_REDEMPTION_ERROR_CODES.requiresAccount };

async function insertOrderWithRetryableCode(
  tx: Bun.TransactionSQL,
  tenantId: string,
  customerId: string,
  input: CreateOrderInput,
  quote: CartQuoteResult,
  now: Date,
  expiresAt: Date,
  affiliateId: string | null,
  /** Issue #363 - the total actually due (net of points) and the discount line. */
  pricing: { total: string; loyaltyDiscount: string },
  /** Issue #380 (G4) - the pre-allocated id of a booking order; absent = the column default. */
  orderId: string | null = null
): Promise<OrderHeaderRow> {
  const addressJson = input.address
    ? {
        recipientName: input.address.recipientName,
        phone: input.address.phone,
        provinceCode: input.address.provinceCode,
        provinceName: input.address.provinceName,
        cityCode: input.address.cityCode,
        cityName: input.address.cityName,
        districtCode: input.address.districtCode,
        districtName: input.address.districtName,
        postalCode: input.address.postalCode,
        street: input.address.street,
        latitude: input.address.latitude,
        longitude: input.address.longitude,
        notes: input.address.notes
      }
    : null;

  const dpAmount =
    input.payment.method === "dp" && quote.downPayment.available
      ? quote.downPayment.amount
      : null;

  // Only a voucher that applied: its code on the order means "one use was
  // counted", and a cancel gives that use back.
  const voucher = quote.voucher?.valid ? quote.voucher : null;

  for (let attempt = 0; attempt < MAX_ORDER_CODE_ATTEMPTS; attempt += 1) {
    const orderCode = generateOrderCode(now);
    try {
      const rows = (await tx.savepoint(
        async (sp) =>
          await sp`
        INSERT INTO awcms_commerce_orders (
          id, tenant_id, order_code, customer_id, status, payment_method, payment_status,
          shipping_method, shipping_service_name, shipping_cost, address,
          subtotal, discount, voucher_code, voucher_discount, insurance_fee, tax, total,
          loyalty_discount, dp_amount, notes, expires_at, affiliate_id
        )
        VALUES (
          COALESCE(${orderId}::uuid, gen_random_uuid()), ${tenantId}, ${orderCode}, ${customerId}, 'pending_payment', ${input.payment.method}, 'unpaid',
          ${quote.shipping?.method ?? input.shipping?.method ?? "self_pickup"},
          ${quote.shipping?.name ?? null}, ${quote.shipping?.cost ?? "0.00"}, ${addressJson}::jsonb,
          ${quote.subtotal}, ${quote.discount}, ${voucher?.code ?? null},
          ${voucher?.discount ?? "0.00"},
          ${quote.insurance.fee}, ${quote.tax.amount}, ${pricing.total},
          ${pricing.loyaltyDiscount}, ${dpAmount}, ${input.notes}, ${expiresAt}, ${affiliateId}
        )
        RETURNING id, order_code, customer_id, status, payment_method, payment_status,
                  shipping_method, shipping_service_name, shipping_cost, address,
                  subtotal, discount, voucher_code, voucher_discount, insurance_fee, tax, total,
                  loyalty_discount, dp_amount, notes, paid_at, shipped_at, completed_at, cancelled_at, expires_at, created_at
      `
      )) as Omit<
        OrderHeaderRow,
        "customer_name" | "customer_phone" | "customer_email"
      >[];

      return {
        ...rows[0]!,
        // Every order `createOrderFromCart` inserts is `channel: "storefront"`
        // (the column's own DEFAULT, Issue #116/sql/931) — never re-selected
        // here since nothing downstream in THIS function reads it; the real
        // stored value is what `fetchOrderDetailByWhere` returns later.
        channel: "storefront",
        customer_name: "",
        customer_phone: "",
        customer_email: null
      };
    } catch (error) {
      const isCollision =
        error instanceof Bun.SQL.PostgresError &&
        String(error.errno) === POSTGRES_UNIQUE_VIOLATION &&
        error.constraint === ORDER_CODE_CONSTRAINT;
      if (!isCollision || attempt === MAX_ORDER_CODE_ATTEMPTS - 1) throw error;
    }
  }

  throw new Error("Failed to generate a unique order code.");
}

/**
 * `POST …/storefront/orders`. Re-quotes the cart INSIDE this transaction
 * (never trusts a price the client sent, there is none to send — ADR-0003 +
 * the storefront contract) and fails closed with `cart_changed` on anything
 * that no longer validates, rather than guessing at the client's intent.
 */
export async function createOrderFromCart(
  tx: Bun.TransactionSQL,
  tenantId: string,
  mediaPort: MediaLibraryPort,
  input: CreateOrderInput,
  now: Date = new Date(),
  correlationId?: string,
  accountCustomerId?: string
): Promise<CreateOrderOutcome> {
  // No `extras` -> never `booking_refused`.
  return (await runCreateOrder(
    tx,
    tenantId,
    mediaPort,
    input,
    now,
    correlationId,
    accountCustomerId,
    undefined
  )) as CreateOrderOutcome;
}

/**
 * Issue #380 - the hold-to-order entry point: the same order writer, with the
 * adapter's hold before the first row and its reservation link after the lines.
 * Idempotency is the link's `client_key` (G5), so the shared storefront
 * idempotency record is neither read nor written.
 */
export function createBookingOrderFromCart(
  tx: Bun.TransactionSQL,
  tenantId: string,
  mediaPort: MediaLibraryPort,
  input: CreateOrderInput,
  extras: BookingOrderExtras,
  now: Date = new Date(),
  correlationId?: string,
  accountCustomerId?: string
): Promise<BookingOrderOutcome> {
  return runCreateOrder(
    tx,
    tenantId,
    mediaPort,
    input,
    now,
    correlationId,
    accountCustomerId,
    extras
  );
}

async function runCreateOrder(
  tx: Bun.TransactionSQL,
  tenantId: string,
  mediaPort: MediaLibraryPort,
  input: CreateOrderInput,
  now: Date,
  correlationId: string | undefined,
  accountCustomerId: string | undefined,
  extras: BookingOrderExtras | undefined
): Promise<BookingOrderOutcome> {
  // Issue #282 (ADR-0038 D2) - the stock authority. `counter` is today's path,
  // untouched. In `ledger` mode every order write runs in a SAVEPOINT: a ledger
  // refusal (the last unit sold a millisecond ago) is a thrown error so the
  // header, the items and the lines already posted roll back together, and is
  // answered exactly as the counter path answers an out-of-stock cart -
  // `cart_changed` - after the cache is re-read from the ledger so the fresh
  // quote tells the truth.
  const inventory = await resolveInventoryConfig(tx, tenantId);
  const attempt = (db: Bun.TransactionSQL) =>
    createOrderFromCartWrite(
      db,
      tenantId,
      mediaPort,
      input,
      now,
      correlationId,
      accountCustomerId,
      inventory,
      extras
    );
  // A booking moves no stock, so the ledger has nothing to refuse.
  if (extras) return writeBookingOrder(tx, attempt);
  if (inventory.mode === "counter") return attempt(tx);

  const guarded = (): Promise<BookingOrderOutcome> =>
    withInventorySavepoint(tx, inventory, attempt);

  try {
    return await guarded();
  } catch (error) {
    if (
      !(error instanceof InventoryLedgerRefusedError) ||
      error.kind !== "insufficient_stock"
    ) {
      throw error;
    }
    await refreshStockCache(tx, tenantId, inventory.locationId, [error.item]);
  }

  try {
    return await guarded();
  } catch (error) {
    if (error instanceof InventoryLedgerRefusedError && error.quote) {
      return { kind: "cart_changed", quote: error.quote };
    }
    throw error;
  }
}

/**
 * ADR-0072 D8 - a booking is priced first, and may then wait in Booking for
 * another one. When that one takes the flash-sale quantity the price rests on,
 * the savepoint takes the hold back and the booking is priced once more, with
 * what is left by then: as a rule at the normal price.
 */
async function writeBookingOrder(
  tx: Bun.TransactionSQL,
  attempt: (db: Bun.TransactionSQL) => Promise<BookingOrderOutcome>,
  retries = 1
): Promise<BookingOrderOutcome> {
  try {
    return await tx.savepoint((sp) => attempt(sp as Bun.TransactionSQL));
  } catch (error) {
    // tx-swallow-ok: the attempt ran in a savepoint of its own, which is rolled
    // back together with the hold it had placed.
    if (!(error instanceof FlashPriceTakenError)) throw error;
    return retries > 0
      ? writeBookingOrder(tx, attempt, retries - 1)
      : { kind: "cart_changed", quote: error.quote };
  }
}

async function createOrderFromCartWrite(
  tx: Bun.TransactionSQL,
  tenantId: string,
  mediaPort: MediaLibraryPort,
  input: CreateOrderInput,
  now: Date,
  correlationId: string | undefined,
  /**
   * Issue #91 — set by the route ONLY after a valid bearer session was
   * presented (`requireCustomerSession`). When present, the order's
   * customer is that account's OWN customer row — the phone the shopper
   * typed at checkout is still validated for shape (the route already did
   * that before calling here) but is otherwise IGNORED for identity
   * purposes, per the contract's own "ignore any phone-based lookup for the
   * customer identity" rule; `findOrCreateCustomerByPhone` (which would
   * create a SECOND, unrelated guest row for the same phone if it differs
   * from the account's own) is never called in this branch.
   */
  accountCustomerId: string | undefined,
  inventory: InventoryConfig,
  extras: BookingOrderExtras | undefined
): Promise<BookingOrderOutcome> {
  const requestHash = computeRequestHash({
    action: IDEMPOTENCY_SCOPE,
    customer: input.customer,
    address: input.address,
    lines: input.lines,
    shipping: input.shipping,
    payment: input.payment,
    voucherCode: input.voucherCode,
    insurance: input.insurance,
    notes: input.notes,
    // Issue #363 - `undefined` drops out of the hash, so an order without
    // redemption hashes exactly as it did before, and the SAME key with a
    // different points figure is an `IDEMPOTENCY_CONFLICT`.
    loyaltyRedemption: input.loyaltyRedemption ?? undefined
  });

  // Issue #380: a booking order is idempotent by its reservation link's
  // `client_key` (G5), decided by the caller before it got here.
  const existing = extras
    ? null
    : await findCheckoutIdempotencyRecord(
        tx,
        tenantId,
        input.idempotencyKey,
        accountCustomerId,
        requestHash
      );
  if (existing) {
    if (existing.requestHash !== requestHash) {
      throw new IdempotencyPayloadMismatchError();
    }
    return {
      kind: "replayed",
      order: existing.responseBody as PublicOrderRecord
    };
  }

  const phoneResult = normalizePhoneNumber(input.customer.phone);
  if (!phoneResult.valid) return { kind: "invalid_phone" };
  // Issue #116 — the POS walk-in sentinel is not a subscriber number; a
  // storefront guest "using" it would attach their order to the tenant's
  // walk-in row. Refused exactly like a malformed phone.
  if (phoneResult.value === POS_WALK_IN_CUSTOMER_SENTINEL_PHONE) {
    return { kind: "invalid_phone" };
  }
  const normalizedPhone = phoneResult.value;

  // Issue #118 — the level lookup happens BEFORE the re-quote (not after,
  // as `customer` used to be fetched) so `buildCartQuote` can price this
  // line the SAME `price_level_{n}` the shopper's own earlier
  // `POST .../cart/quote` call already showed them — a bearer customer's
  // quote and their order must never disagree on price. Guest checkouts
  // (`accountCustomerId` absent) always price at level 1 (ordinary retail):
  // there is no account yet to carry a level, and `findOrCreateCustomerByPhone`
  // below always creates one at the schema default (`level = 1`, `sql/913`).
  const accountCustomer = accountCustomerId
    ? await fetchCustomerById(tx, tenantId, accountCustomerId)
    : null;
  const customerLevel =
    accountCustomer && accountCustomer.level >= 1 && accountCustomer.level <= 4
      ? (accountCustomer.level as 1 | 2 | 3 | 4)
      : null;

  const requote = (): ReturnType<typeof buildCartQuote> =>
    buildCartQuote(
      tx,
      tenantId,
      mediaPort,
      {
        lines: input.lines,
        shipping: input.shipping,
        voucherCode: input.voucherCode,
        insurance: input.insurance,
        // Issue #107 — the re-quote inside THIS write transaction never calls
        // a live provider (no `providerSql` argument below): a chosen
        // courier option is only ever honoured against an ALREADY-cached
        // rate, keyed off the delivery address's own district code.
        destination: input.address
          ? { districtCode: input.address.districtCode }
          : null,
        customerLevel,
        // Issue #380: only the hold-to-order path may sell a booking-linked product.
        bookingSale: extras !== undefined
      },
      now
    );
  const quote = await requote();

  const paymentAvailable = quote.paymentMethods.some(
    (method) => method.method === input.payment.method && method.available
  );
  const shippingResolved = input.shipping === null || quote.shipping !== null;

  if (!quote.canCheckout || !paymentAvailable || !shippingResolved) {
    return { kind: "cart_changed", quote };
  }

  // ADR-0072: the counts are locked and judged once more, so an order that came
  // second to the last unit, quota or voucher use is told so before any row of
  // it exists.
  let bookingExpiresAt: Date | null = null;
  if (extras) {
    // Issue #380 (ADR-0045 G2): the hold is placed only now - the cart is valid
    // and nothing of the order is written yet - so a refusal from Booking is a
    // returned value with nothing to undo.
    const held = await extras.hold(tx, quote);
    if (!held.ok) return { kind: "booking_refused", refusal: held.refusal };
    bookingExpiresAt = held.expiresAt;
    // A booking takes no stock, its capacity is Booking's. What it can take is
    // the quota of a flash sale, locked after Booking's rows as everywhere.
    if (!(await lockQuotedCounts(tx, tenantId, quote, { stock: false }))) {
      throw new FlashPriceTakenError(await requote());
    }
  } else {
    const stock = inventory.mode === "counter";
    if (!(await lockQuotedCounts(tx, tenantId, quote, { stock }))) {
      return { kind: "cart_changed", quote: await requote() };
    }
  }

  // Issue #363 (ADR-0043) - points. Prepared BEFORE any row of the order is
  // written: a refusal is a returned 4xx, which commits, so it must leave
  // nothing behind. The customer is the bearer session's own account customer
  // (`accountCustomerId`), never anything the request named.
  let redemption: PreparedRedemption | null = null;
  if (input.loyaltyRedemption) {
    if (!accountCustomer) {
      return {
        kind: "loyalty_refused",
        refusal: { code: LOYALTY_REDEMPTION_ERROR_CODES.requiresAccount }
      };
    }
    const prepared = await prepareRedemption(tx, tenantId, {
      customerId: accountCustomer.id,
      points: input.loyaltyRedemption.points,
      goodsBasisCents: goodsBasisCents(quote.subtotal, quote.discount),
      clientKey: `order:${input.idempotencyKey}`,
      depositOrder: input.payment.method === "dp",
      now,
      correlationId
    });
    if (!prepared.ok) {
      return { kind: "loyalty_refused", refusal: prepared.refusal };
    }
    redemption = prepared.prepared;
  }
  const quotedTotalCents = toCents(quote.total);
  const redemptionCents = redemption?.discountCents ?? 0n;
  if (redemptionCents > quotedTotalCents) {
    // Unreachable: the discount is bounded by the goods, which the total contains.
    throw new Error("A points discount cannot exceed the order total.");
  }
  const pricing = {
    total: fromCents(quotedTotalCents - redemptionCents),
    loyaltyDiscount: fromCents(redemptionCents)
  };

  const settings = await fetchStoreSettings(tx, tenantId);
  const expiresAt =
    bookingExpiresAt ??
    new Date(now.getTime() + settings.orders.expiryHours * 60 * 60 * 1000);

  const customer = accountCustomer
    ? accountCustomer
    : await findOrCreateCustomerByPhone(
        tx,
        tenantId,
        input.customer.name,
        normalizedPhone,
        input.customer.email,
        correlationId
      );

  // Issue #92 — unknown/suspended `?ref=` code resolves to `null`, never an
  // error: a bad referral code must never block a checkout.
  const affiliateId = await resolveAffiliateForOrder(
    tx,
    tenantId,
    input.affiliateCode
  );

  const header = await insertOrderWithRetryableCode(
    tx,
    tenantId,
    customer.id,
    input,
    quote,
    now,
    expiresAt,
    affiliateId,
    pricing,
    extras?.orderId ?? null
  );

  if (redemption) {
    await commitRedemption(tx, tenantId, redemption, {
      orderId: header.id,
      channel: "storefront",
      actorTenantUserId: null,
      correlationId
    });
  }

  // Issue #282 - in `ledger` mode the order items are collected here and sold
  // out of the ledger after the loop (sorted, so concurrent orders lock balances
  // in one global order); in `counter` mode the counter is decremented inline.
  const ledgerLines: SaleLine[] = [];

  // Sequential — one reserved `tx` connection (`tenant-route.ts`'s header).
  const orderItemIds: string[] = [];
  for (const line of quote.lines) {
    const itemRows = (await tx`
      INSERT INTO awcms_commerce_order_items (
        tenant_id, order_id, product_id, variant_id, flash_sale_id,
        name, variant_name, sku, unit_price, quantity, weight_grams,
        service_form_values, line_total
      )
      VALUES (
        ${tenantId}, ${header.id}, ${line.productId}, ${line.variantId}, ${line.flashSaleId},
        ${line.name}, ${line.variantName}, ${line.sku}, ${line.unitPrice}, ${line.quantity},
        ${line.weightGrams}, ${line.serviceFormValues}::jsonb, ${line.lineTotal}
      )
      RETURNING id
    `) as { id: string }[];
    orderItemIds.push(itemRows[0]!.id);

    if (extras) {
      // Issue #380: a booking line moves no stock - the claim on capacity is
      // Booking's (the hold), and the product's counter is not its capacity.
    } else if (line.bundle) {
      // Issue #290 - the bundle line moves no stock itself; its components do.
      await sellBundleLine(
        tx,
        tenantId,
        inventory.mode,
        itemRows[0]!.id,
        { ...line, bundle: line.bundle },
        ledgerLines
      );
    } else if (inventory.mode === "ledger") {
      ledgerLines.push({
        lineId: itemRows[0]!.id,
        productId: line.productId,
        variantId: line.variantId,
        quantity: line.quantity
      });
    } else if (line.variantId) {
      await tx`
        UPDATE awcms_commerce_product_variants
        SET stock = stock - ${line.quantity}, updated_at = now()
        WHERE tenant_id = ${tenantId} AND id = ${line.variantId} AND deleted_at IS NULL
      `;
    } else {
      await tx`
        UPDATE awcms_commerce_products
        SET stock = stock - ${line.quantity}, updated_at = now()
        WHERE tenant_id = ${tenantId} AND id = ${line.productId} AND deleted_at IS NULL
      `;
    }

    if (line.flashSaleId) {
      await tx`
        UPDATE awcms_commerce_flash_sale_products
        SET sold = sold + ${line.quantity}, updated_at = now()
        WHERE tenant_id = ${tenantId}
          AND flash_sale_id = ${line.flashSaleId}
          AND product_id = ${line.productId}
          AND variant_id IS NOT DISTINCT FROM ${line.variantId}
          AND deleted_at IS NULL
      `;
    }
  }

  if (extras) {
    await extras.onItemsWritten(
      tx,
      { id: header.id, orderCode: header.order_code },
      orderItemIds
    );
  }

  if (inventory.mode === "ledger" && !extras) {
    try {
      await postOrderSale(tx, tenantId, inventory, header.id, ledgerLines, {
        actorTenantUserId: null,
        correlationId
      });
    } catch (error) {
      // The wrapper rolls the savepoint back; the quote rides along so a
      // second refusal can still answer `cart_changed`.
      if (error instanceof InventoryLedgerRefusedError) error.quote = quote;
      throw error;
    }
  }

  // Issue #293 (ADR-0039) — engine mode: finalise this order's tax snapshot
  // and link it; a no-op in flat mode.
  await finaliseOrderTax(tx, tenantId, {
    orderId: header.id,
    items: quote.lines.map((line, index) => ({
      orderItemId: orderItemIds[index]!,
      productId: line.productId
    })),
    quote,
    now,
    actorTenantUserId: null,
    correlationId
  });

  if (quote.voucher?.valid) {
    await tx`
      UPDATE awcms_commerce_vouchers
      SET used_count = used_count + 1, updated_at = now()
      WHERE tenant_id = ${tenantId} AND code = ${quote.voucher.code} AND deleted_at IS NULL
    `;

    await appendDomainEvent(tx, tenantId, {
      eventType: COMMERCE_VOUCHER_REDEEMED_EVENT_TYPE,
      eventVersion: COMMERCE_EVENT_VERSION,
      aggregateType: COMMERCE_VOUCHER_AGGREGATE_TYPE,
      aggregateId: header.id,
      producerModule: PRODUCER_MODULE,
      correlationId,
      payload: { orderCode: header.order_code, voucherCode: quote.voucher.code }
    });
  }

  await tx`
    INSERT INTO awcms_commerce_order_events (tenant_id, order_id, from_status, to_status, actor)
    VALUES (${tenantId}, ${header.id}, NULL, 'pending_payment', 'customer')
  `;

  if (input.address) {
    await saveCustomerAddress(tx, tenantId, customer.id, {
      label: null,
      recipientName: input.address.recipientName,
      phone: input.address.phone,
      provinceCode: input.address.provinceCode,
      provinceName: input.address.provinceName,
      cityCode: input.address.cityCode,
      cityName: input.address.cityName,
      districtCode: input.address.districtCode,
      districtName: input.address.districtName,
      postalCode: input.address.postalCode,
      street: input.address.street,
      latitude: input.address.latitude,
      longitude: input.address.longitude,
      notes: input.address.notes
    });
  }

  await recordAuditEvent(tx, {
    tenantId,
    moduleKey: AUDIT_MODULE_KEY,
    action: "create",
    resourceType: AUDIT_RESOURCE_TYPE,
    resourceId: header.id,
    message: extras
      ? `Order ${header.order_code} created from a booking hold.`
      : `Order ${header.order_code} created via storefront checkout.`,
    attributes: {
      orderCode: header.order_code,
      total: pricing.total,
      ...(extras ? { bookingHold: true } : {})
    },
    correlationId
  });

  await appendDomainEvent(tx, tenantId, {
    eventType: COMMERCE_ORDER_CREATED_EVENT_TYPE,
    eventVersion: COMMERCE_EVENT_VERSION,
    aggregateType: COMMERCE_ORDER_AGGREGATE_TYPE,
    aggregateId: header.id,
    producerModule: PRODUCER_MODULE,
    correlationId,
    payload: {
      orderId: header.id,
      orderCode: header.order_code,
      total: pricing.total
    }
  });

  // Issue #363 (ADR-0043 D7) - points covered the whole bill (the goods, with
  // no shipping, insurance or tax left): nothing remains to collect and no
  // payment leg can ever be recorded for Rp 0, so the order would otherwise sit
  // in `pending_payment` until it expired and handed the points back. Settled
  // by definition, it is released directly - the POS does the same for a free
  // sale - through the one status transition, after the items exist.
  if (redemption && toCents(pricing.total) === 0n) {
    await makeOrderRelease(
      tx,
      tenantId,
      "system",
      undefined,
      header.id,
      correlationId
    )("Paid in full with loyalty points.");
  }

  const detail = await fetchOrderDetailByWhere(tx, tenantId, mediaPort, {
    id: header.id
  });
  const publicRecord = await toPublicOrderRecord(tx, tenantId, detail!);

  if (!extras) {
    await saveIdempotencyRecord(
      tx,
      tenantId,
      IDEMPOTENCY_SCOPE,
      input.idempotencyKey,
      checkoutIdempotencyActor(accountCustomerId),
      requestHash,
      201,
      publicRecord
    );
  }

  return { kind: "created", order: publicRecord };
}

// ---------------------------------------------------------------------------
// Payment confirmations
// ---------------------------------------------------------------------------

export async function createPaymentConfirmation(
  tx: Bun.SQL,
  tenantId: string,
  mediaPort: MediaLibraryPort,
  orderCode: string,
  phone: string,
  input: {
    method: "manual_bank" | "manual_qris";
    amount: string;
    bankName: string | null;
    accountName: string | null;
    transferredAt: string | null;
    proofMediaObjectId: null;
  },
  correlationId?: string
): Promise<PublicOrderRecord | null> {
  const detail = await fetchOrderDetailByWhere(tx, tenantId, mediaPort, {
    orderCode
  });
  if (!detail || detail.customer.phone !== phone) return null;

  if (!isOrderPayable(detail.status)) {
    throw new OrderNotPayableError();
  }

  await tx`
    INSERT INTO awcms_commerce_payment_confirmations (
      tenant_id, order_id, method, amount, bank_name, account_name,
      transferred_at, proof_media_object_id
    )
    VALUES (
      ${tenantId}, ${detail.id}, ${input.method}, ${input.amount}, ${input.bankName}, ${input.accountName},
      ${input.transferredAt}, ${input.proofMediaObjectId}
    )
  `;

  await recordAuditEvent(tx, {
    tenantId,
    moduleKey: AUDIT_MODULE_KEY,
    action: "create",
    resourceType: "payment_confirmation",
    resourceId: detail.id,
    message: `Payment confirmation submitted for order ${detail.orderCode}.`,
    attributes: {
      orderCode: detail.orderCode,
      method: input.method,
      amount: input.amount
    },
    correlationId
  });

  const refreshed = await fetchOrderDetailByWhere(tx, tenantId, mediaPort, {
    orderCode
  });
  return toPublicOrderRecord(tx, tenantId, refreshed!);
}

/** Admin accept/reject of a payment confirmation — also drives the order's own status when accepted. */
export async function reviewPaymentConfirmation(
  tx: Bun.TransactionSQL,
  tenantId: string,
  actorTenantUserId: string,
  orderId: string,
  confirmationId: string,
  decision: "accepted" | "rejected",
  correlationId?: string
): Promise<boolean> {
  const rows = (await tx`
    UPDATE awcms_commerce_payment_confirmations
    SET status = ${decision}, reviewed_by = ${actorTenantUserId}, reviewed_at = now(), updated_at = now()
    WHERE tenant_id = ${tenantId} AND id = ${confirmationId} AND order_id = ${orderId}
      AND deleted_at IS NULL AND status = 'submitted'
    RETURNING id, amount, method
  `) as { id: string; amount: string; method: string }[];

  if (rows.length === 0) return false;

  await recordAuditEvent(tx, {
    tenantId,
    actorTenantUserId,
    moduleKey: AUDIT_MODULE_KEY,
    action: "update",
    resourceType: "payment_confirmation",
    resourceId: confirmationId,
    message: `Payment confirmation ${decision} by admin.`,
    attributes: { orderId, decision },
    correlationId
  });

  if (decision === "accepted") {
    // Issue #285 (ADR-0025): accepting a confirmation no longer flips the
    // order to `paid` by itself — it records the accepted amount as a ledger
    // leg (`manual_qris`/`manual_bank_transfer`), and the order moves to
    // `paid` exactly when settlement reaches its release threshold (the whole
    // total; for a down-payment order, the down payment). A confirmation for
    // less than the total therefore leaves the order `pending_payment` /
    // `partially_paid` with the balance explicit, instead of silently
    // forgiving it.
    //
    // Still never attempts an illegal transition: the release only fires for
    // a `pending_payment` order (a DP top-up confirmation after the order was
    // already released just records its leg), and a cancelled/expired order
    // records the acceptance without any ledger leg. An amount above what is
    // owed is capped (`clampToOutstanding`), never a reason to refuse the
    // acceptance. `source_key = confirmation:{id}` makes a re-run a no-op.
    const confirmation = rows[0]!;
    if (toCentsSafe(confirmation.amount) > 0n) {
      await recordPaymentAllocation(tx, tenantId, {
        orderId,
        tenderType: confirmationMethodToTender(confirmation.method),
        amount: normalizeMoney(confirmation.amount),
        source: "storefront_manual",
        sourceKey: `confirmation:${confirmationId}`,
        actor: { kind: "tenant_user", tenantUserId: actorTenantUserId },
        enforceNoOverpayment: false,
        clampToOutstanding: true,
        allowedOrderStatuses: SETTLEMENT_OPEN_ORDER_STATUSES,
        release: makeOrderRelease(
          tx,
          tenantId,
          "admin",
          actorTenantUserId,
          orderId,
          correlationId
        ),
        releaseNote: "Payment confirmation accepted.",
        correlationId
      });
    }
  }

  return true;
}

/** Order statuses in which money may still be recorded: everything but the two dead ends. */
const SETTLEMENT_OPEN_ORDER_STATUSES: readonly OrderStatus[] = [
  "pending_payment",
  "paid",
  "processing",
  "shipped",
  "completed"
];

function toCentsSafe(amount: string): bigint {
  return toCents(normalizeMoney(amount));
}

/**
 * The {@link ReleaseOrderFn} every ledger writer hands
 * `payment-allocation-directory.ts`: a closure over THIS file's one
 * `transitionOrderStatus`, so a payment-driven `pending_payment -> paid`
 * produces the identical status timestamp, `order_events` row, audit event
 * and `order.paid`/`order.status_changed` domain events as every other path —
 * the ledger never forks the transition.
 */
export function makeOrderRelease(
  tx: Bun.TransactionSQL,
  tenantId: string,
  actor: OrderStatusActor,
  actorTenantUserId: string | undefined,
  orderId: string,
  correlationId?: string
): ReleaseOrderFn {
  return async (note) => {
    await transitionOrderStatus(
      tx,
      tenantId,
      actorTenantUserId,
      actor,
      orderId,
      "paid",
      note,
      correlationId
    );
  };
}

// ---------------------------------------------------------------------------
// Status transitions (cancel / admin status / system expiry)
// ---------------------------------------------------------------------------

async function transitionOrderStatus(
  tx: Bun.TransactionSQL,
  tenantId: string,
  actorTenantUserId: string | undefined,
  actor: OrderStatusActor,
  orderId: string,
  to: OrderStatus,
  note: string | null,
  correlationId?: string
): Promise<OrderHeaderRow | null> {
  // Locked, so that two changes of one order come one after the other: the
  // second one sees the status the first one left, and two cancels do not give
  // the units back twice.
  const rows = (await tx`
    SELECT status, order_code FROM awcms_commerce_orders
    WHERE tenant_id = ${tenantId} AND id = ${orderId} AND deleted_at IS NULL
    FOR NO KEY UPDATE
  `) as { status: string; order_code: string }[];
  const current = rows[0];
  if (!current) return null;

  const from = current.status as OrderStatus;
  const transition = applyOrderStatusTransition(actor, from, to);
  if (!transition.valid) {
    throw new IllegalOrderStatusTransitionError(transition.errors);
  }

  const timestampColumn: Partial<
    Record<
      OrderStatus,
      "paid_at" | "shipped_at" | "completed_at" | "cancelled_at"
    >
  > = {
    paid: "paid_at",
    shipped: "shipped_at",
    completed: "completed_at",
    cancelled: "cancelled_at"
  };
  const column = timestampColumn[to];

  const paymentStatus = to === "paid" ? "paid" : undefined;

  // `column` is drawn from the fixed 4-entry `timestampColumn` map above —
  // never user input — so splicing its NAME via `tx.unsafe` here is safe;
  // the VALUE that column gets (`now()`) is a SQL literal, not a bound
  // parameter, since every one of these four columns is a plain stamp.
  const timestampSetSql = column ? `${column} = now(),` : "";

  const updated = (await tx`
    UPDATE awcms_commerce_orders
    SET status = ${to},
        payment_status = COALESCE(${paymentStatus ?? null}, payment_status),
        ${tx.unsafe(timestampSetSql)}
        updated_at = now()
    WHERE tenant_id = ${tenantId} AND id = ${orderId} AND deleted_at IS NULL
    RETURNING order_code
  `) as { order_code: string }[];

  await tx`
    INSERT INTO awcms_commerce_order_events (tenant_id, order_id, from_status, to_status, actor, note)
    VALUES (${tenantId}, ${orderId}, ${from}, ${to}, ${actor}, ${note})
  `;

  await recordAuditEvent(tx, {
    tenantId,
    actorTenantUserId,
    moduleKey: AUDIT_MODULE_KEY,
    action: "update",
    resourceType: AUDIT_RESOURCE_TYPE,
    resourceId: orderId,
    message: `Order ${current.order_code} moved ${from} -> ${to} (${actor}).`,
    attributes: { orderCode: current.order_code, from, to, actor },
    correlationId
  });

  const eventPayload = { orderId, orderCode: current.order_code, from, to };

  if (to === "paid") {
    await appendDomainEvent(tx, tenantId, {
      eventType: COMMERCE_ORDER_PAID_EVENT_TYPE,
      eventVersion: COMMERCE_EVENT_VERSION,
      aggregateType: COMMERCE_ORDER_AGGREGATE_TYPE,
      aggregateId: orderId,
      producerModule: PRODUCER_MODULE,
      correlationId,
      actorTenantUserId,
      payload: eventPayload
    });
  } else if (to === "cancelled") {
    await appendDomainEvent(tx, tenantId, {
      eventType: COMMERCE_ORDER_CANCELLED_EVENT_TYPE,
      eventVersion: COMMERCE_EVENT_VERSION,
      aggregateType: COMMERCE_ORDER_AGGREGATE_TYPE,
      aggregateId: orderId,
      producerModule: PRODUCER_MODULE,
      correlationId,
      actorTenantUserId,
      payload: eventPayload
    });
    await restockCancelledOrRefreshedOrder(
      tx,
      tenantId,
      orderId,
      actorTenantUserId ?? null,
      correlationId
    );
    // Issue #363 - points the order spent go back, once, as a compensating
    // ledger row (`restore:order:<id>`), in this same transaction.
    await restoreRedemptionForOrder(tx, tenantId, orderId, correlationId);
    await reverseOrderTaxForCancellation(
      tx,
      tenantId,
      actorTenantUserId ?? null,
      {
        orderId,
        reason: "order_cancelled",
        correlationId
      }
    );
    // Issue #92 — a defensive no-op under the current order-status graph
    // (`completed` has no outgoing edge), kept for a future
    // refund/cancel-after-completion path. See `affiliate-directory.ts`'s
    // `voidAffiliateCommissionForOrder` header.
    await voidAffiliateCommissionForOrder(tx, tenantId, orderId, correlationId);
  } else if (to === "completed") {
    // Issue #92 (contract #86's D5) — the ONE place a commission is ever
    // created: the moment the referenced order reaches `completed`. No-op
    // when the order carries no affiliate, or on self-referral/a suspended
    // affiliate (`affiliate-directory.ts`'s own gates).
    await recordAffiliateCommissionOnOrderCompleted(
      tx,
      tenantId,
      orderId,
      correlationId
    );
  } else if (to === "expired") {
    await appendDomainEvent(tx, tenantId, {
      eventType: COMMERCE_ORDER_EXPIRED_EVENT_TYPE,
      eventVersion: COMMERCE_EVENT_VERSION,
      aggregateType: COMMERCE_ORDER_AGGREGATE_TYPE,
      aggregateId: orderId,
      producerModule: PRODUCER_MODULE,
      payload: eventPayload
    });
    await restockCancelledOrRefreshedOrder(
      tx,
      tenantId,
      orderId,
      actorTenantUserId ?? null,
      correlationId
    );
    await restoreRedemptionForOrder(tx, tenantId, orderId, correlationId);
    await reverseOrderTaxForCancellation(
      tx,
      tenantId,
      actorTenantUserId ?? null,
      {
        orderId,
        reason: "order_expired",
        correlationId
      }
    );
  }

  await appendDomainEvent(tx, tenantId, {
    eventType: COMMERCE_ORDER_STATUS_CHANGED_EVENT_TYPE,
    eventVersion: COMMERCE_EVENT_VERSION,
    aggregateType: COMMERCE_ORDER_AGGREGATE_TYPE,
    aggregateId: orderId,
    producerModule: PRODUCER_MODULE,
    correlationId,
    actorTenantUserId,
    payload: eventPayload
  });

  return updated.length > 0
    ? ({ order_code: updated[0]!.order_code } as OrderHeaderRow)
    : null;
}

/**
 * Gives back what a canceled or expired order still holds: the units that no
 * return has dealt with, the whole quota it took from a flash sale, and the use
 * of its voucher. The return has put a returned unit back on the shelf, or set it
 * aside as damaged or for inspection.
 */
async function restockCancelledOrRefreshedOrder(
  tx: Bun.SQL,
  tenantId: string,
  orderId: string,
  actorTenantUserId: string | null = null,
  correlationId?: string
): Promise<void> {
  const inventory = await resolveInventoryConfig(tx, tenantId);
  // Issue #380: what a booking sold never moved product stock (capacity is
  // Booking's), so there is none to put back; flash-sale counters and the
  // voucher below are restored as for any order.
  const tookNoStock = await orderTookNoStock(tx, tenantId, orderId);
  const items = (await tx`
    SELECT item.id, item.product_id, item.variant_id, item.quantity, item.flash_sale_id,
           (item.quantity - COALESCE((
             SELECT SUM(line.quantity) FROM awcms_commerce_return_lines AS line
             WHERE line.tenant_id = item.tenant_id AND line.order_item_id = item.id
           ), 0))::int AS units_left
    FROM awcms_commerce_order_items AS item
    WHERE item.tenant_id = ${tenantId} AND item.order_id = ${orderId}
      AND item.deleted_at IS NULL
  `) as {
    id: string;
    product_id: string;
    variant_id: string | null;
    quantity: number;
    flash_sale_id: string | null;
    /** The units that no return has dealt with. */
    units_left: number;
  }[];

  // Issue #290 - a bundle line has no stock of its own: its immutable component
  // snapshot says which component units to put back (empty for a standard line).
  const bundleFacts = await loadComponentFactsByItem(
    tx,
    tenantId,
    items.map((item) => item.id)
  );

  const orderRows = (await tx`
    SELECT voucher_code FROM awcms_commerce_orders
    WHERE tenant_id = ${tenantId} AND id = ${orderId}
  `) as { voucher_code: string | null }[];
  const voucherCode = orderRows[0]?.voucher_code ?? null;

  await lockOrderCounts(
    tx,
    tenantId,
    countOrder(
      items.map((item) => ({
        productId: item.product_id,
        variantId: item.variant_id,
        quantity: item.quantity,
        flashSaleId: item.flash_sale_id,
        components: bundleFacts.get(item.id)
      })),
      { stock: inventory.mode === "counter" && !tookNoStock, voucherCode }
    )
  );

  // Issue #282 - `ledger` mode puts the units back through the port (a
  // `sale_return`, sorted, in this transaction); `counter` mode is unchanged.
  if (inventory.mode === "ledger" && !tookNoStock) {
    await postOrderRestock(
      tx,
      tenantId,
      inventory,
      orderId,
      expandBundleLines(
        items
          .filter((item) => item.units_left > 0)
          .map((item) => ({
            lineId: item.id,
            productId: item.product_id,
            variantId: item.variant_id,
            quantity: item.units_left
          })),
        bundleFacts
      ),
      { actorTenantUserId, correlationId }
    );
  }

  // `counter` mode: a bundle line's components go back to their own counters.
  if (inventory.mode === "counter" && bundleFacts.size > 0) {
    await restockBundleComponentCounters(
      tx,
      tenantId,
      items
        .filter((item) => bundleFacts.has(item.id))
        .map((item) => ({
          quantity: item.units_left,
          components: bundleFacts.get(item.id)!
        }))
    );
  }

  for (const item of items) {
    if (tookNoStock) {
      // No product stock was taken for a booking line.
    } else if (bundleFacts.has(item.id)) {
      // The bundle line itself restocks nothing: its components did, above.
    } else if (inventory.mode === "counter" && item.variant_id) {
      await tx`
        UPDATE awcms_commerce_product_variants
        SET stock = stock + ${item.units_left}, updated_at = now()
        WHERE tenant_id = ${tenantId} AND id = ${item.variant_id}
      `;
    } else if (inventory.mode === "counter") {
      await tx`
        UPDATE awcms_commerce_products
        SET stock = stock + ${item.units_left}, updated_at = now()
        WHERE tenant_id = ${tenantId} AND id = ${item.product_id}
      `;
    }

    if (item.flash_sale_id) {
      await tx`
        UPDATE awcms_commerce_flash_sale_products
        SET sold = GREATEST(sold - ${item.quantity}, 0), updated_at = now()
        WHERE tenant_id = ${tenantId}
          AND flash_sale_id = ${item.flash_sale_id}
          AND product_id = ${item.product_id}
          AND variant_id IS NOT DISTINCT FROM ${item.variant_id}
      `;
    }
  }

  if (voucherCode) {
    await tx`
      UPDATE awcms_commerce_vouchers
      SET used_count = GREATEST(used_count - 1, 0), updated_at = now()
      WHERE tenant_id = ${tenantId} AND code = ${voucherCode}
    `;
  }
}

/** `POST …/storefront/orders/{orderCode}/cancel` — customer-initiated. */
export async function cancelOrderByCustomer(
  tx: Bun.TransactionSQL,
  tenantId: string,
  mediaPort: MediaLibraryPort,
  orderCode: string,
  phone: string,
  reason: string | null,
  correlationId?: string
): Promise<PublicOrderRecord | null> {
  // Issue #513: serialise cancels of one order. Without the row lock two
  // concurrent cancels both read `pending_payment`, both ran the transition
  // (two `cancelled` events, two audit rows, a second restock). The lock is
  // held to the end of the transaction, so the second one reads the committed
  // `cancelled` below.
  await tx`
    SELECT id FROM awcms_commerce_orders
    WHERE tenant_id = ${tenantId} AND order_code = ${orderCode} AND deleted_at IS NULL
    FOR UPDATE
  `;

  const detail = await fetchOrderDetailByWhere(tx, tenantId, mediaPort, {
    orderCode
  });
  if (!detail || detail.customer.phone !== phone) return null;

  // Naturally idempotent: cancelling an order that is already cancelled (a
  // retry after a lost response, a double tap, a cancel by the store a moment
  // earlier) answers with the order as it is. No second transition, event or
  // audit row; the customer's retry is not turned into a confusing 409. Every
  // OTHER state the customer may not cancel from keeps its refusal.
  if (detail.status === "cancelled") {
    return toPublicOrderRecord(tx, tenantId, detail);
  }

  if (!isOrderCancellableByCustomer(detail.status)) {
    throw new OrderNotCancellableError();
  }

  // Issue #380 (ADR-0045 G11): a booking order that already holds money
  // (a deposit below the release threshold still leaves it `pending_payment`) is
  // cancelled through its reservation, where the refund is decided.
  if (await bookingOrderHoldsMoney(tx, tenantId, detail.id)) {
    throw new BookingOrderUseAdapterError();
  }

  // Issue #282 - a `ledger`-mode restock that the ledger refuses rolls the
  // whole cancellation back (savepoint) and surfaces as a clean 409.
  const inventory = await resolveInventoryConfig(tx, tenantId);
  await withInventorySavepoint(tx, inventory, (db) =>
    transitionOrderStatus(
      db,
      tenantId,
      undefined,
      "customer",
      detail.id,
      "cancelled",
      reason,
      correlationId
    )
  );

  const refreshed = await fetchOrderDetailByWhere(tx, tenantId, mediaPort, {
    orderCode
  });
  return toPublicOrderRecord(tx, tenantId, refreshed!);
}

/** Admin status change — `PATCH .../orders/{id}/status`. */
export async function updateOrderStatusByAdmin(
  tx: Bun.TransactionSQL,
  tenantId: string,
  actorTenantUserId: string,
  orderId: string,
  to: OrderStatus,
  note: string | null,
  correlationId?: string
): Promise<boolean> {
  // Issue #285 (ADR-0025): `paid` is derived from the payment ledger. Under
  // the order-row lock, an order with NO ledger leg at all (a COD / offline
  // tenant that never used the ledger) gets one succeeded leg for the whole
  // total recorded by this very change (the ledger then releases it), so the
  // override keeps working and the books stay true; an order that HAS legs but
  // is not settled is refused (`PaymentNotSettledError`, 409
  // `PAYMENT_NOT_SETTLED`) -- record the missing payment instead.
  if (to === "paid") {
    const gate = await settleOrderForManualPaid(tx, tenantId, {
      orderId,
      actorTenantUserId,
      release: makeOrderRelease(
        tx,
        tenantId,
        "admin",
        actorTenantUserId,
        orderId,
        correlationId
      ),
      note,
      correlationId
    });
    if (gate.kind === "order_not_found") return false;
    if (gate.kind === "not_settled") {
      throw new PaymentNotSettledError(gate.outstanding);
    }
    if (gate.kind === "recorded") return true;
  }

  // Issue #380 (ADR-0045 G11): a PAID booking order is cancelled through the
  // adapter (the cancellation policy, the refund and the reservation move
  // together, #381), never by this generic status edge. An UNPAID one may be
  // cancelled here; the hold-releaser consumer then frees its hold.
  if (
    to === "cancelled" &&
    (await bookingOrderHoldsMoney(tx, tenantId, orderId))
  ) {
    throw new BookingOrderUseAdapterError();
  }

  const inventory = await resolveInventoryConfig(tx, tenantId);
  const result = await withInventorySavepoint(tx, inventory, (db) =>
    transitionOrderStatus(
      db,
      tenantId,
      actorTenantUserId,
      "admin",
      orderId,
      to,
      note,
      correlationId
    )
  );
  return result !== null;
}

/** A booking order that holds settled money: the generic cancel paths refuse it. */
async function bookingOrderHoldsMoney(
  tx: Bun.SQL,
  tenantId: string,
  orderId: string
): Promise<boolean> {
  if (!(await orderHasBookingLink(tx, tenantId, orderId))) return false;
  return (await orderHoldsSettledMoney(tx, tenantId, orderId)) === true;
}

/**
 * Issue #380 - the booking consumers' one way to cancel an UNPAID order whose
 * reservation was cancelled in Booking: `pending_payment -> cancelled`, noted,
 * through the one status transition (restock, redemption restore, tax reversal
 * and the `order.cancelled` event all follow). The order-status graph lets only
 * `admin` walk this edge, so the event records `actor = 'admin'` with no tenant
 * user and the note says it was automatic; the audit row carries no actor and
 * `initiatedBy`. Refuses (returns `held_money`) an order that holds settled
 * money: that one is never cancelled by an event.
 */
export async function cancelUnpaidOrderForBooking(
  tx: Bun.TransactionSQL,
  tenantId: string,
  orderId: string,
  correlationId?: string
): Promise<"cancelled" | "held_money" | "not_pending"> {
  if (await orderHoldsSettledMoney(tx, tenantId, orderId)) return "held_money";
  const rows = (await tx`
    SELECT status FROM awcms_commerce_orders
    WHERE tenant_id = ${tenantId} AND id = ${orderId} AND deleted_at IS NULL
  `) as { status: string }[];
  if (rows[0]?.status !== "pending_payment") return "not_pending";
  const inventory = await resolveInventoryConfig(tx, tenantId);
  await withInventorySavepoint(tx, inventory, (db) =>
    transitionOrderStatus(
      db,
      tenantId,
      undefined,
      "admin",
      orderId,
      "cancelled",
      "Booking reservation cancelled (automatic).",
      correlationId
    )
  );
  return "cancelled";
}

/**
 * Expires an unpaid order and answers whether it did. An order that holds money,
 * or that was paid, canceled or expired a moment earlier, stays as it is.
 */
export async function expireOrderBySystem(
  tx: Bun.TransactionSQL,
  tenantId: string,
  orderId: string,
  correlationId?: string
): Promise<boolean> {
  // Issue #285 (ADR-0025): an order that already holds received money is never
  // expired — expiry restocks, and stock must not be released for an order the
  // customer part-paid. It stays `pending_payment` with its balance on the
  // outstanding-balances report for an operator to settle or cancel.
  if (await orderHoldsSettledMoney(tx, tenantId, orderId)) return false;
  // The question above has locked the order, so this status is the one it keeps.
  const rows = (await tx`
    SELECT status FROM awcms_commerce_orders
    WHERE tenant_id = ${tenantId} AND id = ${orderId} AND deleted_at IS NULL
  `) as { status: string }[];
  if (rows[0]?.status !== "pending_payment") return false;
  await transitionOrderStatus(
    tx,
    tenantId,
    undefined,
    "system",
    orderId,
    "expired",
    "Payment window elapsed.",
    correlationId
  );
  return true;
}

/**
 * `markOrderPaidBySystem` (Issue #113, contract #106's D2/D3) — the ONE
 * place the payment-gateway webhook intake route
 * (`src/pages/api/v1/commerce/webhooks/[provider]/[endpointToken].ts`) and
 * the `commerce:payments:reconcile` job apply a verified gateway "paid"
 * outcome to an order. Actor is always `"system"` — never the gateway's own
 * identity, which this platform does not model as a principal.
 *
 * Idempotent by construction, for two independent replay paths:
 *
 * 1. The webhook route's own `INSERT … ON CONFLICT DO NOTHING` on
 *    `awcms_commerce_payment_events` already turns a REDELIVERED callback
 *    into a no-op before this function is ever called a second time for the
 *    same `eventKey`.
 * 2. This function ALSO checks the order's own current status first and
 *    returns `{ applied: false, reason: "already_paid" }` without writing
 *    anything when it is already `"paid"` — the second independent guard
 *    contract #106 asks for, covering a genuinely concurrent webhook +
 *    reconcile race (both read `pending_payment` before either commits is
 *    impossible under `transitionOrderStatus`'s row lock via the UPDATE …
 *    WHERE, but the SELECT this function does first is not itself
 *    serialising, so a caller must not assume the FIRST check alone is
 *    race-free — it is a fast path, not the sole guard).
 *
 * An order found in any status OTHER than `pending_payment`/`paid` (e.g.
 * `cancelled`, `expired`) is also a no-op, never a thrown error — a gateway
 * confirming payment for an order the shop already cancelled is an
 * out-of-band race this function must absorb quietly (the payment EVENT
 * itself is still recorded by the caller either way; this function is only
 * ever reached once that record already exists).
 *
 * `gateway_provider`/`gateway_ref` (`sql/926`) are stamped on the order row
 * in the SAME transaction the status transition runs in, so an admin
 * reading the order detail screen's payment panel always sees a consistent
 * pair.
 */
export type MarkOrderPaidBySystemInput = {
  provider: string;
  providerRef: string;
  /** `awcms_commerce_payment_events.event_key` — carried through only for the audit message/correlation, never re-checked here (the caller's own `ON CONFLICT DO NOTHING` already did that). */
  eventKey: string;
  /**
   * The provider's own reported amount (`gross_amount`), already through the
   * amount guard. It is the amount of the ledger leg (Issue #285); absent
   * only for a provider that reports none (the `log` adapter), in which case
   * the leg carries the session's charge basis — the order total.
   */
  grossAmount?: string;
  /** Which door the confirmation came through; stamped on a ledger leg that had no pending row to resolve. Default `gateway_webhook`. */
  source?: "gateway_webhook" | "gateway_reconcile";
};

export type MarkOrderPaidBySystemResult =
  | { applied: true }
  | {
      applied: false;
      reason: "already_paid" | "not_payable" | "partially_settled";
    };

/**
 * Issue #285 (ADR-0025) — the confirmed gateway payment is now a LEDGER fact
 * first: `resolveGatewayAllocation` resolves the session's pending leg to
 * `succeeded` (or inserts one) idempotently under the order-row lock, and the
 * order moves to `paid` through the one `transitionOrderStatus` when
 * settlement reaches its release threshold. The ledger leg is recorded even
 * when the order is no longer payable (cancelled/expired/already paid by
 * another tender) — the provider captured the money — while the ORDER is
 * still left alone, exactly as before (`not_payable`/`already_paid`); the
 * excess surfaces as `overpaid` for an operator to refund with a reversal.
 * A webhook replay, or the reconcile job racing the webhook, finds the leg
 * already `succeeded` and writes nothing.
 */
export async function markOrderPaidBySystem(
  tx: Bun.TransactionSQL,
  tenantId: string,
  orderId: string,
  gateway: MarkOrderPaidBySystemInput,
  correlationId?: string
): Promise<MarkOrderPaidBySystemResult> {
  // Stamp the provider/reference pair while the order is still awaiting
  // payment, before the release below (same transaction — an admin reading
  // the order's payment panel always sees a consistent pair).
  await tx`
    UPDATE awcms_commerce_orders
    SET gateway_provider = ${gateway.provider}, gateway_ref = ${gateway.providerRef}
    WHERE tenant_id = ${tenantId} AND id = ${orderId} AND deleted_at IS NULL
      AND status = 'pending_payment'
  `;

  const outcome = await resolveGatewayAllocation(tx, tenantId, {
    orderId,
    provider: gateway.provider,
    providerReference: gateway.providerRef,
    grossAmount: gateway.grossAmount,
    source: gateway.source ?? "gateway_webhook",
    release: makeOrderRelease(
      tx,
      tenantId,
      "system",
      undefined,
      orderId,
      correlationId
    ),
    releaseNote: `Payment confirmed by ${gateway.provider} (ref ${gateway.providerRef}, event ${gateway.eventKey}).`,
    correlationId
  });

  if (outcome.kind === "order_not_found") {
    return { applied: false, reason: "not_payable" };
  }
  if (outcome.orderStatus === "paid") {
    return { applied: false, reason: "already_paid" };
  }
  if (outcome.orderStatus !== "pending_payment") {
    return { applied: false, reason: "not_payable" };
  }
  if (outcome.kind === "recorded" && outcome.released) {
    return { applied: true };
  }
  // A replay of an already-applied event (the order has moved on — handled
  // above) or a leg that did not reach the release threshold.
  return { applied: false, reason: "partially_settled" };
}

/**
 * Every `pending_payment` order in `tenantId` whose `expires_at` has passed,
 * oldest first, up to `limit` — the expiry job's own scan. `except` holds the
 * orders that the same run has tried already and that are still due.
 */
export async function listExpirableOrderIds(
  tx: Bun.SQL,
  tenantId: string,
  now: Date,
  {
    limit = 500,
    except = []
  }: { limit?: number; except?: readonly string[] } = {}
): Promise<string[]> {
  const rows = (await tx`
    SELECT id FROM awcms_commerce_orders
    WHERE tenant_id = ${tenantId} AND status = 'pending_payment' AND expires_at IS NOT NULL AND expires_at <= ${now}
      AND id <> ALL(${tx.array([...except], "uuid")}::uuid[])
      AND NOT EXISTS (
        -- Issue #285: never expire an order that holds received money.
        SELECT 1
        FROM awcms_commerce_payment_allocations a
        WHERE a.tenant_id = awcms_commerce_orders.tenant_id
          AND a.order_id = awcms_commerce_orders.id
          AND a.status = 'succeeded'
        GROUP BY a.order_id
        HAVING COALESCE(SUM(CASE WHEN a.kind = 'payment' THEN a.amount ELSE -a.amount END), 0) > 0
      )
    ORDER BY expires_at, id
    LIMIT ${limit}
  `) as { id: string }[];
  return rows.map((row) => row.id);
}

/**
 * Takes one listed order for expiry. `false` when it is no longer due, or when
 * somebody else is working on it right now: it is left to them, and to the next
 * run.
 */
async function claimExpirableOrder(
  tx: Bun.SQL,
  tenantId: string,
  orderId: string,
  now: Date
): Promise<boolean> {
  const rows = await tx`
    SELECT id FROM awcms_commerce_orders
    WHERE tenant_id = ${tenantId} AND id = ${orderId} AND deleted_at IS NULL
      AND status = 'pending_payment' AND expires_at <= ${now}
    FOR UPDATE SKIP LOCKED
  `;
  return rows.length > 0;
}

// ---------------------------------------------------------------------------
// Admin surface — list / detail
// ---------------------------------------------------------------------------

export type OrderAdminSummary = {
  id: string;
  orderCode: string;
  status: OrderStatus;
  paymentStatus: string;
  customerName: string;
  customerPhoneMasked: string;
  total: string;
  createdAt: string;
};

export type OrderAdminListPage = {
  items: (OrderAdminSummary & {
    /** Issue #712 — reports of returned money on this order that nobody has reviewed. */
    openMoneyBackNotices: number;
  })[];
  nextCursor: string | null;
};

/** `EXISTS` and no parameter to switch it off, so the planner can start from the few open marks. */
const HAS_OPEN_MONEY_BACK_SQL = `AND EXISTS (
  SELECT 1 FROM awcms_commerce_money_back_notices n
  WHERE n.tenant_id = o.tenant_id AND n.order_id = o.id
    AND n.reviewed_at IS NULL
)`;

export async function listOrdersForAdmin(
  tx: Bun.SQL,
  tenantId: string,
  cursor: KeysetCursor | null,
  filters: {
    status?: OrderStatus;
    paymentStatus?: string;
    /** Only orders with a money back mark nobody has reviewed. */
    moneyBackOpen?: boolean;
  } = {}
): Promise<OrderAdminListPage> {
  const cursorCreatedAt = cursor?.createdAt ?? null;
  const cursorId = cursor?.id ?? null;
  const statusParam = filters.status ?? null;
  const paymentStatusParam = filters.paymentStatus ?? null;

  const rows = (await tx`
    SELECT o.id, o.order_code, o.status, o.payment_status, o.total, o.created_at,
           c.name AS customer_name, c.phone AS customer_phone,
           (
             SELECT count(*)::int FROM awcms_commerce_money_back_notices n
             WHERE n.tenant_id = o.tenant_id AND n.order_id = o.id
               AND n.reviewed_at IS NULL
           ) AS open_money_back_notices,
           ${tx.unsafe(keysetCursorCreatedAtSql("o"))} AS created_at_cursor
    FROM awcms_commerce_orders o
    JOIN awcms_commerce_customers c ON c.id = o.customer_id
    WHERE o.tenant_id = ${tenantId}
      AND o.deleted_at IS NULL
      AND (${statusParam}::text IS NULL OR o.status = ${statusParam})
      AND (${paymentStatusParam}::text IS NULL OR o.payment_status = ${paymentStatusParam})
      ${tx.unsafe(filters.moneyBackOpen ? HAS_OPEN_MONEY_BACK_SQL : "")}
      AND (
        ${cursorCreatedAt}::timestamptz IS NULL
        OR (o.created_at, o.id) < (${cursorCreatedAt}, ${cursorId})
      )
    ORDER BY o.created_at DESC, o.id DESC
    LIMIT ${ORDER_LIST_LIMIT}
  `) as {
    id: string;
    order_code: string;
    status: string;
    payment_status: string;
    total: string;
    created_at: Date;
    customer_name: string;
    customer_phone: string;
    open_money_back_notices: number;
    created_at_cursor: string;
  }[];

  const last = rows[rows.length - 1];
  const nextCursor =
    rows.length === ORDER_LIST_LIMIT && last
      ? encodeKeysetCursor(last.created_at_cursor, last.id)
      : null;

  return {
    items: rows.map((row) => ({
      id: row.id,
      orderCode: row.order_code,
      status: row.status as OrderStatus,
      paymentStatus: row.payment_status,
      customerName: row.customer_name,
      customerPhoneMasked: maskPhone(row.customer_phone),
      total: normalizeMoney(row.total),
      createdAt: row.created_at.toISOString(),
      openMoneyBackNotices: row.open_money_back_notices
    })),
    nextCursor
  };
}

/**
 * Issue #171 — one grouped query behind `commerce-orders.astro`'s status
 * tabs, so a tab's count is real (`GROUP BY status`) rather than the length
 * of whatever page is currently loaded. Every {@link OrderStatus} is present
 * in the result with `0` when a tenant has no order in that status, so the
 * caller never has to guard a missing key.
 */
export async function countOrdersByStatus(
  tx: Bun.SQL,
  tenantId: string
): Promise<Record<OrderStatus, number>> {
  const rows = (await tx`
    SELECT status, count(*)::int AS status_count
    FROM awcms_commerce_orders
    WHERE tenant_id = ${tenantId} AND deleted_at IS NULL
    GROUP BY status
  `) as { status: OrderStatus; status_count: number }[];

  const counts = Object.fromEntries(
    ORDER_STATUSES.map((status) => [status, 0])
  ) as Record<OrderStatus, number>;
  for (const row of rows) {
    counts[row.status] = Number(row.status_count);
  }
  return counts;
}

/**
 * Admin detail view — the same shape `toPublicOrderRecord` builds, with the
 * customer's/address's phone UNMASKED (owner/staff context, not a public
 * read) plus `customerId` so the admin screen can link to the customer
 * record.
 */
export type OrderAdminDetailRecord = PublicOrderRecord & {
  /** The order's id — the staff-side handle (`/orders/{id}/payments`); the public record deliberately carries only the order code. */
  id: string;
  customerId: string;
  customer: PublicOrderRecord["customer"] & { phone: string };
  address: (PublicOrderRecord["address"] & { phone: string }) | null;
  /** Issue #285 — the order's derived settlement (total/paid/reversed/outstanding/overpaid + the cached payment status). Staff context only: the public record deliberately carries none of it. */
  settlement: SettlementView;
  /**
   * Issue #285 — the payment-allocation ledger rows, oldest first. Present
   * ONLY when the caller asked for them (`toAdminOrderRecord`'s
   * `includePayments`): the POS receipt includes them (the cashier who rang
   * the sale up needs every tender); the order-detail read does not, because
   * the ledger rows (provider references, who recorded what) belong behind
   * `commerce.payments.read`, not `commerce.orders.read` — they are served by
   * `GET .../orders/{id}/payments`.
   */
  payments?: PaymentAllocationRecord[];
};

export async function toAdminOrderRecord(
  tx: Bun.SQL,
  tenantId: string,
  detail: OrderDetail,
  options: { includePayments?: boolean } = {}
): Promise<OrderAdminDetailRecord> {
  const publicRecord = await toPublicOrderRecord(tx, tenantId, detail);
  const payments = await fetchOrderPaymentSummary(tx, tenantId, detail.id);
  return {
    ...publicRecord,
    id: detail.id,
    customerId: detail.customerId,
    customer: { ...publicRecord.customer, phone: detail.customer.phone },
    address: detail.address
      ? { ...publicRecord.address!, phone: detail.address.phone }
      : null,
    settlement: payments!.settlement,
    ...(options.includePayments ? { payments: payments!.allocations } : {})
  };
}

/** Admin detail — unmasked phone (owner/staff context, not a public read). */
export async function fetchOrderDetailForAdmin(
  tx: Bun.SQL,
  tenantId: string,
  mediaPort: MediaLibraryPort,
  orderId: string
): Promise<OrderDetail | null> {
  return fetchOrderDetailByWhere(tx, tenantId, mediaPort, { id: orderId });
}

// ---------------------------------------------------------------------------
// commerce:orders:expire — the scheduled job's per-tenant work: a bounded list
// of due orders, then each of them in its own transaction (ADR-0072), so that a
// shopper never waits for a product until the whole backlog is done. An order
// that moved out of `pending_payment` is not taken, and not listed again. One
// that cannot expire is tried once in a run, and the run goes on behind it: only
// orders that did expire count towards `batchLimit`.
// ---------------------------------------------------------------------------

export type ExpireOrdersResult = {
  expiredCount: number;
  /** Orders that should have expired and did not. They stay due. */
  failedCount: number;
  partial: boolean;
};

export async function expireOrdersForTenant(
  sql: Bun.SQL,
  tenantId: string,
  now: Date,
  {
    correlationId,
    batchLimit = 500,
    signal
  }: { correlationId?: string; batchLimit?: number; signal?: AbortSignal } = {}
): Promise<ExpireOrdersResult> {
  const inTransaction = <T>(work: (tx: Bun.TransactionSQL) => Promise<T>) =>
    withTenantOrThrow(sql, tenantId, work, { workClass: "background_sync" });

  let expiredCount = 0;
  let failedCount = 0;
  const stillDue: string[] = [];
  for (;;) {
    const orderIds = await inTransaction((tx) =>
      listExpirableOrderIds(tx, tenantId, now, {
        limit: batchLimit,
        except: stillDue
      })
    );
    if (orderIds.length === 0) {
      return { expiredCount, failedCount, partial: false };
    }
    for (const orderId of orderIds) {
      // The run is out of time, somebody stops it, or this shop has had its
      // share. The next run goes on.
      if (signal?.aborted || expiredCount >= batchLimit) {
        return { expiredCount, failedCount, partial: true };
      }
      try {
        const expired = await inTransaction(
          async (tx) =>
            (await claimExpirableOrder(tx, tenantId, orderId, now)) &&
            (await expireOrderBySystem(tx, tenantId, orderId, correlationId))
        );
        if (expired) expiredCount += 1;
        else stillDue.push(orderId);
      } catch (error) {
        // The database takes no work: the next order would end the same way.
        if (error instanceof DatabaseBusyError) throw error;
        failedCount += 1;
        stillDue.push(orderId);
        logFailedExpiry(error, { correlationId, tenantId, orderId });
      }
    }
  }
}

function logFailedExpiry(
  error: unknown,
  order: { correlationId?: string; tenantId: string; orderId: string }
): void {
  if (error instanceof InventoryLedgerRefusedError) {
    // Issue #282 - the inventory ledger refused the restock (the sales
    // location was deactivated): THAT order stays pending for the next run.
    log(
      "warning",
      "Order expiry skipped: the inventory ledger refused the restock.",
      { ...order, reason: error.kind }
    );
    return;
  }
  log("error", "commerce.orders.expiry_failed", {
    ...order,
    moduleKey: AUDIT_MODULE_KEY,
    error: sanitizeErrorForLog(error)
  });
}

/** Stable, non-reversible hash used only to correlate log lines about the same phone without printing it — never sent to a client. */
export function hashPhoneForLogs(phone: string): string {
  return createHash("sha256").update(phone).digest("hex").slice(0, 16);
}

// ---------------------------------------------------------------------------
// Issue #91 (C3) — the account's OWN order history, bearer-secured
// (`account/orders/index.ts`, `account/orders/{orderCode}.ts`). Ownership
// AND the `history_from` window are both enforced INSIDE the query below
// (contract's own requirement) — never merely in the route's `prepare` — so
// an order that predates the account's own history window, or belongs to a
// different customer entirely, is indistinguishable from one that does not
// exist at all.
// ---------------------------------------------------------------------------

export type AccountOrderListPage = {
  items: PublicOrderRecord[];
  nextCursor: string | null;
};

export const ACCOUNT_ORDER_LIST_MAX_LIMIT = 50;
export const ACCOUNT_ORDER_LIST_DEFAULT_LIMIT = 20;

/** `GET /account/orders` — keyset, newest first, `created_at >= historyFrom`. Reuses `toPublicOrderRecord` per row (same shape `GET .../orders/{code}?phone=` returns) rather than a lighter admin-style summary — the contract's own "same list item shape as the tracking endpoint minus nothing sensitive". */
export async function listOrdersForAccount(
  tx: Bun.SQL,
  tenantId: string,
  mediaPort: MediaLibraryPort,
  customerId: string,
  historyFrom: Date,
  cursor: KeysetCursor | null,
  limit: number = ACCOUNT_ORDER_LIST_DEFAULT_LIMIT
): Promise<AccountOrderListPage> {
  const boundedLimit = Math.min(
    Math.max(1, Math.trunc(limit)),
    ACCOUNT_ORDER_LIST_MAX_LIMIT
  );
  const cursorCreatedAt = cursor?.createdAt ?? null;
  const cursorId = cursor?.id ?? null;

  const rows = (await tx`
    SELECT o.id, ${tx.unsafe(keysetCursorCreatedAtSql("o"))} AS created_at_cursor
    FROM awcms_commerce_orders o
    WHERE o.tenant_id = ${tenantId}
      AND o.customer_id = ${customerId}
      AND o.channel = ${STOREFRONT_CHANNEL}
      AND o.deleted_at IS NULL
      AND o.created_at >= ${historyFrom}
      AND (
        ${cursorCreatedAt}::timestamptz IS NULL
        OR (o.created_at, o.id) < (${cursorCreatedAt}, ${cursorId})
      )
    ORDER BY o.created_at DESC, o.id DESC
    LIMIT ${boundedLimit}
  `) as { id: string; created_at_cursor: string }[];

  const items: PublicOrderRecord[] = [];
  for (const row of rows) {
    const detail = await fetchOrderDetailByWhere(tx, tenantId, mediaPort, {
      id: row.id
    });
    if (detail) items.push(await toPublicOrderRecord(tx, tenantId, detail));
  }

  const last = rows[rows.length - 1];
  const nextCursor =
    rows.length === boundedLimit && last
      ? encodeKeysetCursor(last.created_at_cursor, last.id)
      : null;

  return { items, nextCursor };
}

/** `GET /account/orders/{orderCode}` — `null` for an unknown code, another customer's order, or one that predates `historyFrom` (all indistinguishable, the route's own neutral `404`). */
export async function fetchOrderForAccount(
  tx: Bun.SQL,
  tenantId: string,
  mediaPort: MediaLibraryPort,
  customerId: string,
  historyFrom: Date,
  orderCode: string
): Promise<PublicOrderRecord | null> {
  const rows = (await tx`
    SELECT id FROM awcms_commerce_orders
    WHERE tenant_id = ${tenantId}
      AND order_code = ${orderCode}
      AND customer_id = ${customerId}
      AND channel = ${STOREFRONT_CHANNEL}
      AND created_at >= ${historyFrom}
      AND deleted_at IS NULL
  `) as { id: string }[];

  const row = rows[0];
  if (!row) return null;

  const detail = await fetchOrderDetailByWhere(tx, tenantId, mediaPort, {
    id: row.id
  });
  if (!detail) return null;

  return toPublicOrderRecord(tx, tenantId, detail);
}
