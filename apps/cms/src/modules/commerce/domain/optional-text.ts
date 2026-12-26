/**
 * Trims a caller-supplied optional text field and normalises an
 * empty/whitespace-only string to `null` — an empty string and "not set" are
 * the same intent, and storing `""` would just mean a second way to be
 * absent. `undefined` (field omitted) is left alone by the CALLER, not this
 * helper: create defaults it, update leaves it out of the patch.
 */
export function normalizeOptionalText(value: unknown): string | null {
  if (typeof value !== "string") return null;
  const trimmed = value.trim();
  return trimmed.length > 0 ? trimmed : null;
}

/**
 * A text that may be `null`/absent. A value of another type is refused: read as
 * "no text", it would empty the stored one.
 */
export function validateOptionalText(
  value: unknown,
  field: string,
  errors: { field: string; message: string }[]
): string | null | undefined {
  if (value === undefined) return undefined;
  if (value !== null && typeof value !== "string") {
    errors.push({ field, message: `${field} must be a string or null.` });
    return undefined;
  }
  return normalizeOptionalText(value);
}
