/**
 * A switch that may be left out: `undefined` and `null` give `fallback`. A value
 * of another type is refused, because read as the fallback it would be saved as
 * something the client did not send (upstream ahliweb/awcms#2396).
 */
export function validateOptionalBoolean(
  value: unknown,
  field: string,
  errors: { field: string; message: string }[],
  fallback: boolean
): boolean {
  if (value === undefined || value === null) return fallback;
  if (typeof value !== "boolean") {
    errors.push({ field, message: `${field} must be a boolean, or null.` });
    return fallback;
  }
  return value;
}
