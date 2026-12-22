/**
 * The build output canary on planted files (issue #639): no build needed.
 * `profil-build-smoke.test.ts` runs the same scan on every profile's real
 * `dist/`, clean and with the stub token planted in a built client script.
 *
 * The planted address and number are assembled at run time, so this file
 * holds no personal-data-shaped literal for `audit:data-pribadi` to find.
 */
import { afterEach, describe, expect, test } from "bun:test";
import { mkdirSync, mkdtempSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { dirname, join } from "node:path";

import { allowListedPublicValues, assertCleanBuildOutput, privateFixtureValues, scanBuildOutput } from "./build-canary";

const TOKEN = ["planted", "build", "token"].join("-");
const EMAIL = ["someone", "a-real-domain.co"].join("@");
const PHONE = ["0812", "3450", "6789"].join("");

const dirs: string[] = [];

function dist(files: Record<string, string>): string {
  const root = mkdtempSync(join(tmpdir(), "build-canary-"));
  dirs.push(root);
  for (const [path, content] of Object.entries(files)) {
    mkdirSync(dirname(join(root, path)), { recursive: true });
    writeFileSync(join(root, path), content);
  }
  return root;
}

afterEach(() => {
  for (const dir of dirs.splice(0)) rmSync(dir, { recursive: true, force: true });
});

describe("build canary", () => {
  test("the stub token in a client script or in the server bundle is a finding, with path and line", () => {
    const root = dist({
      "client/_astro/a.js": `const a = 1;\nfetch("/x", { headers: { authorization: "${TOKEN}" } });`,
      "server/entry.mjs": `// ${TOKEN}`,
      "client/index.html": "<p>clean</p>"
    });

    expect(scanBuildOutput(root, { AWCMS_API_TOKEN: TOKEN }).sort((a, b) => a.path.localeCompare(b.path))).toEqual([
      { path: "client/_astro/a.js", line: 2, category: "build-secret:AWCMS_API_TOKEN" },
      { path: "server/entry.mjs", line: 1, category: "build-secret:AWCMS_API_TOKEN" }
    ]);
  });

  test("personal data in the published output is a finding; the unpublished server bundle is not judged", () => {
    const root = dist({
      "client/a.html": `<a href="mailto:${EMAIL}">x</a>\n<p>${PHONE}</p>`,
      "server/entry.mjs": `// ${EMAIL}`
    });

    expect(scanBuildOutput(root, {})).toEqual([
      { path: "client/a.html", line: 1, category: "email" },
      { path: "client/a.html", line: 2, category: "mobile-phone" }
    ]);
  });

  test("only the exact values the gate's allow-list accepts are excused, in any prefix form", () => {
    // Injected, so the case does not depend on which contact a derived
    // repository publishes.
    const emails = new Set([["store", "a-real-domain.co"].join("@")]);
    const phones = new Set([["62813", "3450", "9876"].join("")]);

    const root = dist({
      "client/a.html": `${[...emails].join(" ")}\n${[...phones].join(" ")} ${[...phones].map((p) => p.replace(/^62/, "0")).join(" ")}\n${EMAIL}`
    });

    expect(scanBuildOutput(root, {}, { emails, phones })).toEqual([{ path: "client/a.html", line: 3, category: "email" }]);
  });

  test("the gate's allow-list can be read for the values it accepts", () => {
    expect(() => allowListedPublicValues()).not.toThrow();
  });

  test("the stub customer's e-mail address in the published output is a finding", () => {
    const [customer] = privateFixtureValues();
    const root = dist({ "client/a.js": `const who = "${customer}";`, "server/entry.mjs": `// ${customer}` });

    expect(scanBuildOutput(root, {})).toEqual([
      { path: "client/a.js", line: 1, category: "private-fixture:customer-email" }
    ]);
  });

  test("the failure message never carries the value", () => {
    const root = dist({ "client/a.js": `${TOKEN} ${EMAIL} ${PHONE}` });
    let message = "";
    try {
      assertCleanBuildOutput(root, { AWCMS_API_TOKEN: TOKEN });
    } catch (error) {
      message = (error as Error).message;
    }

    expect(message).toContain("client/a.js:1 [build-secret:AWCMS_API_TOKEN]");
    for (const value of [TOKEN, EMAIL, PHONE]) expect(message).not.toContain(value);
  });

  test("an empty secret is refused instead of being silently searched for", () => {
    expect(() => scanBuildOutput(dist({ "client/a.js": "" }), { AWCMS_API_TOKEN: "" })).toThrow("is empty");
  });
});
