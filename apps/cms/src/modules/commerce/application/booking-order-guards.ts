/**
 * Small tenant-scoped questions the generic order paths ask about the booking
 * adapter (Issue #380, ADR-0045 D1/G11). They read ONLY the adapter's own
 * tables (`awcms_commerce_booking_*`), never Booking's, and never write.
 *
 *   - {@link orderHasBookingLink}: the order was created from a Booking hold. A
 *     PAID one is refused by the generic admin-status cancel and by the returns
 *     path - those go through the adapter, which #381 builds.
 *   - {@link orderTookNoStock}: Booking holds the capacity of what the order
 *     sold, so nothing of it goes back into the product's stock.
 *   - {@link orderHasActiveBookingLink}: the order's reservation is still live.
 *
 * The product-level guard (a product with an active offering link cannot be sold
 * through the ordinary cart, storefront order, quotation or POS path) is in the
 * cart quote (`cart-quote-service.ts` / `domain/cart-quote.ts`): the line is
 * `unavailable`, so `canCheckout` is false on every path that quotes.
 */

/** `true` when ANY reservation link (active, superseded or released) names the order. */
export async function orderHasBookingLink(
  tx: Bun.SQL,
  tenantId: string,
  orderId: string
): Promise<boolean> {
  const rows = (await tx`
    SELECT 1 AS found
    FROM awcms_commerce_booking_reservation_links
    WHERE tenant_id = ${tenantId} AND order_id = ${orderId}
    LIMIT 1
  `) as unknown[];
  return rows.length > 0;
}

/**
 * `true` when the order took nothing from the stock of its product: the order of
 * a reservation, and the order for the nights that a change of dates added. The
 * second one has no link of its own; the record of the change names it.
 */
export async function orderTookNoStock(
  tx: Bun.SQL,
  tenantId: string,
  orderId: string
): Promise<boolean> {
  const rows = (await tx`
    SELECT EXISTS (
      SELECT 1 FROM awcms_commerce_booking_reservation_links
      WHERE tenant_id = ${tenantId} AND order_id = ${orderId}
    ) OR EXISTS (
      SELECT 1 FROM awcms_commerce_booking_reschedules
      WHERE tenant_id = ${tenantId} AND supplement_order_id = ${orderId}
    ) AS took_none
  `) as { took_none: boolean }[];
  return rows[0]!.took_none;
}

/** `true` when an ACTIVE reservation link names the order. */
export async function orderHasActiveBookingLink(
  tx: Bun.SQL,
  tenantId: string,
  orderId: string
): Promise<boolean> {
  const rows = (await tx`
    SELECT 1 AS found
    FROM awcms_commerce_booking_reservation_links
    WHERE tenant_id = ${tenantId} AND order_id = ${orderId}
      AND status = 'active'
    LIMIT 1
  `) as unknown[];
  return rows.length > 0;
}

/** Thrown by a generic order path that must not touch a paid booking order; the route answers `409 BOOKING_ORDER_USE_ADAPTER`. */
export class BookingOrderUseAdapterError extends Error {
  constructor() {
    super(
      "This order is a paid booking: cancel it through the booking reservation, not the generic order path."
    );
    this.name = "BookingOrderUseAdapterError";
  }
}
