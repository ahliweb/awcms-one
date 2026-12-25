/**
 * The ids in the body of a request. PostgreSQL cannot read any other text as an
 * id and ends the request with an error, so the form is checked before the
 * value goes to the database, and the refusal names the field (Issue #755).
 * Whether a record with that id exists is for the caller to find out.
 */
import type { ValidationError } from "./address-validation";
import { isUuid } from "./register";

const withoutBlanks = (value: unknown) =>
  typeof value === "string" ? value.trim() : value;

export function requiredId(
  value: unknown,
  field: string,
  errors: ValidationError[]
): string {
  const id = withoutBlanks(value);
  if (isUuid(id)) return id;
  const isMissing = id === undefined || id === null || id === "";
  errors.push({
    field,
    message: isMissing
      ? `${field} is required.`
      : `${field} must be a valid uuid.`
  });
  return "";
}

export function optionalId(
  value: unknown,
  field: string,
  errors: ValidationError[]
): string | null {
  if (value === undefined || value === null) return null;
  const id = withoutBlanks(value);
  if (isUuid(id)) return id;
  errors.push({ field, message: `${field} must be a valid uuid, or null.` });
  return null;
}
