/**
 * A moment that a store screen's script prints (issue #647): the store's clock
 * and the language of the page, whatever the browser is set to.
 */
import { afterEach, describe, expect, test } from "bun:test";

import { formatDateTime } from "../src/lib/i18n/format";
import { storeTime } from "../src/lib/ui/commerce-time-client";

const browser = globalThis as { document?: unknown };
const before = browser.document;
const pageIn = (lang: string): void => {
  browser.document = { documentElement: { lang } };
};

afterEach(() => {
  browser.document = before;
});

describe("a time that a store screen's script prints", () => {
  test("is the store's, so 18:30 UTC is half past one the next day", () => {
    pageIn("en");
    expect(storeTime("2026-12-23T18:30:00.000Z")).toMatch(
      /^24 Dec 2026.*01:30/
    );
  });

  test.each(["en", "id"] as const)(
    "reads in %s as the server writes it",
    (lang) => {
      pageIn(lang);
      const value = "2026-08-01T05:06:00.000Z";
      expect(storeTime(value)).toBe(
        formatDateTime(lang, value, "Asia/Jakarta")
      );
    }
  );

  test("falls back to English on a page without a known language", () => {
    pageIn("");
    expect(storeTime("2026-08-01T05:06:00.000Z")).toMatch(/^1 Aug 2026/);
  });

  test("prints a dash for something that is no time", () => {
    pageIn("en");
    expect(storeTime("soon")).toBe("—");
  });
});
