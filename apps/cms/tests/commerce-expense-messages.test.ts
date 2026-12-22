/**
 * What the expenses screen says when the API refuses. The script of the page
 * cannot translate, so each sentence is a `data-msg-*` attribute and the script
 * picks one by error code.
 *
 * Pure: reads the page as text.
 */
import { readFileSync } from "node:fs";
import path from "node:path";

import { describe, expect, test } from "bun:test";

import { EXPENSE_MESSAGE_KEYS } from "../src/lib/ui/commerce-expense-messages";

const PAGE = readFileSync(
  path.resolve(import.meta.dir, "../src/pages/admin/commerce-expenses.astro"),
  "utf8"
);

const attributeOf = (key: string): string =>
  `data-${key.replace(/[A-Z]/g, (letter) => `-${letter.toLowerCase()}`)}`;

describe("messages of the expenses screen", () => {
  test("a receipt that the server cannot hand out is not explained as 'try again'", () => {
    // 409 until the file is moved to the private bucket, 502 without that bucket.
    expect(EXPENSE_MESSAGE_KEYS.EXPENSE_RECEIPT_UNAVAILABLE).toBe(
      "msgReceiptUnavailable"
    );
    expect(EXPENSE_MESSAGE_KEYS.PROVIDER_ERROR).toBe("msgReceiptUnavailable");
  });

  test("the page renders every sentence that a code can pick", () => {
    expect(
      Object.values(EXPENSE_MESSAGE_KEYS).filter(
        (key) => !PAGE.includes(`${attributeOf(key)}={`)
      )
    ).toEqual([]);
  });
});
