/** What the voucher form sends to the server. Pure. */
import type { Locale } from "../i18n/locales";
import type { VoucherType } from "../../modules/commerce/domain/voucher-validation";
import { typedAmount } from "./commerce-amount-field";

/** The fields as they stand in the form. */
export type VoucherFormValues = {
  code: string;
  name: string;
  type: VoucherType;
  value: string;
  minOrder: string;
  maxDiscount: string;
  quota: string;
  isPublic: boolean;
  /** Only a stored voucher can be switched off. */
  status?: string;
  startsAt: string | null;
  endsAt: string | null;
};

/**
 * The request body, or the names of the amounts that cannot be read. `changed`
 * names the fields to send; without it all are sent.
 */
export function voucherRequest(
  form: VoucherFormValues,
  locale: Locale,
  changed?: readonly string[]
):
  | { ok: true; body: Record<string, unknown> }
  | { ok: false; fields: string[] } {
  const all: Record<string, unknown> = {
    ...form,
    // A figure that the type does not have is hidden in the form.
    value:
      form.type === "free_shipping" ? "0.00" : typedAmount(form.value, locale),
    minOrder: typedAmount(form.minOrder, locale),
    maxDiscount:
      form.type === "percentage" ? typedAmount(form.maxDiscount, locale) : "",
    quota: Number(form.quota)
  };
  const body = Object.fromEntries(
    Object.entries(all).filter(([name]) => changed?.includes(name) ?? true)
  );

  const fields = ["value", "minOrder", "maxDiscount"].filter(
    (name) => body[name] === null
  );
  if (fields.length > 0) return { ok: false, fields };

  if (body.minOrder === "") body.minOrder = "0.00";
  if (body.maxDiscount === "") body.maxDiscount = null;

  return { ok: true, body };
}
