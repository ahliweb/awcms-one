/**
 * A moment that a store screen's script prints: the time in the store, in the
 * language of the page, written as `formatDateTime` writes it on the server.
 * `toLocaleString()` would take both from the browser.
 */
import { SALES_REPORT_TIME_ZONE } from "../../modules/commerce/domain/sales-report-deltas";
import { formatDateTime } from "../i18n/format";
import { DEFAULT_LOCALE, isSupportedLocale } from "../i18n/locales";

export function storeTime(value: string): string {
  const { lang } = document.documentElement;
  return formatDateTime(
    isSupportedLocale(lang) ? lang : DEFAULT_LOCALE,
    value,
    SALES_REPORT_TIME_ZONE
  );
}
