/**
 * The provider's answer that a session row keeps (`raw_status`), as the answer
 * it was. A row may hold it as a JSON document or as the text of one; a text that
 * is no JSON reads as `null`. Pure - no I/O.
 */
export function readStoredAnswer(stored: unknown): unknown {
  if (typeof stored !== "string") return stored;
  try {
    return JSON.parse(stored);
  } catch {
    return null;
  }
}
