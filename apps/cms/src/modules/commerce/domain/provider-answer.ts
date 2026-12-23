/** One escape sequence in JSON text: a NUL character, half a surrogate pair, or any other. */
const JSON_ESCAPE = /\\(u0000|ud[89a-f][0-9a-f]{2}|.)/g;

/**
 * A payment provider's answer as the database keeps it (Issue #721), for a
 * person who looks into a payment. No code reads it back.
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
