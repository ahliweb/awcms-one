/** `src/lib/ui/commerce-changed-value.ts`: which numbers an edit form sends. */
import { describe, expect, test } from "bun:test";

import { changedNumber } from "../src/lib/ui/commerce-changed-value";

describe("changedNumber - a number is sent only when the person changed it", () => {
  test("a value as the page showed it is not sent", () => {
    expect(changedNumber({ value: "7", defaultValue: "7" })).toBeUndefined();
    expect(
      JSON.stringify({
        name: "Mug",
        stock: changedNumber({ value: "7", defaultValue: "7" })
      })
    ).toBe('{"name":"Mug"}');
  });

  test("a changed value is sent, also when it is zero", () => {
    expect(changedNumber({ value: "12", defaultValue: "7" })).toBe(12);
    expect(changedNumber({ value: "0", defaultValue: "7" })).toBe(0);
  });

  test("an emptied field means zero", () => {
    expect(changedNumber({ value: "", defaultValue: "7" })).toBe(0);
  });
});
