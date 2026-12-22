/**
 * Every form control of the commerce admin has an accessible name.
 *
 * Forty-eight controls on ten screens once had none: the inline fields of a table
 * row carried no label at all, and the edit forms printed a `<label>` that was not
 * bound to its field. A screen reader read them as "edit text" or "combo box".
 *
 * Pure: reads the pages and the shared components, no database and no browser.
 */
import { describe, expect, test } from "bun:test";
import path from "node:path";

import { formControls, literalAriaLabels } from "./support/astro-controls";

const ROOT = path.resolve(import.meta.dir, "..");
const FILES = [
  "src/pages/admin/commerce*.astro",
  "src/pages/admin/commerce*/**/*.astro",
  "src/components/Commerce*.astro"
]
  .flatMap((pattern) => [...new Bun.Glob(pattern).scanSync({ cwd: ROOT })])
  .sort();

/**
 * Controls that a script names, because the text depends on the row or on the
 * button that opened the dialog. Each is listed by an attribute as written.
 */
const TENDER_ROW = ["type", "amount", "reference", "code"].map(
  (field) => `data-field="${field}"`
);
const NAMED_BY_SCRIPT: Record<string, string[]> = {
  // `addTenderLine` and `renderCart` of the page's own script.
  "src/pages/admin/commerce-pos.astro": [
    ...TENDER_ROW,
    'class="pos-qty-input"'
  ],
  // `addRow` of `front-desk-island.ts`.
  "src/components/CommerceFrontDesk.astro": TENDER_ROW,
  // `openDialog` of `commerce-confirm-dialog-client.ts` fills the bound label.
  "src/components/CommerceConfirmDialog.astro": ["id={noteInputId}"]
};

const read = (file: string) => Bun.file(path.join(ROOT, file)).text();

describe("commerce admin form controls", () => {
  test("each control has a label or an aria-label", async () => {
    const unnamed: string[] = [];
    let total = 0;

    for (const file of FILES) {
      const controls = await formControls(await read(file));
      const expected = [...(NAMED_BY_SCRIPT[file] ?? [])];
      total += controls.length;

      for (const { line, tag, source } of controls.filter((c) => !c.named)) {
        const index = expected.findIndex((text) => source.includes(text));
        if (index >= 0) expected.splice(index, 1);
        else unnamed.push(`${file}:${line} <${tag} ${source}>`);
      }

      // An entry that covers nothing is stale.
      expect([file, expected]).toEqual([file, []]);
    }

    expect(total).toBeGreaterThan(300);
    expect(unnamed).toEqual([]);
  });

  test("an aria-label comes from the catalog, not from words typed into the page", async () => {
    const literal: string[] = [];

    for (const file of FILES) {
      for (const label of await literalAriaLabels(await read(file)))
        literal.push(`${file}:${label}`);
    }

    expect(literal).toEqual([]);
  });
});

describe("formControls", () => {
  const unnamed = async (source: string) =>
    (await formControls(source))
      .filter(({ named }) => !named)
      .map(({ tag }) => tag);

  test("accepts a bound label, a wrapping label with text and an aria-label", async () => {
    expect(
      await unnamed(`
        <label for="a">{t("Name")}</label><input id="a" />
        <label for={\`x-\${row.id}\`}>{t("Name")}</label><input id={\`x-\${row.id}\`} />
        <label><input type="checkbox" />{" "}{t("Featured")}</label>
        <label><span>{t("Kind")}</span><select><option>{t("One")}</option></select></label>
        <input aria-label={t("Name")} />
        <input type="hidden" name="id" />
      `)
    ).toEqual([]);
  });

  test("refuses a label that is unbound, empty, or bound to another id", async () => {
    expect(
      await unnamed(`<label>{t("Name")}</label><input name="name" />`)
    ).toEqual(["input"]);
    expect(
      await unnamed(`<label for="b">{t("Name")}</label><input id="a" />`)
    ).toEqual(["input"]);
    expect(
      await unnamed(`<label for="a">{" "}</label><textarea id="a"></textarea>`)
    ).toEqual(["textarea"]);
    expect(
      await unnamed(`<label><input type="checkbox" /><span></span></label>`)
    ).toEqual(["input"]);
  });

  test("does not take the options of a wrapped select for its label", async () => {
    expect(
      await unnamed(
        `<label><select><option>{t("One")}</option></select></label>`
      )
    ).toEqual(["select"]);
    expect(
      await unnamed(
        `<label>{open && <select><option>{t("One")}</option></select>}</label>`
      )
    ).toEqual(["select"]);
  });

  test("does not take a placeholder or a data attribute for a name", async () => {
    expect(
      await unnamed(
        `<input placeholder={t("Name")} data-aria-label="x" data-id="a" />`
      )
    ).toEqual(["input"]);
  });

  test("reads markup inside expressions, and skips strings, scripts and comments", async () => {
    const source = `---
const html = "<input />";
---
{/* <select> in a comment */}
{rows.map((row) => {
  // the <select> below is the real one
  return row.a > 1 && <select data-x={\`\${"}"}\`}></select>;
})}
<!-- <input /> -->
<script>const s = "<textarea>";</script>`;

    expect(await formControls(source)).toEqual([
      expect.objectContaining({ line: 7, tag: "select", named: false })
    ]);
  });
});

describe("literalAriaLabels", () => {
  test("finds typed words, and accepts a catalog text with punctuation", async () => {
    expect(
      await literalAriaLabels(`<nav aria-label="Main menu"></nav>
<input aria-label={\`Name for \${sale.slug}\`} />
<input aria-label={\`\${t("Name")}: \${sale.slug}\`} />
<input aria-label={t("Name")} />`)
    ).toEqual(['1: "Main menu"', "2: {`Name for ${sale.slug}`}"]);
  });
});
