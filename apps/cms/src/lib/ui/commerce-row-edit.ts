/**
 * What an edit row of a store screen shows and what it sends.
 *
 * A row saves all its fields together, but a field cannot always hold the whole
 * stored value: a date-and-time field has no seconds, a choice may be missing
 * from its list. Sending every field back therefore changes rows that nobody
 * edited. So a row sends only the fields that the person changed; the others
 * are absent from the request (`JSON.stringify` drops `undefined`) and the
 * server keeps what it has.
 */

type TextField = Pick<HTMLInputElement, "value" | "defaultValue">;

type ChoiceField = Pick<HTMLSelectElement, "value" | "selectedIndex"> & {
  readonly options: ArrayLike<Pick<HTMLOptionElement, "defaultSelected">>;
};

type InstantField = {
  readonly dataset: { readonly instant?: string };
  defaultValue: string;
};

/**
 * A moment as the text of a `datetime-local` field: on the clock of the
 * person's own time zone, which is also how the browser reads the field back.
 */
export function localDateTimeValue(instant: string): string {
  const moment = new Date(instant);

  if (Number.isNaN(moment.getTime())) return "";

  const onLocalClock = moment.getTime() - moment.getTimezoneOffset() * 60_000;

  return new Date(onLocalClock).toISOString().slice(0, 16);
}

/**
 * Shows the moments that the server rendered as `data-instant`. The server
 * cannot do this itself: it does not know the person's time zone.
 */
export function showStoredInstants(fields: Iterable<InstantField>): void {
  for (const field of fields) {
    field.defaultValue = localDateTimeValue(field.dataset.instant ?? "");
  }
}

/** The moment to send, or `undefined`. An emptied field is sent as it is, so that the server refuses it. */
export function changedInstant(field: TextField | null): string | undefined {
  if (!field || field.value === field.defaultValue) return undefined;

  const moment = new Date(field.value);

  return Number.isNaN(moment.getTime()) ? field.value : moment.toISOString();
}

/** The text to send, or `undefined`. */
export function changedText(field: TextField | null): string | undefined {
  if (!field || field.value === field.defaultValue) return undefined;

  return field.value.trim();
}

/** The choice to send, or `undefined`. A list without a stored choice shows its first entry; that is no change. */
export function changedChoice(field: ChoiceField | null): string | undefined {
  if (!field) return undefined;

  const stored = Array.from(field.options).findIndex(
    (option) => option.defaultSelected
  );

  return field.selectedIndex === Math.max(stored, 0) ? undefined : field.value;
}

/** The changed fields of a row, or `null` when the person changed nothing. */
export function changedFields(
  fields: Record<string, unknown>
): Record<string, unknown> | null {
  const changed = Object.entries(fields).filter(
    ([, value]) => value !== undefined
  );

  return changed.length > 0 ? Object.fromEntries(changed) : null;
}
