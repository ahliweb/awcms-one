/**
 * The check for a row that MAY name an image: a popup, a testimonial, a
 * product's size chart, a variant and the store settings (Issue #722). A slider
 * and a gallery image always name one and have their own check.
 *
 * Nothing else does this. The settings are one JSON document without a foreign
 * key. For the rows, PostgreSQL looks for the image as the owner of the table,
 * past row level security, so a key on `id` finds an image of another tenant
 * too; sql/1080's key refuses that one, but as a database error and not as an
 * answer that names the field.
 */
import { isMediaReferenceSafeForTenant } from "../../media-library/application/media-reference-safety";

export class StoreImageReferenceInvalidError extends Error {
  constructor(readonly field: string) {
    super(
      `${field} does not reference a live, verified media object in this tenant.`
    );
    this.name = "StoreImageReferenceInvalidError";
  }
}

/**
 * Call it before the write. `current` is the image the row already has (letter
 * case does not matter): it is not checked again, so a text can still be edited
 * after its image was deleted.
 *
 * @throws {StoreImageReferenceInvalidError} the store cannot show `next`.
 */
export async function assertStoreImageReference(
  tx: Bun.SQL,
  tenantId: string,
  field: string,
  next: string | null | undefined,
  current: string | null = null
): Promise<void> {
  if (next === undefined || next === null) return;
  if (next.toLowerCase() === current?.toLowerCase()) return;

  if (!(await isMediaReferenceSafeForTenant(tx, tenantId, next))) {
    throw new StoreImageReferenceInvalidError(field);
  }
}
