/**
 * No package is installed below what one of its users asks for
 * (`requestsHeldBack` in `packages/gerbang/lib/lockfile.mjs`, run by
 * `bun run check:lockfile`).
 *
 * Only an entry of `overrides` does that: Bun replaces every request with it,
 * also a newer one. The security floor `"smol-toml": "^1.9.0"` kept 1.9.0 after
 * Astro had moved on to `^1.9.1`, and nothing reported it.
 */
import { describe, test } from "bun:test";
import assert from "node:assert/strict";
import { cpSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";

import { overriddenPackage, requestsHeldBack, stripTrailingCommas } from "../packages/gerbang/lib/lockfile.mjs";

/** A lockfile in which the root asks for `requests` and the named copies are installed. */
function lock({ requests = {}, copies = {}, workspaces = {}, overrides = {} }) {
  return {
    workspaces: { "": { name: "root", dependencies: requests }, ...workspaces },
    overrides,
    packages: Object.fromEntries(
      Object.entries(copies).map(([key, [version, dependencies = {}]]) => [
        key,
        [`${key.replace(/^.*\/(?=[^/]+$)/, "")}@${version}`, "", { dependencies }, "sha512-x"]
      ])
    )
  };
}

describe("requestsHeldBack", () => {
  test("names the package, its version, and who asks for which newer one", () => {
    const found = requestsHeldBack(
      lock({
        requests: { astro: "^7.0.0" },
        copies: { astro: ["7.5.2", { "smol-toml": "^1.9.1" }], "smol-toml": ["1.9.0"] },
        overrides: { "smol-toml": "^1.9.0" }
      })
    );

    assert.deepEqual(found, [{ name: "smol-toml", installed: "1.9.0", user: "astro@7.5.2", range: "^1.9.1" }]);
  });

  test("looks at the copy that the user really gets", () => {
    const copies = {
      postcss: ["8.5.35", { "source-map-js": "^1.3.0" }],
      "postcss/source-map-js": ["1.3.0"],
      "source-map-js": ["1.2.2"]
    };

    assert.deepEqual(requestsHeldBack(lock({ requests: { postcss: "^8.0.0" }, copies })), []);
  });

  test("a workspace gets its own copy before the shared one", () => {
    const workspaces = { "apps/cms": { name: "awcms", devDependencies: { typescript: "^7.1.2" } } };

    assert.deepEqual(
      requestsHeldBack(lock({ workspaces, copies: { typescript: ["6.0.3"], "awcms/typescript": ["7.1.2"] } })),
      []
    );
    assert.deepEqual(requestsHeldBack(lock({ workspaces, copies: { typescript: ["6.0.3"] } })), [
      { name: "typescript", installed: "6.0.3", user: "apps/cms", range: "^7.1.2" }
    ]);
  });

  test("a version above the request is no finding: that is what a security floor does", () => {
    const copies = { "css-select": ["5.0.0", { "css-what": "^6.1.0" }], "css-what": ["8.1.0"] };

    assert.deepEqual(requestsHeldBack(lock({ copies, overrides: { "css-what": ">=8.1.0" } })), []);
  });

  test.each([
    ["@astrojs/compiler-rs", "0.5.2", 0],
    // Bun writes an entry with a condition like this.
    ["@astrojs/compiler-rs@^0.6.0", { ".": "0.5.2" }, 0],
    ["@astrojs/compiler-rs", "^0.5.2", 1],
    ["@astrojs/compiler-rs", "0.5.x", 1],
    ["@astrojs/compiler-rs", "0", 1],
    ["@astrojs/compiler-rs", "0.5.0 - 0.5.9", 1],
    ["@astrojs/compiler-rs@^0.6.0", { ".": "0.5" }, 1]
  ])("only one exact version is a hold on purpose: %s to %p gives %i finding(s)", (key, version, expected) => {
    const copies = { astro: ["7.5.2", { "@astrojs/compiler-rs": "^0.6.0" }], "@astrojs/compiler-rs": ["0.5.2"] };

    assert.equal(requestsHeldBack(lock({ copies, overrides: { [key]: version } })).length, expected);
  });

  test.each([
    ["1.9.0", "1.9.1 || ^2.0.0", true],
    ["1.9.0", "^1.8.0 || ^2.0.0", false],
    ["1.9.0", ">=1.10 <2", true],
    ["1.9.0", "~1.10", true],
    ["1.9.0", "2", true],
    ["2.0.0-beta.1", "^2.0.0-beta.2", true],
    // No lowest version can be read here, so there is nothing to be below.
    ["1.9.0", "*", false],
    ["1.9.0", "latest", false],
    ["1.9.0", "<1.0.0", false],
    ["1.9.0", "npm:other@^2.0.0", false],
    ["1.9.0", "workspace:*", false],
    ["1.9.0", "github:owner/repo#v2", false]
  ])("%s for %s: held back is %p", (installed, range, expected) => {
    const found = requestsHeldBack(lock({ requests: { thing: range }, copies: { thing: [installed] } }));

    assert.equal(found.length > 0, expected);
  });
});

test.each([
  ["smol-toml@<1.9.0", "smol-toml"],
  ["@scope/pkg@<2.0.0", "@scope/pkg"],
  ["@scope/pkg", "@scope/pkg"],
  ["sharp", "sharp"]
])("the key %s of `overrides` is about %s", (key, name) => {
  assert.equal(overriddenPackage(key), name);
});

const REPO = join(import.meta.dirname, "..");

test("this repository's own lockfile holds nothing back", () => {
  const text = readFileSync(join(REPO, "bun.lock"), "utf8");

  assert.deepEqual(requestsHeldBack(JSON.parse(stripTrailingCommas(text))), []);
});

test("check:lockfile fails on such a lockfile and says which entry to change", () => {
  const dir = mkdtempSync(join(tmpdir(), "lockfile-held-back-"));
  const check = (copies) => {
    const requests = { astro: "^7.0.0" };
    writeFileSync(join(dir, "package.json"), JSON.stringify({ name: "root", dependencies: requests }));
    writeFileSync(join(dir, "bun.lock"), JSON.stringify({ lockfileVersion: 3, ...lock({ requests, copies }) }));

    const { exitCode, stderr } = Bun.spawnSync([process.execPath, "tools/cek-lockfile.mjs"], { cwd: dir });
    return { exitCode, stderr: stderr.toString() };
  };

  try {
    for (const file of ["tools/cek-lockfile.mjs", "packages/gerbang/lib/lockfile.mjs"]) {
      cpSync(join(REPO, file), join(dir, file));
    }
    const astro = ["7.5.2", { "smol-toml": "^1.9.1" }];
    const heldBack = check({ astro, "smol-toml": ["1.9.0"] });

    assert.equal(heldBack.exitCode, 1);
    assert.match(heldBack.stderr, /astro@7\.5\.2 asks for smol-toml \^1\.9\.1, but bun\.lock installs 1\.9\.0/);
    assert.match(heldBack.stderr, /"smol-toml@<1\.2\.3": "\^1\.2\.3"/);
    assert.deepEqual(check({ astro, "smol-toml": ["1.9.1"] }), { exitCode: 0, stderr: "" });
  } finally {
    rmSync(dir, { recursive: true });
  }
}, 30_000);
