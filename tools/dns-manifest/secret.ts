/**
 * secret.ts — keep the provider credential out of everything the tool says
 * (issue #537: "the token never appears in output, logs or error messages").
 *
 * Two layers, because one is not enough to promise it:
 *
 * 1. {@link createScrubber} replaces the LITERAL credential (and its
 *    URL-encoded form) wherever it occurs. The command layer passes every line
 *    it prints through it, so a credential that reached a message by a path
 *    nobody foresaw still does not reach the terminal.
 * 2. {@link safeForeignText} is for text the tool did not write: a provider's
 *    error body, a network error's message. It applies layer 1 and then the
 *    repository's shared pattern redactor (`packages/gerbang/lib/redact.mjs`),
 *    which masks anything shaped like `Bearer <token>` or `token=<value>` even
 *    when it is some OTHER secret, and it caps the length.
 *
 * Pure: no I/O. Importing it runs nothing.
 */
import { redactText } from "../../packages/gerbang/lib/redact.mjs";

export const REDACTED = "***REDACTED***";

const MAX_FOREIGN_TEXT_LENGTH = 300;

export type Scrubber = (text: string) => string;

/** A function that removes `secret` from any text. An empty secret scrubs nothing. */
export function createScrubber(secret: string | undefined): Scrubber {
  const needles = new Set<string>();
  if (typeof secret === "string" && secret !== "") {
    needles.add(secret);
    needles.add(encodeURIComponent(secret));
    const trimmed = secret.trim();
    if (trimmed !== "") needles.add(trimmed);
  }
  // Longest first, so a needle that contains another is replaced whole.
  const ordered = [...needles].sort((a, b) => b.length - a.length);
  return (text: string) => {
    let result = String(text);
    for (const needle of ordered) result = result.split(needle).join(REDACTED);
    return result;
  };
}

/** Text from outside the tool, made safe to print: scrubbed, pattern-redacted, one line, bounded. */
export function safeForeignText(text: unknown, scrub: Scrubber): string {
  const flat = scrub(String(text ?? "")).replace(/\s+/g, " ").trim();
  const redacted = redactText(flat);
  return redacted.length > MAX_FOREIGN_TEXT_LENGTH ? `${redacted.slice(0, MAX_FOREIGN_TEXT_LENGTH)}...` : redacted;
}
