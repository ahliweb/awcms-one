/**
 * An amount in a form field, written the way the reader writes it: the stored
 * "20000.00" is "20.000" in Indonesian and "20,000" in English.
 *
 * The same sign parts thousands in one language and decimals in the other. A
 * text that does not fit the reader's own notation is therefore refused, never
 * guessed: "20.000" is no amount in English, and "20000.00" none in Indonesian.
 */
import { LOCALE_INTL_TAG, type Locale } from "../i18n/locales";

/** What the server takes: twelve digits, and two after the point. */
const AMOUNT = /^\d{1,12}(?:\.\d{1,2})?$/;

export function amountToType(stored: string | null, locale: Locale): string {
  return stored === null
    ? ""
    : Number(stored).toLocaleString(LOCALE_INTL_TAG[locale]);
}

/** The amount to send, "" for an empty field, or `null` when it cannot be read. */
export function typedAmount(text: string, locale: Locale): string | null {
  const typed = text.trim().replace(/^rp\s*/i, "");
  if (typed === "") return "";

  const [thousands, decimals] = locale === "id" ? [".", ","] : [",", "."];
  const [whole = "", ...rest] = typed.split(decimals);
  const groups = whole.split(thousands);
  const grouped =
    groups.length === 1 ||
    (/^\d{1,3}$/.test(groups[0]!) &&
      groups.slice(1).every((group) => /^\d{3}$/.test(group)));
  const amount = [groups.join(""), ...rest].join(".");

  return grouped && AMOUNT.test(amount) ? amount : null;
}
