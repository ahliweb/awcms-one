/**
 * The limited counts an order takes from (ADR-0072): the stock of a product or
 * variant, the quota of a flash sale and the quota of a voucher. Pure rules;
 * `application/order-counts.ts` locks the rows they are judged against.
 */

/** One line of an order, as far as its counts are concerned. */
export type CountedLine = {
  productId: string;
  variantId: string | null;
  quantity: number;
  flashSaleId: string | null;
  /** Set for a bundle: it has no stock of its own, its components do. */
  components?: readonly {
    productId: string;
    variantId: string | null;
    quantityPerBundle: number;
  }[];
};

export type FlashSaleUnits = {
  flashSaleId: string;
  productId: string;
  variantId: string | null;
  units: number;
};

/** Everything one order takes, each count named once. */
export type OrderCounts = {
  products: ReadonlyMap<string, number>;
  variants: ReadonlyMap<string, number>;
  flashSales: readonly FlashSaleUnits[];
  voucherCode: string | null;
};

/** The same counts as the locked rows hold them. A row that is gone is missing. */
export type LockedCounts = {
  products: ReadonlyMap<string, number>;
  variants: ReadonlyMap<string, number>;
  flashSales: readonly (Omit<FlashSaleUnits, "units"> & {
    quota: number;
    sold: number;
  })[];
  voucher: { quota: number; usedCount: number } | null;
};

/**
 * What the lines of one order take. `stock: false` leaves the stock out: the
 * inventory ledger guards it, or the order is a booking and moves none.
 */
export function countOrder(
  lines: readonly CountedLine[],
  options: { stock: boolean; voucherCode: string | null }
): OrderCounts {
  const products = new Map<string, number>();
  const variants = new Map<string, number>();
  const flashSales: FlashSaleUnits[] = [];

  for (const line of lines) {
    const { productId, variantId, quantity, flashSaleId } = line;
    const stockOf = line.components ?? [
      { productId, variantId, quantityPerBundle: 1 }
    ];
    for (const unit of options.stock ? stockOf : []) {
      const [counts, id] = unit.variantId
        ? [variants, unit.variantId]
        : [products, unit.productId];
      counts.set(id, (counts.get(id) ?? 0) + unit.quantityPerBundle * quantity);
    }

    if (flashSaleId) {
      const wanted = { flashSaleId, productId, variantId };
      const sale = flashSales.find((entry) => sameFlashSale(entry, wanted));
      if (sale) sale.units += quantity;
      else flashSales.push({ ...wanted, units: quantity });
    }
  }

  return { products, variants, flashSales, voucherCode: options.voucherCode };
}

type FlashSaleRow = Omit<FlashSaleUnits, "units">;

const sameFlashSale = (a: FlashSaleRow, b: FlashSaleRow): boolean =>
  a.flashSaleId === b.flashSaleId &&
  a.productId === b.productId &&
  a.variantId === b.variantId;

/** A quota of 0 means that there is none. */
export const quotaCovers = (
  quota: number,
  used: number,
  units: number
): boolean => quota === 0 || used + units <= quota;

/** Whether every locked count still covers the order. */
export function countsCover(
  counts: OrderCounts,
  locked: LockedCounts
): boolean {
  const stockCovers = (
    wanted: ReadonlyMap<string, number>,
    found: ReadonlyMap<string, number>
  ): boolean =>
    [...wanted].every(([id, units]) => (found.get(id) ?? 0) >= units);

  return (
    stockCovers(counts.products, locked.products) &&
    stockCovers(counts.variants, locked.variants) &&
    counts.flashSales.every((wanted) => {
      const sale = locked.flashSales.find((row) => sameFlashSale(row, wanted));
      return (
        sale !== undefined && quotaCovers(sale.quota, sale.sold, wanted.units)
      );
    }) &&
    (counts.voucherCode === null ||
      (locked.voucher !== null &&
        quotaCovers(locked.voucher.quota, locked.voucher.usedCount, 1)))
  );
}
