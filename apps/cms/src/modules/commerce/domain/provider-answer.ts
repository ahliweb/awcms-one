/** One escape sequence in JSON text: a NUL character, half a surrogate pair, or any other. */
const JSON_ESCAPE = /\\(u0000|ud[89a-f][0-9a-f]{2}|.)/g;

/**
 * A payment provider's answer as the database keeps it (Issue #721), for a
 * person who looks into a payment. {@link readStoredAnswer} reads it back.
 *
 * `jsonb` refuses a NUL character and half a surrogate pair. The payment must
 * not fail because of the copy of its notice, so U+FFFD takes their place.
 *
 * Bind the result as it is (`${value}::jsonb`): `Bun.SQL` encodes it, and a text
 * from `JSON.stringify` would be stored as one JSON string.
 */
export function storableProviderAnswer(answer: unknown): unknown {
  return JSON.parse(
    JSON.stringify(answer ?? null).replace(
      JSON_ESCAPE,
      (escape, kind: string) => (kind.length > 1 ? "\ufffd" : escape)
    )
  );
}

/**
 * The provider's answer that a session row keeps (`raw_status`), as the answer
 * it was. A row from before Issue #721 holds it as the text of a JSON document; a
 * text that is no JSON reads as `null`.
 */
export function readStoredAnswer(stored: unknown): unknown {
  if (typeof stored !== "string") return stored;
  try {
    return JSON.parse(stored);
  } catch {
    return null;
  }
}
