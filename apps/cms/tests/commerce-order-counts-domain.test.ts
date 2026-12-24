/**
 * Pure rules of the counts an order takes from (ADR-0072):
 * `domain/order-counts.ts`. No database. What two orders do to one count at the
 * same moment is `integration/commerce-order-counts.integration.test.ts`.
 */
import { describe, expect, test } from "bun:test";

import {
  countOrder,
  countsCover,
  type CountedLine,
  type LockedCounts
} from "../src/modules/commerce/domain/order-counts";

const line = (
  productId: string,
  quantity: number,
  extra: Partial<CountedLine> = {}
): CountedLine => ({
  productId,
  variantId: null,
  quantity,
  flashSaleId: null,
  ...extra
});

const everything = { stock: true, voucherCode: null };

describe("countOrder - what the lines of one order take", () => {
  test("lines of one product add up, a variant is counted instead of its product", () => {
    const counts = countOrder(
      [
        line("shirt", 2),
        line("mug", 1),
        line("shirt", 3),
        line("shirt", 1, { variantId: "small" }),
        line("shirt", 4, { variantId: "small" })
      ],
      everything
    );
    expect([...counts.products]).toEqual([
      ["shirt", 5],
      ["mug", 1]
    ]);
    expect([...counts.variants]).toEqual([["small", 5]]);
    expect(counts.flashSales).toEqual([]);
    expect(counts.voucherCode).toBeNull();
  });

  test("a bundle takes its components and nothing of its own", () => {
    const counts = countOrder(
      [
        line("gift-box", 2, {
          components: [
            { productId: "mug", variantId: null, quantityPerBundle: 3 },
            { productId: "shirt", variantId: "small", quantityPerBundle: 1 }
          ]
        }),
        line("mug", 1)
      ],
      everything
    );
    expect([...counts.products]).toEqual([["mug", 7]]);
    expect([...counts.variants]).toEqual([["small", 2]]);
  });

  test("a flash sale counts per product and variant, also for a bundle", () => {
    const sale = (extra: Partial<CountedLine> = {}) => ({
      flashSaleId: "sale",
      ...extra
    });
    const counts = countOrder(
      [
        line("shirt", 1, sale()),
        line("shirt", 2, sale({ variantId: "small" })),
        line("shirt", 4, sale()),
        line("shirt", 8, { flashSaleId: "other-sale" }),
        line("gift-box", 16, sale({ components: [] })),
        line("shirt", 32)
      ],
      everything
    );
    expect(counts.flashSales).toEqual([
      { flashSaleId: "sale", productId: "shirt", variantId: null, units: 5 },
      { flashSaleId: "sale", productId: "shirt", variantId: "small", units: 2 },
      {
        flashSaleId: "other-sale",
        productId: "shirt",
        variantId: null,
        units: 8
      },
      { flashSaleId: "sale", productId: "gift-box", variantId: null, units: 16 }
    ]);
  });

  test("without stock only the flash sales and the voucher are counted", () => {
    const counts = countOrder([line("shirt", 1, { flashSaleId: "sale" })], {
      stock: false,
      voucherCode: "SEKALI"
    });
    expect(counts.products.size + counts.variants.size).toBe(0);
    expect(counts.flashSales).toHaveLength(1);
    expect(counts.voucherCode).toBe("SEKALI");
  });
});

describe("countsCover - what is left under the lock", () => {
  const locked = (found: Partial<LockedCounts>): LockedCounts => ({
    products: new Map(),
    variants: new Map(),
    flashSales: [],
    voucher: null,
    ...found
  });

  test("stock has to reach the units, for a product and for a variant", () => {
    const counts = countOrder(
      [line("shirt", 2), line("shirt", 3, { variantId: "small" })],
      everything
    );
    const found = (product: number, variant: number) =>
      locked({
        products: new Map([["shirt", product]]),
        variants: new Map([["small", variant]])
      });
    expect(countsCover(counts, found(2, 3))).toBe(true);
    expect(countsCover(counts, found(1, 3))).toBe(false);
    expect(countsCover(counts, found(2, 2))).toBe(false);
  });

  test("a product or variant that is gone covers nothing", () => {
    expect(
      countsCover(countOrder([line("shirt", 1)], everything), locked({}))
    ).toBe(false);
    expect(
      countsCover(
        countOrder([line("shirt", 1, { variantId: "small" })], everything),
        locked({ products: new Map([["shirt", 9]]) })
      )
    ).toBe(false);
  });

  test("a flash sale has to reach the units, unless it has no quota", () => {
    const counts = countOrder([line("shirt", 2, { flashSaleId: "sale" })], {
      stock: false,
      voucherCode: null
    });
    const found = (quota: number, sold: number) =>
      locked({
        flashSales: [
          {
            flashSaleId: "sale",
            productId: "shirt",
            variantId: null,
            quota,
            sold
          }
        ]
      });
    expect(countsCover(counts, found(5, 3))).toBe(true);
    expect(countsCover(counts, found(5, 4))).toBe(false);
    expect(countsCover(counts, found(0, 4))).toBe(true);
    expect(countsCover(counts, locked({}))).toBe(false);
  });

  test("the row of another variant does not count for this one", () => {
    const counts = countOrder(
      [line("shirt", 1, { flashSaleId: "sale", variantId: "small" })],
      { stock: false, voucherCode: null }
    );
    const row = {
      flashSaleId: "sale",
      productId: "shirt",
      quota: 5,
      sold: 0
    };
    expect(
      countsCover(counts, locked({ flashSales: [{ ...row, variantId: null }] }))
    ).toBe(false);
    expect(
      countsCover(
        counts,
        locked({ flashSales: [{ ...row, variantId: "small" }] })
      )
    ).toBe(true);
  });

  test("a voucher has to have a use left, unless it has no quota", () => {
    const counts = countOrder([], { stock: true, voucherCode: "SEKALI" });
    const found = (quota: number, usedCount: number) =>
      locked({ voucher: { quota, usedCount } });
    expect(countsCover(counts, found(1, 0))).toBe(true);
    expect(countsCover(counts, found(1, 1))).toBe(false);
    expect(countsCover(counts, found(0, 7))).toBe(true);
    expect(countsCover(counts, locked({}))).toBe(false);
  });

  test("an order without a voucher does not need one", () => {
    expect(countsCover(countOrder([], everything), locked({}))).toBe(true);
  });
});
