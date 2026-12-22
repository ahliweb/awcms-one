/**
 * The worker's fallback text is replaced exactly, or the build fails
 * (issue #634, ADR-0064 D4).
 */
import { describe, expect, test } from "bun:test";
import { readFileSync } from "node:fs";
import { push as en } from "../src/i18n/en";
import { push as id } from "../src/i18n/id";
import { localizeWorkerFallback } from "../src/push/localize-worker";

const SOURCE = readFileSync(new URL("../src/push/pekerja/sw-notifikasi.js", import.meta.url), "utf8");

describe("localizeWorkerFallback", () => {
  test("replaces the two literals of the real worker and nothing else", () => {
    const result = localizeWorkerFallback(SOURCE, id.workerFallback, en.workerFallback);
    expect(result).toContain(`var FALLBACK_TITLE = ${JSON.stringify(en.workerFallback.title)};`);
    expect(result).toContain(`var FALLBACK_BODY = ${JSON.stringify(en.workerFallback.body)};`);
    expect(localizeWorkerFallback(result, en.workerFallback, id.workerFallback)).toBe(SOURCE);
  });

  test("fails when a literal is missing or appears twice", () => {
    const from = { title: "A", body: "B" };
    const to = { title: "C", body: "D" };
    expect(() => localizeWorkerFallback('x = "B";', from, to)).toThrow("exactly once; found 0");
    expect(() => localizeWorkerFallback('x = "A"; y = "A"; z = "B";', from, to)).toThrow("exactly once; found 2");
  });
});
