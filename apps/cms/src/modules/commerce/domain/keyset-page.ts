/**
 * One page of a store list that is ordered by `(created_at, id)`, newest first.
 * The query asks for `limit` rows and one more in the direction of travel; the
 * extra row only says that there is another page. Pure.
 */
import { encodeKeysetCursor } from "../../_shared/keyset-pagination";
import {
  withDirection,
  type DirectionalCursor
} from "../../_shared/keyset-search";

export type KeysetPage<Row> = {
  rows: Row[];
  /** The way to the older rows, `null` on the last page. */
  nextCursor: string | null;
  /** The way to the newer rows, `null` on the first page. */
  prevCursor: string | null;
};

export function keysetPage<
  Row extends { id: string; created_at_cursor: string }
>(
  fetched: readonly Row[],
  limit: number,
  cursor: DirectionalCursor | null
): KeysetPage<Row> {
  const goingBack = cursor?.direction === "before";
  const more = fetched.length > limit;
  const kept = fetched.slice(0, limit);
  const rows = goingBack ? kept.reverse() : kept;
  const first = rows[0];
  const last = rows.at(-1);
  // Behind us lies the page that the cursor came from.
  const older = goingBack || more;
  const newer = goingBack ? more : cursor !== null;

  return {
    rows,
    nextCursor:
      older && last
        ? encodeKeysetCursor(last.created_at_cursor, last.id)
        : null,
    prevCursor:
      newer && first
        ? withDirection(
            "before",
            encodeKeysetCursor(first.created_at_cursor, first.id)
          )
        : null
  };
}
