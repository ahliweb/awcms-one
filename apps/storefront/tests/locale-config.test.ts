/**
 * `SITE_LOCALE` resolution (issue #634, ADR-0064 D1) and the alias each locale
 * build points `@i18n/catalog` at.
 */
import { describe, expect, test } from "bun:test";
import { existsSync } from "node:fs";
import { join } from "node:path";
import { CATALOG_ALIAS, localeAliases } from "../integrations/locale.mjs";
import { DEFAULT_SITE_LOCALE, SITE_LOCALES, isSiteLocale, resolveSiteLocale } from "../src/config/locale";

const STOREFRONT_ROOT = new URL("../", import.meta.url).pathname;

describe("resolveSiteLocale", () => {
  test("the locales are id and en, and id is the default", () => {
    expect([...SITE_LOCALES]).toEqual(["id", "en"]);
    expect(DEFAULT_SITE_LOCALE).toBe("id");
  });

  test("unset or blank is the default", () => {
    expect(resolveSiteLocale(undefined)).toBe("id");
    expect(resolveSiteLocale("")).toBe("id");
    expect(resolveSiteLocale("  ")).toBe("id");
  });

  test("a known locale is itself", () => {
    expect(resolveSiteLocale("id")).toBe("id");
    expect(resolveSiteLocale(" en ")).toBe("en");
  });

  test("an unknown value throws and names the variable", () => {
    for (const value of ["fr", "EN", "en-US", "id_ID", "__proto__"]) {
      expect(() => resolveSiteLocale(value)).toThrow("SITE_LOCALE");
      expect(isSiteLocale(value)).toBe(false);
    }
  });
});

describe("localeAliases", () => {
  test("each locale points the alias at its own catalogue, which exists", () => {
    for (const locale of SITE_LOCALES) {
      expect(localeAliases(locale)).toEqual({ [CATALOG_ALIAS]: `src/i18n/${locale}/index.ts` });
      expect(existsSync(join(STOREFRONT_ROOT, localeAliases(locale)[CATALOG_ALIAS]!))).toBe(true);
    }
  });
});
