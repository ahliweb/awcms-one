/**
 * The feature switches of `/admin/commerce-settings` (issue #678).
 *
 * A switch is an invisible checkbox over a painted track. Its only name is the
 * label bound to it, and the only sign of "on" that is not a color is the position
 * of the knob. The screen once had neither: the text sat in a plain `<span>`, so a
 * screen reader announced twenty nameless checkboxes, and the shared stylesheet
 * looked for the knob beside the track although it is inside it.
 *
 * Pure: reads the page and its stylesheet, no database and no browser.
 */
import { readFileSync } from "node:fs";
import path from "node:path";

import { describe, expect, test } from "bun:test";

import { getTranslator } from "../src/lib/i18n";
import { DEFAULT_COMMERCE_FEATURES } from "../src/modules/commerce/domain/commerce-features";

const ROOT = path.resolve(import.meta.dir, "..");
const read = (file: string) =>
  readFileSync(path.join(ROOT, file), "utf8").replace(/\s+/g, " ");

const page = read("src/pages/admin/commerce-settings.astro");
const styles = read("src/styles/admin-screens.css");
const row = page.slice(
  page.indexOf("FEATURE_TOGGLES.map("),
  page.indexOf("</form>", page.indexOf("FEATURE_TOGGLES.map("))
);
const list = page.slice(
  page.indexOf("const FEATURE_TOGGLES = ["),
  page.indexOf("] as const;", page.indexOf("const FEATURE_TOGGLES = ["))
);

describe("/admin/commerce-settings feature switches", () => {
  test("the visible text is the label of its own checkbox", () => {
    expect(row).toContain("id={`feature-${toggle.key}`}");
    expect(row).toContain(
      "<label for={`feature-${toggle.key}`}>{t(toggle.label)}</label>"
    );
  });

  test("the painted part is not a second, empty label", () => {
    expect(row).toContain('<span class="admin-toggle">');
    expect(row).not.toContain('<label class="admin-toggle">');
  });

  test("a click on the painted part reaches the checkbox under it", () => {
    expect(styles).toContain(
      ".admin-feature-toggle-row .admin-toggle-track { pointer-events: none; }"
    );
  });

  test("an active switch moves its knob, so the state does not rest on color alone", () => {
    expect(styles).toContain(
      ".admin-feature-toggle-row input:checked ~ .admin-toggle-track .admin-toggle-thumb { transform: translateX(18px); }"
    );
  });

  test("the knob keeps a color of its own in high-contrast modes", () => {
    expect(styles).toContain(
      "@media (forced-colors: active) { .admin-feature-toggle-row .admin-toggle-thumb { background: ButtonText; } }"
    );
  });

  test("every commerce feature has exactly one switch", () => {
    const keys = [...list.matchAll(/key: "(\w+)"/g)].map((match) => match[1]!);

    expect(keys.toSorted()).toEqual(
      Object.keys(DEFAULT_COMMERCE_FEATURES).toSorted()
    );
  });

  test("every switch has a name in Indonesian too", () => {
    const translator = getTranslator("id");
    const labels = [...list.matchAll(/label: "([^"]+)"/g)].map(
      (match) => match[1]!
    );

    expect(labels).toHaveLength(Object.keys(DEFAULT_COMMERCE_FEATURES).length);
    expect(labels.filter((label) => translator.t(label) === label)).toEqual([]);
  });
});
