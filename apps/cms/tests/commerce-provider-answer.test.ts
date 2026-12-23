/**
 * What the database keeps of a payment provider's answer (Issue #721): the
 * answer itself, except for the characters that PostgreSQL's `jsonb` refuses.
 */
import { describe, expect, test } from "bun:test";

import { storableProviderAnswer } from "../src/modules/commerce/domain/provider-answer";

describe("storableProviderAnswer", () => {
  test("an ordinary answer stays as it is", () => {
    const answer = {
      transaction_status: "partial_refund",
      fraud_status: null,
      refunds: [{ refund_chargeback_id: 1, reason: 'a "quoted" \\ path' }],
      note: "line 1\nline 2\u001f \u{1f600}"
    };
    expect(storableProviderAnswer(answer)).toEqual(answer);
  });

  test("a NUL character is replaced, in names too", () => {
    expect(storableProviderAnswer({ "na\u0000me": "a\u0000b" })).toEqual({
      "na\ufffdme": "a\ufffdb"
    });
  });

  test("half a surrogate pair is replaced", () => {
    const stored = storableProviderAnswer(["\ud83d", "\ude00x"]) as string[];
    expect(stored.map((text) => text.isWellFormed())).toEqual([true, true]);
    expect(stored).toEqual(["\ufffd", "\ufffdx"]);
  });

  test("text that only spells such an escape stays", () => {
    const answer = { note: "\\u0000 \\\\u0000 \\ud83d" };
    expect(storableProviderAnswer(answer)).toEqual(answer);
  });

  test("no answer is null", () => {
    expect(storableProviderAnswer(undefined)).toBeNull();
  });
});
