/**
 * One page of a store list, cut from the rows that the database gave for it
 * (`limit` rows and one more, in the direction of travel). Walked over a plain
 * array that answers like the list queries do. Pure.
 */
import { describe, expect, test } from "bun:test";

import {
  decodeDirectionalCursor,
  type DirectionalCursor
} from "../src/modules/_shared/keyset-search";
import { keysetPage } from "../src/modules/commerce/domain/keyset-page";

type Row = { id: string; created_at_cursor: string };

/** Newest first. The rows 3 to 5 share one moment, so only the id orders them. */
const ROWS: Row[] = Array.from({ length: 7 }, (_, index) => ({
  id: `00000000-0000-4000-8000-00000000000${9 - index}`,
  created_at_cursor: `2026-12-25T01:00:0${
    index > 1 && index < 5 ? 5 : 9 - index
  }.000001+00:00`
}));

/** What `ORDER BY created_at, id LIMIT limit + 1` gives behind a cursor. */
function fetched(limit: number, cursor: DirectionalCursor | null): Row[] {
  if (!cursor) return ROWS.slice(0, limit + 1);
  const at = ROWS.findIndex(({ id }) => id === cursor.cursor.id);
  expect(ROWS[at]?.created_at_cursor).toBe(cursor.cursor.createdAt);
  return cursor.direction === "after"
    ? ROWS.slice(at + 1, at + 2 + limit)
    : ROWS.slice(0, at)
        .reverse()
        .slice(0, limit + 1);
}

function page(limit: number, raw: string | null) {
  const cursor = raw === null ? null : decodeDirectionalCursor(raw);
  expect(cursor === null).toBe(raw === null);
  return keysetPage(fetched(limit, cursor), limit, cursor);
}

const ids = (rows: Row[]): string[] => rows.map(({ id }) => id);

describe("keysetPage", () => {
  test("walks to the end and back and shows every row once in each direction", () => {
    const forward = [page(3, null)];
    while (forward.at(-1)!.nextCursor !== null) {
      forward.push(page(3, forward.at(-1)!.nextCursor));
    }
    expect(forward.map(({ rows }) => rows.length)).toEqual([3, 3, 1]);
    expect(forward.flatMap(({ rows }) => ids(rows))).toEqual(ids(ROWS));
    expect(forward[0]!.prevCursor).toBeNull();

    const back = [forward.at(-1)!];
    while (back.at(-1)!.prevCursor !== null) {
      back.push(page(3, back.at(-1)!.prevCursor));
    }
    expect(back.toReversed().flatMap(({ rows }) => ids(rows))).toEqual(
      ids(ROWS)
    );
  });

  test("offers no next page when the last row is on this one", () => {
    const all = page(7, null);
    expect(all.rows).toHaveLength(7);
    expect([all.prevCursor, all.nextCursor]).toEqual([null, null]);
  });

  test("a page without rows offers no way on", () => {
    expect(keysetPage([], 3, null)).toEqual({
      rows: [],
      prevCursor: null,
      nextCursor: null
    });
  });
});
