/**
 * One English word can need two Indonesian ones (Issue #647). A catalog holds
 * one translation per text and all screens share it, so a word that means
 * something else in the store needs a context or a clearer English text.
 * Without one, the core's inventory screen called a stock change "Kembalian":
 * the money a cashier gives back.
 */
import { describe, expect, test } from "bun:test";
import { Glob } from "bun";
import { readFileSync } from "node:fs";
import path from "node:path";

import { getTranslator } from "../src/lib/i18n";
import { createCommerceLabels } from "../src/lib/ui/commerce-admin-labels";

const SRC = path.join(import.meta.dir, "..", "src");
const { t, tx } = getTranslator("id");
const inEnglish = getTranslator("en").t;

/** Every plain `t("…")` of the store's screens, with the file it is in. */
const storeTexts = [...new Glob("**/*.{astro,ts}").scanSync(SRC)]
  .filter((file) => /commerce/i.test(file) && !file.includes("i18n/"))
  .flatMap((file) =>
    [
      ...readFileSync(path.join(SRC, file), "utf8").matchAll(
        /(?<![\w.])t\(\s*"((?:[^"\\]|\\.)*)"/g
      )
    ].map(([, text]) => ({ file, text: text! }))
  );

describe("one English word, two meanings", () => {
  test("the core's screens keep the core's words", () => {
    expect(
      ["Change", "Receipt", "Lines", "Line"].map((word) => t(word))
    ).toEqual(["Perubahan", "Penerimaan", "Baris", "Baris"]);
  });

  test("the store's screens say what the store means", () => {
    expect({
      moneyGivenBack: tx("commerce", "Change"),
      changeAShortcut: tx("action", "Change"),
      cashRegister: tx("commerce", "Register"),
      suspendAnAffiliate: tx("action", "Suspend"),
      receipt: t("Sales receipt"),
      linesOfAnOrder: t("Order lines")
    }).toEqual({
      moneyGivenBack: "Kembalian",
      changeAShortcut: "Ubah",
      cashRegister: "Register",
      suspendAnAffiliate: "Tangguhkan",
      receipt: "Struk",
      linesOfAnOrder: "Baris pesanan"
    });
  });

  test("no store screen uses a word whose only translation is the core's", () => {
    const core = ["Change", "Receipt", "Register", "Suspend", "To"];
    expect(storeTexts.length).toBeGreaterThan(1_000);
    expect(storeTexts.filter(({ text }) => core.includes(text))).toEqual([]);
  });
});

describe("the store's screens in English", () => {
  test("hold no Indonesian word", () => {
    const indonesian =
      /\b(anda|atau|baru|belum|cari|cek|dan|dari|dengan|fitur|gagal|hapus|harga|pada|pesanan|simpan|tidak|toko|ubah|untuk|yang)\b/i;
    expect(
      storeTexts.filter(({ text }) => indonesian.test(inEnglish(text)))
    ).toEqual([]);
  });

  test("call a voucher of a set amount what it is", () => {
    const label = (translate: typeof t) =>
      createCommerceLabels(translate).voucherType.nominal;
    expect([label(inEnglish), label(t)]).toEqual(["Fixed amount", "Nominal"]);
  });
});
