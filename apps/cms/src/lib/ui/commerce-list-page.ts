/**
 * What all store lists have in common: what the address asks for, and the props
 * of the core's toolbar, pager and empty table (ADR-0149). A list is ordered
 * newest first and has no other order. Pure.
 *
 * An address can be edited by anyone, so a value that no filter offers and a
 * position that cannot be read count as none.
 */
import type { Translator } from "../i18n";
import {
  DATA_PAGE_SIZES,
  DEFAULT_DATA_PAGE_SIZE,
  buildActiveFilterChips,
  buildClearFiltersHref,
  buildDataPageHref,
  hasActiveFilters,
  parseDataPageQuery,
  type DataPageChange,
  type DataPageSpec
} from "./admin-data-page";
import {
  decodeDirectionalCursor,
  sanitizeSearchTerm,
  type DirectionalCursor
} from "../../modules/_shared/keyset-search";

type Filter = {
  label: string;
  /** The choice that does not narrow the list, "All statuses". */
  allLabel: string;
  /** What each value of the filter is called, in the order of the list. */
  options: Readonly<Record<string, string>>;
};

/** The chosen value of each filter, `null` when it does not narrow the list. */
type Chosen<Filters extends Record<string, Filter>> = {
  [Name in keyof Filters]: Extract<
    keyof Filters[Name]["options"],
    string
  > | null;
};

/** One page of rows, as the list functions give it. */
type Page = {
  items: readonly unknown[];
  nextCursor: string | null;
  prevCursor: string | null;
};

export function createListPage<Filters extends Record<string, Filter>>({
  path,
  params,
  t,
  idPrefix,
  searchName,
  searchHint,
  filters
}: {
  path: string;
  params: URLSearchParams;
  t: Translator["t"];
  /** Makes the ids of the toolbar's controls. */
  idPrefix: string;
  /** What a screen reader calls the search, "Search vouchers". */
  searchName: string;
  /** What the search looks at, "Code or name". */
  searchHint: string;
  filters: Filters;
}) {
  const names = Object.keys(filters);
  const spec: DataPageSpec = {
    filterKeys: names,
    sortKeys: ["created"],
    defaultSort: "created",
    defaultDir: "desc"
  };
  const asked = parseDataPageQuery(params, spec);
  const query = {
    ...asked,
    filters: Object.fromEntries(
      Object.entries(asked.filters).filter(([name, value]) =>
        Object.hasOwn(filters[name]!.options, value)
      )
    )
  };
  const href = (change: DataPageChange) =>
    buildDataPageHref(path, spec, query, change);
  const clearHref = buildClearFiltersHref(path, spec, query);
  // A search starts again at the first row and keeps the chosen number of rows.
  const keptLimit: Record<string, string> =
    query.limit === DEFAULT_DATA_PAGE_SIZE
      ? {}
      : { limit: String(query.limit) };

  const cursor: DirectionalCursor | null =
    query.cursor === null ? null : decodeDirectionalCursor(query.cursor);
  const request = {
    q: sanitizeSearchTerm(query.q),
    limit: query.limit,
    cursor,
    ...(Object.fromEntries(
      names.map((name) => [name, query.filters[name] ?? null])
    ) as Chosen<Filters>)
  };

  return {
    /** What the list function gets. */
    request,

    toolbar: {
      action: path,
      idPrefix,
      landmarkLabel: searchName,
      searchLabel: t("Search"),
      searchPlaceholder: searchHint,
      q: query.q,
      filters: Object.entries(filters).map(([name, filter]) => ({
        name,
        label: filter.label,
        value: query.filters[name] ?? "",
        allLabel: filter.allLabel,
        options: Object.entries(filter.options).map(([value, label]) => ({
          value,
          label
        }))
      })),
      preserve: keptLimit,
      chips: buildActiveFilterChips(path, spec, query, (name, value) =>
        name === "q"
          ? t("Search: {value}", { value })
          : `${filters[name]!.label}: ${filters[name]!.options[value]}`
      ),
      clearHref,
      submitLabel: t("Apply"),
      clearLabel: t("Clear filters"),
      chipsLabel: t("Active filters"),
      removeLabel: (label: string) => t("Remove filter: {label}", { label })
    },

    /** For the table without rows. */
    empty: { filtered: hasActiveFilters(query), query: query.q, clearHref },

    pager: (page: Page) => ({
      prevHref:
        page.prevCursor === null ? null : href({ cursor: page.prevCursor }),
      nextHref:
        page.nextCursor === null ? null : href({ cursor: page.nextCursor }),
      shown: page.items.length,
      limit: query.limit,
      sizes: DATA_PAGE_SIZES.map((value) => ({
        value,
        href: href({ limit: value })
      }))
    }),

    /**
     * Where to go when the rows behind a position are gone (the last row of the
     * last page was deleted), or `null`.
     */
    startAgainHref: (page: Page): string | null =>
      cursor !== null && page.items.length === 0 ? href({}) : null
  };
}
