/**
 * Every commerce limit that counts a client by its address takes the key from
 * the core's `rateLimitKeyForIp`, so an IPv6 client is counted by its network
 * here as it is there. `commerce-rate-limits.integration.test.ts` shows the
 * effect on a real route; this test reads the source of all of them.
 */
import { describe, expect, test } from "bun:test";
import { readFileSync } from "node:fs";
import path from "node:path";

const ROOT = path.resolve(import.meta.dir, "..");
const DIRECTORIES = ["src/modules/commerce", "src/pages/api/v1/commerce"];

const sources = DIRECTORIES.flatMap((directory) =>
  [
    ...new Bun.Glob("**/*.ts").scanSync({ cwd: path.join(ROOT, directory) })
  ].map((file) => ({
    file: `${directory}/${file}`,
    text: readFileSync(path.join(ROOT, directory, file), "utf8")
  }))
);

/** Every `${...}` of a file that puts a client address into a string. */
const addressesInStrings = sources.flatMap(({ file, text }) =>
  [
    ...text.matchAll(
      /\$\{((?:rateLimitKeyForIp\()?(?:clientIp|resolveClientIp\()[^}]*)\}/g
    )
  ].map(([, expression]) => ({ file, expression: expression! }))
);

describe("commerce limits by address", () => {
  test("no string holds a client address that rateLimitKeyForIp did not shape", () => {
    expect(addressesInStrings.length).toBeGreaterThan(35);
    expect(
      addressesInStrings.filter(
        ({ expression }) => !expression.startsWith("rateLimitKeyForIp(")
      )
    ).toEqual([]);
  });
});
