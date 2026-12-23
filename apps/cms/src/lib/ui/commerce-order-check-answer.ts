/**
 * What the payment provider said about one order, across the reload that shows
 * what changed (issue #720). Kept in the storage of this tab and not in the
 * address: a link must not be able to say that an order is paid.
 */
export type CheckAnswer = { orderId: string; sentence: string };

const STORAGE_KEY = "awcms-one:order-check-answer";
/** One that waited longer belongs to a reload that never came, and would pass for a new answer. */
const MAX_AGE_MS = 60_000;

export function keepCheckAnswer(answer: CheckAnswer): void {
  try {
    sessionStorage.setItem(
      STORAGE_KEY,
      JSON.stringify({ ...answer, at: Date.now() })
    );
  } catch {
    /* storage unavailable: the reload still shows what changed */
  }
}

/** The kept answer, once. */
export function takeCheckAnswer(): CheckAnswer | null {
  try {
    const kept = sessionStorage.getItem(STORAGE_KEY);
    sessionStorage.removeItem(STORAGE_KEY);
    const answer = JSON.parse(kept ?? "null") as
      (CheckAnswer & { at: number }) | null;
    return answer && Date.now() - answer.at <= MAX_AGE_MS ? answer : null;
  } catch {
    return null;
  }
}
