/**
 * The commerce admin scripts read their translated text from the screen's
 * `#commerce-screen-text` element (`src/lib/ui/commerce-screen-text-client.ts`).
 * A missing key would show an empty message, which no type check sees, so both
 * sides are compared here. Source text only.
 */
import { describe, expect, test } from "bun:test";
import { readFileSync } from "node:fs";

import { listFilesRecursive } from "../scripts/lib/repo-files";
import { astroScripts } from "../scripts/lib/single-flight-scan";

const SCREENS = listFilesRecursive("src/pages/admin", {
  extensions: [".astro"]
}).filter((file) =>
  readFileSync(file, "utf8").includes("commerce-screen-text-client")
);

const datasetKey = (attribute: string): string =>
  attribute
    .replace(/^data-/, "")
    .replace(/-([a-z])/g, (_, letter: string) => letter.toUpperCase());

describe("commerce screen text", () => {
  test("the scan finds the screens that use it", () => {
    expect(SCREENS.length).toBeGreaterThan(15);
  });

  test.each(SCREENS)("%s renders exactly the keys its script reads", (file) => {
    const source = readFileSync(file, "utf8");
    const element =
      source.match(/<div\s+id="commerce-screen-text"[\s\S]*?\n\s*\/>/)?.[0] ??
      "";
    const rendered = [...element.matchAll(/(data-msg-[\w-]+)=\{\s*t\(/g)].map(
      (match) => datasetKey(match[1]!)
    );
    const read = [
      ...astroScripts(source).matchAll(/screenText\(\s*"(\w+)"\s*\)/g)
    ].map((match) => match[1]!);

    // Each script block is a module of its own: one that calls the helper
    // without importing it stops with a ReferenceError at that line.
    for (const [block] of source.matchAll(/<script\b[\s\S]*?<\/script>/g)) {
      expect(block.includes("commerce-screen-text-client")).toBe(
        block.includes("screenText(")
      );
    }

    expect(rendered.length).toBeGreaterThan(0);
    expect(new Set(rendered).size).toBe(rendered.length);
    expect([...new Set(read)].sort()).toEqual([...rendered].sort());
  });
});
