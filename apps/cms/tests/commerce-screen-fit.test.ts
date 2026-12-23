/**
 * What the browser measurement of the store's admin screens found (issue #647,
 * step 4) and what source text alone can hold. The other half runs in a
 * browser: `tests/e2e/admin-commerce-screens.e2e.ts`.
 */
import { describe, expect, test } from "bun:test";
import { readFileSync } from "node:fs";

import { listFilesRecursive } from "../scripts/lib/repo-files";
import { getTranslator } from "../src/lib/i18n";

const SCREENS = ["src/pages/admin", "src/components"]
  .flatMap((dir) => listFilesRecursive(dir, { extensions: [".astro"] }))
  .filter((file) => /\/commerce/i.test(file));

/** The text between each `open` and the next `close`, without either. */
const between = (source: string, open: string, close: string): string[] =>
  source
    .split(open)
    .slice(1)
    .map((rest) => rest.split(close)[0]!);

/** The `<nav>` strips that a screen offers its filters or sections with. */
const filterStrips = (source: string): string[] =>
  between(source, "<nav", "</nav>").filter((nav) =>
    /class="admin-segmented[ "]/.test(nav)
  );

describe("store admin screens", () => {
  test("the scan finds the screens and their filter strips", () => {
    expect(SCREENS.length).toBeGreaterThan(35);
    expect(
      SCREENS.flatMap((file) => filterStrips(readFileSync(file, "utf8"))).length
    ).toBeGreaterThan(9);
  });

  // Without the class a link is a plain underlined one: the selected filter
  // does not stand out, and the color is too weak on the strip in dark mode.
  test.each(SCREENS)("%s: every link in a filter strip is a tab", (file) => {
    for (const strip of filterStrips(readFileSync(file, "utf8"))) {
      const links = between(strip, "<a", "</a>");
      expect(links.length).toBeGreaterThan(0);
      for (const link of links) {
        expect(link).toContain('class="admin-segmented-option"');
      }
    }
  });

  // The stacked layout hides the table header on a phone, and a filter in it
  // would be out of sight but still in the tab order.
  test.each(SCREENS)("%s keeps no filter in a table header", (file) => {
    for (const head of between(
      readFileSync(file, "utf8"),
      "<thead>",
      "</thead>"
    )) {
      expect(head).not.toContain("<select");
    }
  });

  // `Order` alone is the sort order of the blog screens, `Open` and `Void` are
  // states. A column of links, a button and a receipt mean something else.
  test.each(SCREENS)("%s borrows no word with another meaning", (file) => {
    const source = readFileSync(file, "utf8");
    expect(source).not.toContain('t("Order")');
    expect(source).not.toContain('<th scope="col">{t("Open")}');
    expect(source).not.toContain('{t("Void")}');
  });

  // A raw one is in UTC, so an order of the evening reads as one of the
  // afternoon. Left out: an attribute value (`={...}`), which is for a script,
  // and `closedAt ? ... : ...` or `closedAt === null`, which only ask whether
  // there is one.
  test.each(SCREENS)("%s shows no raw timestamp", (file) => {
    const raw =
      /(?<!=)\{[\w.?]+(?:At|asOf|\.at)\b(?!\s*(?:\?[^?]|[!=]==))[^}]*\}/g;
    expect(readFileSync(file, "utf8").match(raw) ?? []).toEqual([]);
  });

  // The API answers in UTC, and `toLocaleString()` takes the zone and the
  // language of the browser instead of the store's and the page's.
  test.each(SCREENS)("%s lets no script print a time its own way", (file) => {
    const [, ...scripts] = readFileSync(file, "utf8").split("<script");
    for (const script of scripts) {
      expect(script).not.toMatch(/\.toLocale(?:Date|Time)?String\(/);
      expect(script).not.toMatch(/textContent = [\w.]+(?:At|asOf);/);
    }
  });

  // The server runs in UTC. `toLocaleString()` takes its zone and language, a
  // helper that returns `toISOString()` shows the raw text, and a day cut from
  // it is still yesterday until 7 in the morning in the store.
  test.each(SCREENS)("%s leaves no moment to the server's own zone", (file) => {
    const [page] = readFileSync(file, "utf8").split("<script");
    expect(page).not.toMatch(/\.to(?:ISO|Locale(?:Date|Time)?)String\(/);
  });

  test("an order is a Pesanan and voiding is Batalkan", () => {
    const { tx } = getTranslator("id");
    expect(tx("commerce", "Order")).toBe("Pesanan");
    expect(tx("action", "Void")).toBe("Batalkan");
  });
});
