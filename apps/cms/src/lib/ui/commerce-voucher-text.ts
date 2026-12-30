/** What the voucher list says about one voucher, in the reader's language. Pure. */
import {
  formatCurrency,
  formatNumber,
  type Locale,
  type Translator
} from "../i18n";
import type { VoucherRecord } from "../../modules/commerce/application/voucher-directory";

export function voucherText(
  voucher: Pick<
    VoucherRecord,
    "type" | "value" | "maxDiscount" | "minOrder" | "quota" | "usedCount"
  >,
  locale: Locale,
  t: Translator["t"]
): { discount: string; minimum: string; use: string } {
  const money = (amount: string) =>
    formatCurrency(locale, amount, "IDR", { maximumFractionDigits: 0 });

  const discount = () => {
    if (voucher.type === "free_shipping") return t("Free shipping");
    if (voucher.type === "nominal") return money(voucher.value);

    const value = formatNumber(locale, Number(voucher.value));

    return voucher.maxDiscount === null
      ? t("{value}%, no upper limit", { value })
      : t("{value}%, up to {amount}", {
          value,
          amount: money(voucher.maxDiscount)
        });
  };

  return {
    discount: discount(),
    minimum:
      Number(voucher.minOrder) > 0
        ? t("Minimum order {amount}", { amount: money(voucher.minOrder) })
        : t("No minimum order"),
    use:
      voucher.quota === 0
        ? t("{count}, unlimited", {
            count: formatNumber(locale, voucher.usedCount)
          })
        : t("{used} of {quota}", {
            used: formatNumber(locale, voucher.usedCount),
            quota: formatNumber(locale, voucher.quota)
          })
  };
}
