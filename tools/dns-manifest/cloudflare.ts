/**
 * cloudflare.ts — the Cloudflare implementation of `provider.ts` (issue #537).
 *
 * The only file in this tool that performs a network request, and it performs
 * them only through the `fetch` it is given.
 *
 * ## What it talks to
 *
 * Cloudflare's v4 API, `https://api.cloudflare.com/client/v4`, with the
 * endpoints and fields its public documentation describes:
 *
 * - `GET  /zones?name=<zone>`                      (only when the manifest has no `zoneId`)
 * - `GET  /zones/<zone id>/dns_records?page=&per_page=`
 * - `POST /zones/<zone id>/dns_records`
 * - `PATCH /zones/<zone id>/dns_records/<record id>`
 * - `DELETE /zones/<zone id>/dns_records/<record id>`
 *
 * The base URL is a constant, not an option: an option that moved it would be
 * an option that sent the bearer token somewhere else. Redirects are refused
 * for the same reason.
 *
 * ## The token
 *
 * It lives in this module's closure and goes into exactly one place, the
 * `Authorization` header. No value this provider returns and no error it
 * throws contains it; every message built from a response or a network error
 * goes through `safeForeignText` first. A token scoped to "Zone / DNS / Edit"
 * on the zones in the manifest is enough WHEN the manifest carries each zone's
 * `zoneId`; looking a zone up by name additionally needs "Zone / Zone / Read".
 *
 * ## Rate limiting and retries
 *
 * Requests are sequential and spaced at least `minIntervalMs` apart (300 ms
 * by default, under Cloudflare's published 1,200 requests per five minutes).
 * A `429` is retried for every method, honouring `Retry-After`; a `5xx` or a
 * network failure is retried for `GET` only, because a write that may have
 * been applied must not be sent twice. After `maxRetries` the error is thrown.
 * `DELETE` answering `404` is success: the record is already gone, which is
 * what was asked for.
 */
import { ProviderError, type DnsProvider, type ZoneHandle } from "./provider.ts";
import type { ProviderRecord, RecordTtl, RecordWrite } from "./records.ts";
import { createScrubber, safeForeignText } from "./secret.ts";

export const CLOUDFLARE_API_BASE = "https://api.cloudflare.com/client/v4";

/** Cloudflare's own value for "the provider chooses the TTL". */
const CLOUDFLARE_AUTO_TTL = 1;
const PAGE_SIZE = 100;
const MAX_PAGES = 200;
const MAX_RETRY_AFTER_MS = 60_000;
const PROXIABLE_TYPES = new Set(["A", "AAAA", "CNAME"]);

export type FetchLike = (url: string, init: RequestInit) => Promise<Response>;

export interface CloudflareOptions {
  token: string;
  fetch: FetchLike;
  sleep?: (ms: number) => Promise<void>;
  now?: () => number;
  minIntervalMs?: number;
  maxRetries?: number;
  timeoutMs?: number;
}

interface CloudflareEnvelope {
  success?: boolean;
  errors?: Array<{ code?: number; message?: string }>;
  result?: unknown;
  result_info?: { page?: number; total_pages?: number };
}

function ttlFromCloudflare(ttl: unknown): RecordTtl {
  return typeof ttl === "number" && ttl !== CLOUDFLARE_AUTO_TTL ? ttl : "auto";
}

function recordBody(record: RecordWrite): Record<string, unknown> {
  const body: Record<string, unknown> = {
    type: record.type,
    name: record.name,
    content: record.content,
    ttl: record.ttl === "auto" ? CLOUDFLARE_AUTO_TTL : record.ttl,
    comment: record.comment
  };
  if (PROXIABLE_TYPES.has(record.type)) body.proxied = record.proxied;
  if (record.priority !== undefined) body.priority = record.priority;
  return body;
}

