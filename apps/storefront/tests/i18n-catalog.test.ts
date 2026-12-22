/**
 * The typed text catalogue (issue #634, ADR-0064 D2): every locale has the keys
 * of `id` at every depth, the same function parameter counts and no empty text.
 */
import { describe, expect, test } from "bun:test";
import * as en from "../src/i18n/en";
import * as id from "../src/i18n/id";

type Leaf = { path: string; value: unknown };

/** Every leaf under `value`, keyed by its dotted path. */
function leaves(value: unknown, path = ""): Leaf[] {
  if (typeof value !== "object" || value === null) return [{ path, value }];
  return Object.entries(value)
    .sort(([a], [b]) => a.localeCompare(b))
    .flatMap(([key, child]) => leaves(child, path ? `${path}.${key}` : key));
}

const CATALOGS = { id: { ...id }, en: { ...en } };
const source = leaves(CATALOGS.id);

describe("the catalogues", () => {
  test("have exactly the same keys at every depth, with the same kinds of value", () => {
    const shape = (entries: Leaf[]) => entries.map((leaf) => `${leaf.path}:${typeof leaf.value}`);
    expect(shape(leaves(CATALOGS.en))).toEqual(shape(source));
  });

  test("their interpolating functions take the same number of parameters", () => {
    const arity = (entries: Leaf[]) =>
      entries.flatMap((leaf) => (typeof leaf.value === "function" ? [`${leaf.path}/${leaf.value.length}`] : []));
    expect(arity(source).length).toBeGreaterThan(5);
    expect(arity(leaves(CATALOGS.en))).toEqual(arity(source));
  });

  test("hold no empty text, also in what a function returns", () => {
    for (const [name, catalog] of Object.entries(CATALOGS)) {
      for (const leaf of leaves(catalog)) {
        const value =
          typeof leaf.value === "function" ? (leaf.value as (...args: unknown[]) => unknown)(2, 2) : leaf.value;
        const texts = Array.isArray(value) ? value : [value];
        expect(texts.length).toBeGreaterThan(0);
        for (const text of texts) {
          expect(`${name} ${leaf.path}:${typeof text === "string" && text.trim() !== ""}`).toBe(
            `${name} ${leaf.path}:true`
          );
        }
      }
    }
  });

  test("carry the decided locale, tags and shell language", () => {
    expect(id.locale).toBe("id");
    expect(id.tags).toEqual({ html: "id", intl: "id-ID", og: "id_ID" });
    expect(en.locale).toBe("en");
    expect(en.tags).toEqual({ html: "en", intl: "en-ID", og: "en_US" });
    expect(id.shellLang).toBe("id");
    expect(en.shellLang).toBe("id");
  });

  test("each language has its own consent version", () => {
    expect(id.push.consent.version).toBe("draft-2026-10");
    expect(en.push.consent.version).toBe("draft-2026-12");
  });
});
