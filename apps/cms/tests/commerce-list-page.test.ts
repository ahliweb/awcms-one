/**
 * What the address of a store list asks for, and what its toolbar, its pager
 * and its empty table show. Pure.
 */
import { describe, expect, test } from "bun:test";

import { getTranslator } from "../src/lib/i18n";
import { createListPage } from "../src/lib/ui/commerce-list-page";
import { encodeKeysetCursor } from "../src/modules/_shared/keyset-pagination";
import { withDirection } from "../src/modules/_shared/keyset-search";

const ID = "00000000-0000-4000-8000-000000000001";
const NEWER = withDirection(
  "before",
  encodeKeysetCursor("2026-12-25T01:00:00.000001+00:00", ID)
);
const OLDER = encodeKeysetCursor("2026-12-24T01:00:00.000001+00:00", ID);

const list = (search: string) =>
  createListPage({
    path: "/admin/things",
    params: new URLSearchParams(search),
    t: getTranslator("id").t,
    idPrefix: "things",
    searchName: "Cari barang",
    searchHint: "Kode atau nama",
    filters: {
      kind: {
        label: "Tipe",
        allLabel: "Semua tipe",
        options: { small: "Kecil", large: "Besar" }
      },
      state: {
        label: "Status",
        allLabel: "Semua status",
        options: { active: "Aktif", ended: "Berakhir" }
      }
    }
  });

describe("createListPage", () => {
  test("a plain address asks for the first 25 rows, not narrowed", () => {
    const plain = list("");
    expect(plain.request).toEqual({
      q: null,
      limit: 25,
      cursor: null,
      kind: null,
      state: null
    });
    expect(plain.empty).toEqual({
      filtered: false,
      query: "",
      clearHref: "/admin/things"
    });
    expect(plain.toolbar.preserve).toEqual({});
    expect(plain.toolbar.chips).toEqual([]);
    expect(plain.toolbar.filters.map(({ value }) => value)).toEqual(["", ""]);
  });

  test("a search, a filter, a page size and a position are read together", () => {
    const narrow = list(`q=+kopi+&state=ended&limit=50&cursor=${NEWER}`);
    expect(narrow.request).toEqual({
      q: "kopi",
      limit: 50,
      cursor: {
        direction: "before",
        cursor: { createdAt: "2026-12-25T01:00:00.000001+00:00", id: ID }
      },
      kind: null,
      state: "ended"
    });
    expect(narrow.empty).toEqual({
      filtered: true,
      query: "kopi",
      clearHref: "/admin/things?limit=50"
    });
    expect(narrow.toolbar).toMatchObject({
      action: "/admin/things",
      landmarkLabel: "Cari barang",
      searchPlaceholder: "Kode atau nama",
      q: "kopi",
      preserve: { limit: "50" },
      filters: [
        {
          name: "kind",
          value: "",
          options: [
            { value: "small", label: "Kecil" },
            { value: "large", label: "Besar" }
          ]
        },
        { name: "state", value: "ended" }
      ]
    });
    expect(narrow.toolbar.chips).toEqual([
      {
        id: "q",
        label: "Cari: kopi",
        removeHref: "/admin/things?state=ended&limit=50"
      },
      {
        id: "state",
        label: "Status: Berakhir",
        removeHref: "/admin/things?q=kopi&limit=50"
      }
    ]);
  });

  test("a value that no filter offers and a broken position count as none", () => {
    const odd = list("state=exploded&cursor=%00nonsense&limit=7");
    expect(odd.request).toEqual({
      q: null,
      limit: 25,
      cursor: null,
      kind: null,
      state: null
    });
    expect(odd.empty.filtered).toBe(false);
    expect(odd.toolbar.chips).toEqual([]);
  });

  test("the pager keeps the search and the filter, a page size starts again", () => {
    const pager = list("q=kopi&state=ended").pager({
      items: ["one", "two"],
      nextCursor: OLDER,
      prevCursor: null
    });
    expect(pager).toEqual({
      prevHref: null,
      nextHref: `/admin/things?q=kopi&state=ended&cursor=${OLDER}`,
      shown: 2,
      limit: 25,
      sizes: [
        { value: 10, href: "/admin/things?q=kopi&state=ended&limit=10" },
        { value: 25, href: "/admin/things?q=kopi&state=ended" },
        { value: 50, href: "/admin/things?q=kopi&state=ended&limit=50" }
      ]
    });
  });

  test("a position behind the last row leads to the start of the list", () => {
    const page = { items: [], nextCursor: null, prevCursor: null };
    expect(list(`q=kopi&cursor=${OLDER}`).startAgainHref(page)).toBe(
      "/admin/things?q=kopi"
    );
    expect(list("q=kopi").startAgainHref(page)).toBeNull();
    expect(
      list(`cursor=${OLDER}`).startAgainHref({ ...page, items: ["one"] })
    ).toBeNull();
  });
});
