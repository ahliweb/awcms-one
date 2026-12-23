/**
 * The one way this module sends a request to Midtrans, RajaOngkir, Fonnte or the
 * Meta WhatsApp Cloud API (Issue #719): through the core's guard for outgoing
 * requests, as the core's own clients for e-mail, WhatsApp and push do.
 *
 * The addresses are deployment settings, never request data, so the guard is
 * here for what a plain `fetch` does with the ANSWER. It follows a redirect, and
 * a 307 or 308 sends the customer's data to wherever the redirect points. A
 * time limit around it ends only the wait for the headers: the body has no
 * limit and the connection stays open.
 *
 * `withTimeout` stays around the guard because the guard's own limit does not
 * cover the name lookup that comes before the connection. When such a lookup
 * answers after the limit, no request is sent any more.
 */
import { ssrfSafeFetch } from "../../../lib/auth/ssrf-guard";
import { withTimeout } from "../../../lib/integration/timeout";

/** Far above any answer of these services; it bounds the memory a broken one can take. */
const MAX_ANSWER_BYTES = 1024 * 1024;

export type ProviderRequest = {
  method?: "GET" | "POST";
  headers: Record<string, string>;
  body?: string;
};

export type ProviderCallSettings = {
  timeoutMs: number;
  /** Where the guard reads `AUTH_SSO_ALLOW_INSECURE_HOSTS`. Default: `process.env`. */
  env?: NodeJS.ProcessEnv;
};

/**
 * Returns the answer, whatever its status, with the body already read. Throws
 * when there is none that can be used; the service may still have acted on the
 * request. The error text names no address, because it ends up in logs and in
 * the WhatsApp queue.
 */
export async function callProvider(
  label: string,
  url: string,
  request: ProviderRequest,
  { timeoutMs, env }: ProviderCallSettings
): Promise<Response> {
  const result = await withTimeout(
    ssrfSafeFetch(url, {
      ...request,
      timeoutMs,
      maxResponseBytes: MAX_ANSWER_BYTES,
      maxRedirects: 0,
      env
    }),
    timeoutMs,
    label
  );

  if (!result.ok) {
    throw new Error(
      `No usable answer to "${label}" within ${timeoutMs} ms: ${result.reason}.`
    );
  }

  return result.response;
}
