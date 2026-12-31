import { describe, expect, test } from "bun:test";

import { amountToType, typedAmount } from "../src/lib/ui/commerce-amount-field";

describe("an amount in a form, written the way the reader writes it", () => {
  test.each([
    ["20000.00", "20.000", "20,000"],
    ["2500.50", "2.500,5", "2,500.5"],
    ["10.00", "10", "10"],
    ["0.00", "0", "0"],
    ["999999999999.99", "999.999.999.999,99", "999,999,999,999.99"]
  ])("%s is shown as %s and as %s, and read back", (stored, id, en) => {
    expect(amountToType(stored, "id")).toBe(id);
    expect(amountToType(stored, "en")).toBe(en);

    expect(Number(typedAmount(id, "id"))).toBe(Number(stored));
    expect(Number(typedAmount(en, "en"))).toBe(Number(stored));
  });

  test("no amount is an empty field", () => {
    expect(amountToType(null, "id")).toBe("");
    expect(typedAmount("  ", "id")).toBe("");
  });

  test.each([
    ["20000", "20000"],
    ["Rp 20.000", "20000"],
    ["Rp20.000", "20000"],
    [" 1.250.000 ", "1250000"],
    ["12,5", "12.5"],
    ["12,50", "12.50"]
  ])("%s is read as %s", (typed, amount) => {
    expect(typedAmount(typed, "id")).toBe(amount);
  });

  // The point is the separator of thousands in one language and of decimals in
  // the other, so a doubtful amount is refused instead of guessed.
  test.each([
    ["20000.00", "id"],
    ["20.00", "id"],
    ["1.25.000", "id"],
    ["12,345", "id"],
    ["20.000", "en"],
    ["-5", "id"],
    ["1e5", "id"],
    ["dua puluh ribu", "id"],
    ["1234567890123", "id"]
  ] as const)("%s in %s is not read at all", (typed, locale) => {
    expect(typedAmount(typed, locale)).toBeNull();
  });
});
