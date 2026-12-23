/**
 * What a page says when the store did not hand over the order or the conversation it asked for (issue #695).
 *
 * A page has one neutral sentence for "not found", so that a wrong code and somebody else's order read alike. It is
 * the answer to a refused lookup only: a store that was asked too often, or did not answer, has said nothing about
 * the order.
 */
import { TokoApiError } from "./toko-permintaan";

/** These carry a sentence for the shopper; every other message is the API's own English. */
const WORDED = new Set(["RATE_LIMITED", "NETWORK_ERROR", "INVALID_RESPONSE"]);

export function loadFailureText(error: unknown, notFound: string): string {
  if (error instanceof TokoApiError) {
    if (WORDED.has(error.code)) return error.message;
    if (error.status < 500) return notFound;
  }
  return "Terjadi gangguan. Coba lagi.";
}
