/**
 * Which old rows of a `commerce` table the retention job may delete. The engine
 * refuses a `generic` descriptor that does not say it (upstream `awcms`
 * ADR-0037, addendum of 27 December 2026). Nearly every table here has one of
 * two shapes, so their statements are built here. Pure data.
 */
import type { LifecyclePurgeableRows } from "../../_shared/module-contract";

/** The cursor is `deleted_at`: a row that is in use has none and never matches. */
export function softDeletedRows(
  ...stateColumns: readonly string[]
): LifecyclePurgeableRows {
  return {
    rows: "all",
    stateColumns: ["deleted_at", ...stateColumns],
    reason:
      "The cursor is the soft delete. A row in use has no `deleted_at`, so it is never old."
  };
}

/** Every row records something that is over by the time it is old. */
export function pastRows(
  reason: string,
  ...stateColumns: readonly string[]
): LifecyclePurgeableRows {
  return stateColumns.length > 0
    ? { rows: "all", stateColumns, reason }
    : { rows: "all", reason };
}
