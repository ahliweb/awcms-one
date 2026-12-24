/** `src/lib/ui/commerce-row-edit.ts`: what an edit row shows and what it sends. */
import { afterEach, describe, expect, test } from "bun:test";

import {
  changedChoice,
  changedFields,
  changedInstant,
  changedText
} from "../src/lib/ui/commerce-row-edit";

const zoneOfTheRun = process.env.TZ ?? "UTC";

afterEach(() => {
  process.env.TZ = zoneOfTheRun;
});

describe("changedInstant - a moment is sent only when the person changed it", () => {
  test("a field as the page showed it is not sent, so the seconds survive", () => {
    expect(
      changedInstant({
        value: "2026-01-05T10:00",
        defaultValue: "2026-01-05T10:00"
      })
    ).toBeUndefined();
  });

  test("a changed field is sent as the moment on the person's clock", () => {
    process.env.TZ = "Asia/Jakarta";
    expect(
      changedInstant({
        value: "2026-01-05T18:15",
        defaultValue: "2026-01-05T17:30"
      })
    ).toBe("2026-01-05T11:15:00.000Z");
  });

  test("an emptied field is sent as it is, so that the server refuses it", () => {
    expect(
      changedInstant({ value: "", defaultValue: "2026-01-05T17:30" })
    ).toBe("");
  });
});

describe("changedText - a text is sent only when the person changed it", () => {
  test("a field as the page showed it is not sent", () => {
    expect(
      changedText({ value: "10.00", defaultValue: "10.00" })
    ).toBeUndefined();
  });

  test("a changed field is sent without the spaces around it, also when it is empty", () => {
    expect(changedText({ value: " Payday ", defaultValue: "Sale" })).toBe(
      "Payday"
    );
    expect(changedText({ value: "  ", defaultValue: "Sale" })).toBe("");
  });
});

describe("changedChoice - a choice is sent only when the person changed it", () => {
  const choice = (stored: number, chosen: number) => {
    const values = ["", "coffee", "tea"];

    return {
      selectedIndex: chosen,
      value: values[chosen]!,
      options: values.map((_, index) => ({ defaultSelected: index === stored }))
    };
  };

  test("the stored choice is not sent", () => {
    expect(changedChoice(choice(1, 1))).toBeUndefined();
  });

  test("another choice is sent, also when it is the empty one", () => {
    expect(changedChoice(choice(1, 2))).toBe("tea");
    expect(changedChoice(choice(1, 0))).toBe("");
  });

  test("a page without a stored choice shows its first one; that is no change", () => {
    expect(changedChoice(choice(-1, 0))).toBeUndefined();
    expect(changedChoice(choice(-1, 2))).toBe("tea");
  });
});

describe("changedFields - what a row sends", () => {
  test("only the changed fields are sent, also an emptied one", () => {
    expect(
      changedFields({ name: "Payday", slug: undefined, categoryId: null })
    ).toEqual({ name: "Payday", categoryId: null });
  });

  test("a row in which nobody changed anything sends nothing", () => {
    expect(changedFields({ name: undefined, slug: undefined })).toBeNull();
  });

  test("a field that the page does not have is not a change", () => {
    expect(
      changedFields({
        name: changedText(null),
        startsAt: changedInstant(null),
        status: changedChoice(null)
      })
    ).toBeNull();
  });
});
