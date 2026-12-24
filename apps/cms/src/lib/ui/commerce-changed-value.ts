/**
 * The number of an edit form's field, or `undefined` when the person left it
 * as the page showed it. `JSON.stringify` drops `undefined`, so the field is
 * then absent from the request and the server keeps what it has.
 *
 * For a number that also changes without this form, such as a stock count: the
 * page may be minutes old, and sending its number back would undo every sale
 * made since it was opened.
 */
export function changedNumber(
  input: Pick<HTMLInputElement, "value" | "defaultValue">
): number | undefined {
  return input.value === input.defaultValue
    ? undefined
    : Number(input.value || "0");
}
