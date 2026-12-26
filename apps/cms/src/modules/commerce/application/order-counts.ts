/**
 * Locks the limited counts an order takes from, or gives back to (ADR-0072):
 * the stock counter of a product or variant, the quota of a flash sale and the
 * quota of a voucher.
 *
 * Every transaction that changes more than one of them calls this first. It
 * locks the rows in one order - products, variants, flash sales, each by
 * ascending id, then the voucher - so two orders, or an order and a cancel,
 * wait for each other and never end in a deadlock. What the locked rows hold is
 * then the truth until the transaction ends.
 *
 * In `ledger` mode the stock is not here: the inventory ledger guards it
 * (ADR-0038).
 */
import type { CartQuoteResult } from "../domain/cart-quote";
import {
  countOrder,
  countsCover,
  type LockedCounts,
  type OrderCounts
} from "../domain/order-counts";

/** Locks every row in `counts` and answers what the live ones hold. */
export async function lockOrderCounts(
  tx: Bun.SQL,
  tenantId: string,
  counts: OrderCounts
): Promise<LockedCounts> {
  const products = new Map<string, number>();
  const variants = new Map<string, number>();
  let flashSales: LockedCounts["flashSales"] = [];
  let voucher: LockedCounts["voucher"] = null;

  if (counts.products.size > 0) {
    const rows = (await tx`
      SELECT id, stock, deleted_at IS NULL AS live
      FROM awcms_commerce_products
      WHERE tenant_id = ${tenantId}
        AND id = ANY(${tx.array([...counts.products.keys()], "uuid")}::uuid[])
      ORDER BY id
      FOR NO KEY UPDATE
    `) as { id: string; stock: number; live: boolean }[];
    for (const row of rows) if (row.live) products.set(row.id, row.stock);
  }

  if (counts.variants.size > 0) {
    const rows = (await tx`
      SELECT id, stock, deleted_at IS NULL AS live
      FROM awcms_commerce_product_variants
      WHERE tenant_id = ${tenantId}
        AND id = ANY(${tx.array([...counts.variants.keys()], "uuid")}::uuid[])
      ORDER BY id
      FOR NO KEY UPDATE
    `) as { id: string; stock: number; live: boolean }[];
    for (const row of rows) if (row.live) variants.set(row.id, row.stock);
  }

  if (counts.flashSales.length > 0) {
    // A row is named by its flash sale, product and variant. A product id
    // stands in for "no variant", because a uuid array holds no NULL here.
    const rows = (await tx`
      SELECT sale.flash_sale_id, sale.product_id, sale.variant_id,
             sale.quota, sale.sold
      FROM awcms_commerce_flash_sale_products AS sale
      WHERE sale.tenant_id = ${tenantId}
        AND sale.deleted_at IS NULL
        AND (
          sale.flash_sale_id, sale.product_id,
          COALESCE(sale.variant_id, sale.product_id)
        ) IN (
          SELECT * FROM unnest(
            ${tx.array(
              counts.flashSales.map((row) => row.flashSaleId),
              "uuid"
            )}::uuid[],
            ${tx.array(
              counts.flashSales.map((row) => row.productId),
              "uuid"
            )}::uuid[],
            ${tx.array(
              counts.flashSales.map((row) => row.variantId ?? row.productId),
              "uuid"
            )}::uuid[]
          )
        )
      ORDER BY sale.id
      FOR NO KEY UPDATE OF sale
    `) as {
      flash_sale_id: string;
      product_id: string;
      variant_id: string | null;
      quota: number;
      sold: number;
    }[];
    flashSales = rows.map((row) => ({
      flashSaleId: row.flash_sale_id,
      productId: row.product_id,
      variantId: row.variant_id,
      quota: row.quota,
      sold: row.sold
    }));
  }

  if (counts.voucherCode !== null) {
    const rows = (await tx`
      SELECT quota, used_count
      FROM awcms_commerce_vouchers
      WHERE tenant_id = ${tenantId}
        AND code = ${counts.voucherCode}
        AND deleted_at IS NULL
      FOR NO KEY UPDATE
    `) as { quota: number; used_count: number }[];
    if (rows[0]) {
      voucher = { quota: rows[0].quota, usedCount: rows[0].used_count };
    }
  }

  return { products, variants, flashSales, voucher };
}

/**
 * Locks the counts of a quoted cart and answers whether they still cover it.
 * `false` means that somebody else took the last unit, quota or voucher use
 * after the cart was quoted: the caller quotes again and answers "the cart
 * changed", before any row of the order exists. `stock: false` leaves the
 * stock out, as in `countOrder`.
 */
export async function lockQuotedCounts(
  tx: Bun.SQL,
  tenantId: string,
  quote: CartQuoteResult,
  options: { stock: boolean }
): Promise<boolean> {
  const counts = countOrder(
    quote.lines.map((line) => ({
      ...line,
      components: line.bundle?.components
    })),
    {
      stock: options.stock,
      voucherCode: quote.voucher?.valid ? quote.voucher.code : null
    }
  );
  return countsCover(counts, await lockOrderCounts(tx, tenantId, counts));
}
