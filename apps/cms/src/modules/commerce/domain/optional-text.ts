/**
 * Optional free text in a request body, shared by the validators that must tell
 * "no text" from a value of the wrong type.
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