export function createCloudflareProvider(options: CloudflareOptions): DnsProvider {
  const token = options.token;
  // A token with whitespace or a control character is a pasted mistake at
  // best and a header injection at worst. The message says so without it.
  if (typeof token !== "string" || token === "" || /[\s\u0000-\u001f\u007f]/.test(token)) {
    throw new ProviderError("the Cloudflare API token is empty or contains whitespace or control characters.");
  }

  const scrub = createScrubber(token);
  const sleep = options.sleep ?? ((ms: number) => new Promise<void>((resolve) => setTimeout(resolve, ms)));
  const now = options.now ?? (() => Date.now());
  const minIntervalMs = options.minIntervalMs ?? 300;
  const maxRetries = options.maxRetries ?? 3;
  const timeoutMs = options.timeoutMs ?? 20_000;
  let lastRequestAt = Number.NEGATIVE_INFINITY;

  async function throttle(): Promise<void> {
    const wait = lastRequestAt + minIntervalMs - now();
    if (wait > 0) await sleep(wait);
    lastRequestAt = now();
  }

  function retryDelay(response: Response | null, attempt: number): number {
    const header = response?.headers.get("retry-after");
    const seconds = header === null || header === undefined ? Number.NaN : Number(header);
    const delay = Number.isFinite(seconds) && seconds >= 0 ? seconds * 1000 : 1000 * 2 ** attempt;
    return Math.min(delay, MAX_RETRY_AFTER_MS);
  }

  async function request(method: string, path: string, body?: unknown): Promise<CloudflareEnvelope> {
    const label = `${method} ${path.split("?")[0]}`;
    for (let attempt = 0; ; attempt += 1) {
      await throttle();

      let response: Response;
      try {
        response = await options.fetch(`${CLOUDFLARE_API_BASE}${path}`, {
          method,
          headers: {
            Authorization: `Bearer ${token}`,
            Accept: "application/json",
            ...(body === undefined ? {} : { "Content-Type": "application/json" })
          },
          body: body === undefined ? undefined : JSON.stringify(body),
          redirect: "error",
          signal: AbortSignal.timeout(timeoutMs)
        });
      } catch (error) {
        if (method === "GET" && attempt < maxRetries) {
          await sleep(retryDelay(null, attempt));
          continue;
        }
        throw new ProviderError(`${label}: the request failed (${safeForeignText((error as Error)?.message, scrub)}).`);
      }

      const retryable = response.status === 429 || (method === "GET" && response.status >= 500);
      if (retryable && attempt < maxRetries) {
        await sleep(retryDelay(response, attempt));
        continue;
      }

      const text = await response.text().catch(() => "");
      let envelope: CloudflareEnvelope | null = null;
      try {
        const parsed: unknown = JSON.parse(text);
        if (typeof parsed === "object" && parsed !== null) envelope = parsed as CloudflareEnvelope;
      } catch {
        envelope = null;
      }

      if (method === "DELETE" && response.status === 404) return envelope ?? {};

      if (!response.ok || envelope === null || envelope.success !== true) {
        const reasons = (envelope?.errors ?? [])
          .map((entry) => `${entry?.code ?? "?"}: ${entry?.message ?? ""}`)
          .join("; ");
        const detail = reasons !== "" ? reasons : envelope === null ? "the response was not JSON" : "no error detail";
        const hint =
          response.status === 401 || response.status === 403
            ? " Check that the token is valid and has the Zone / DNS / Edit permission for this zone."
            : "";
        throw new ProviderError(`${label}: HTTP ${response.status} (${safeForeignText(detail, scrub)}).${hint}`);
      }
      return envelope;
    }
  }

  function zonePath(zone: ZoneHandle): string {
    return `/zones/${encodeURIComponent(zone.handle)}/dns_records`;
  }

  return {
    name: "cloudflare",

    async resolveZone(zone) {
      if (zone.zoneId !== undefined) return { name: zone.name, handle: zone.zoneId };
      const envelope = await request("GET", `/zones?name=${encodeURIComponent(zone.name)}&per_page=50`);
      const matches = Array.isArray(envelope.result)
        ? (envelope.result as Array<{ id?: unknown; name?: unknown }>).filter((entry) => entry?.name === zone.name)
        : [];
      if (matches.length !== 1 || typeof matches[0].id !== "string") {
        throw new ProviderError(
          `zone "${zone.name}": the token can see ${matches.length} zone(s) of that name. ` +
            `Looking a zone up by name needs the Zone / Zone / Read permission; ` +
            `or put the zone's id in the manifest as "zoneId".`
        );
      }
      return { name: zone.name, handle: matches[0].id };
    },

    async listRecords(zone) {
      const records: ProviderRecord[] = [];
      for (let page = 1; page <= MAX_PAGES; page += 1) {
        const envelope = await request("GET", `${zonePath(zone)}?page=${page}&per_page=${PAGE_SIZE}`);
        if (!Array.isArray(envelope.result)) {
          throw new ProviderError(`zone "${zone.name}": the record list was not an array.`);
        }
        for (const raw of envelope.result as Array<Record<string, unknown>>) {
          if (typeof raw?.id !== "string" || typeof raw.type !== "string" || typeof raw.name !== "string") {
            throw new ProviderError(`zone "${zone.name}": a record in the list has no id, type or name.`);
          }
          const record: ProviderRecord = {
            id: raw.id,
            type: raw.type,
            name: raw.name,
            content: typeof raw.content === "string" ? raw.content : "",
            ttl: ttlFromCloudflare(raw.ttl),
            proxied: raw.proxied === true,
            comment: typeof raw.comment === "string" ? raw.comment : ""
          };
          if (typeof raw.priority === "number") record.priority = raw.priority;
          records.push(record);
        }
        const totalPages = envelope.result_info?.total_pages;
        // Without a page count, a short page is the last one; a full one is not.
        const last = typeof totalPages === "number" ? page >= totalPages : envelope.result.length < PAGE_SIZE;
        if (last) return records;
      }
      throw new ProviderError(`zone "${zone.name}": more than ${MAX_PAGES} pages of records; refusing to plan on a partial list.`);
    },

    async createRecord(zone, record) {
      await request("POST", zonePath(zone), recordBody(record));
    },

    async updateRecord(zone, id, record) {
      await request("PATCH", `${zonePath(zone)}/${encodeURIComponent(id)}`, recordBody(record));
    },

    async deleteRecord(zone, id) {
      await request("DELETE", `${zonePath(zone)}/${encodeURIComponent(id)}`);
    }
  };
}
