/**
 * Which `Idempotency-Key` a commerce admin screen sends (issue #699).
 *
 * A key drawn inside a click handler is new on every click, so a click after a
 * lost answer saves the work twice. The screens therefore send through
 * `commerceSend`, which keeps the key until the request has succeeded. The few
 * sources that set the header themselves are listed here with their reason.
 *
 * Pure: reads the client scripts, no database and no browser.
 */
import { existsSync, readFileSync } from "node:fs";
import path from "node:path";

import { describe, expect, test } from "bun:test";

import { listFilesRecursive } from "../scripts/lib/repo-files";
import { astroScripts } from "../scripts/lib/single-flight-scan";
import { stripComments } from "../scripts/lib/source-text";

const ROOT = path.resolve(import.meta.dir, "..");
const COMMERCE =
  /(?:^|\/)(?:commerce[^/]*|front-desk[^/]*|Commerce[^/]*)(?:\/|\.)/;

const OWN_KEY: Record<string, string> = {
  "src/lib/ui/commerce-send-client.ts": "the sender itself",
  "src/lib/ui/commerce-catalog-import-client.ts": "one key per reviewed file",
  "src/lib/ui/commerce-products-bulk-client.ts":
    "one key per product and run; the two routes do not read it",
  "src/pages/admin/commerce-pos.astro":
    "one key per cart: a cart changed after a lost answer is refused, not sold twice",
  "src/pages/admin/commerce-customers.astro":
    "a data export is not stored, so the server cannot give it back a second time",
  "src/pages/admin/commerce-reports.astro":
    "a second press asks for a new report file"
};

const scripts = ["src/pages/admin", "src/components", "src/lib/ui"]
  .flatMap((dir) =>
    listFilesRecursive(path.join(ROOT, dir), {
      extensions: [".astro", ".ts"],
      excludeSuffixes: [".d.ts"],
      relativeTo: ROOT
    })
  )
  .map((file) => file.split(path.sep).join("/"))
  .filter((file) => COMMERCE.test(file))
  .sort()
  .map((file) => {
    const text = readFileSync(path.join(ROOT, file), "utf8");
    return {
      file,
      code: stripComments(file.endsWith(".astro") ? astroScripts(text) : text)
    };
  });

const having = (pattern: RegExp): string[] =>
  scripts.filter(({ code }) => pattern.test(code)).map(({ file }) => file);

/** `file` and the components and client modules it is built from. */
function reach(file: string, seen = new Set<string>()): Set<string> {
  if (seen.has(file)) return seen;
  seen.add(file);
  const text = readFileSync(path.join(ROOT, file), "utf8");
  for (const [, specifier] of text.matchAll(/\bfrom\s+"(\.[^"]+)"/g)) {
    const target = path.posix.join(path.posix.dirname(file), specifier!);
    const next = target.endsWith(".astro") ? target : `${target}.ts`;
    if (
      /^src\/(?:components|lib\/ui)\//.test(next) &&
      existsSync(path.join(ROOT, next))
    ) {
      reach(next, seen);
    }
  }
  return seen;
}

describe("the Idempotency-Key of the commerce admin screens", () => {
  test("the scan sees the screens and their client modules", () => {
    expect(scripts.length).toBeGreaterThan(45);
    expect(having(/\bcommerceSend\b/).length).toBeGreaterThan(12);
  });

  test("no screen draws a key with crypto.randomUUID, which a plain-http address does not have", () => {
    expect(having(/\brandomUUID\b/)).toEqual([]);
  });

  test("only the listed sources draw a key and set the header themselves", () => {
    const listed = Object.keys(OWN_KEY).sort();
    expect(having(/["']Idempotency-Key["']/i)).toEqual(listed);
    expect(having(/\b(?:newKey|createIdempotencyKeySource)\b/)).toEqual(listed);
  });

  test("every page that sends can ask whether a late press is a new request", () => {
    const sending = scripts
      .map(({ file }) => file)
      .filter(
        (file) =>
          file.startsWith("src/pages/admin/") &&
          reach(file).has("src/lib/ui/commerce-send-client.ts")
      );
    expect(sending.length).toBeGreaterThan(12);
    expect(
      sending.filter(
        (page) => !reach(page).has("src/components/CommerceConfirmDialog.astro")
      )
    ).toEqual([]);
  });
});
