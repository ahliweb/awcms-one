import { describe, expect, test } from "bun:test";

import { getTranslator, type Locale } from "../src/lib/i18n";
import { voucherText } from "../src/lib/ui/commerce-voucher-text";

type Voucher = Parameters<typeof voucherText>[0];

const VOUCHER: Voucher = {
  type: "percentage",
  value: "10.00",
  maxDiscount: "20000.00",
  minOrder: "100000.00",
  quota: 100,
  usedCount: 12
};

/** `Intl` puts a no-break space between the currency and the amount. */
function words(change: Partial<Voucher>, locale: Locale = "id") {
  const text = voucherText(
    { ...VOUCHER, ...change },
    locale,
    getTranslator(locale).t
  );

  return Object.fromEntries(
    Object.entries(text).map(([key, value]) => [
      key,
      value.replaceAll("\u00a0", " ")
    ])
  );
}

describe("what the list says about one voucher", () => {
  test.each([
    [{}, "10%, paling banyak Rp 20.000"],
    [{ value: "12.50" }, "12,5%, paling banyak Rp 20.000"],
    [{ maxDiscount: null }, "10%, tanpa batas atas"],
    [{ type: "nominal", value: "25000.00", maxDiscount: null }, "Rp 25.000"],
    [
      { type: "free_shipping", value: "0.00", maxDiscount: null },
      "Gratis ongkos kirim"
    ]
  ] satisfies [Partial<Voucher>, string][])(
    "%o takes off %s",
    (change, said) => {
      expect(words(change).discount).toBe(said);
    }
  );

  test("the smallest order it works for, or that there is none", () => {
    expect(words({}).minimum).toBe("Minimum belanja Rp 100.000");
    expect(words({ minOrder: "0.00" }).minimum).toBe("Tanpa minimum belanja");
  });

  test("how often it was used, and of how many", () => {
    expect(words({}).use).toBe("12 dari 100");
    expect(words({ usedCount: 1200, quota: 5000 }).use).toBe(
      "1.200 dari 5.000"
    );
    expect(words({ quota: 0 }).use).toBe("12, tanpa batas");
  });

  test("in English too", () => {
    expect(words({}, "en")).toEqual({
      discount: "10%, up to IDR 20,000",
      minimum: "Minimum order IDR 100,000",
      use: "12 of 100"
    });
  });
});

describe("the edit button of a voucher", () => {
  test.each(["en", "id"] satisfies Locale[])(
    "has a spoken name that starts with its visible words (%s)",
    (locale) => {
      const { t } = getTranslator(locale);

      expect(t("Edit voucher {code}", { code: "HEMAT10" })).toStartWith(
        `${t("Edit")} `
      );
    }
  );
});
