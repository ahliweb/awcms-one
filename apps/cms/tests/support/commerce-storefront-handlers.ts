/**
 * The handlers under `storefront/` of the commerce API, and for each of them a
 * request that passes its form checks (issue #695). The list comes from the
 * route files, so a new route takes part in the tests by itself.
 */
import path from "node:path";

import type { APIRoute } from "astro";

import { listFilesRecursive } from "../../scripts/lib/repo-files";
import { generateDocumentLinkToken } from "../../src/modules/commerce/domain/document-delivery";

const ROUTES = path.resolve(
  import.meta.dir,
  "../../src/pages/api/v1/commerce/storefront"
);
const METHODS = ["GET", "POST", "PUT", "PATCH", "DELETE"] as const;

export const STOREFRONT_URL = "https://cms.example/api/v1/commerce/storefront";
export const KEY = "0123456789abcdef0123456789abcdef";
export const PHONE = "081200000000";
const ID = "00000000-0000-4000-8000-000000000001";

export type StorefrontHandler = { name: string; method: string; run: APIRoute };

export type StorefrontCall = {
  origin?: string | null;
  /** `null` names no type, as a browser does for a body of bytes. */
  contentType?: string | null;
  /** Left out, a route of a signed-in shopper gets a bearer; `null` sends none. */
  authorization?: string | null;
  key?: string;
  query?: string;
  body?: unknown;
  address?: string;
  params?: Record<string, string>;
};

export async function loadStorefrontHandlers(): Promise<StorefrontHandler[]> {
  const handlers: StorefrontHandler[] = [];
  for (const file of listFilesRecursive(ROUTES, {
    extensions: [".ts"],
    relativeTo: ROUTES
  })) {
    const route = (await import(path.join(ROUTES, file))) as Record<
      string,
      APIRoute | undefined
    >;
    for (const method of METHODS) {
      const run = route[method];
      if (run) handlers.push({ name: `${method} ${file}`, method, run });
    }
  }
  return handlers;
}

const isForSignedIn = (name: string): boolean =>
  name.includes(" account/") && !name.includes(" account/otp/");

/** Sends what the shop's own page would send, unless `call` says otherwise. */
export async function callStorefront(
  { name, method, run }: StorefrontHandler,
  call: StorefrontCall = {}
): Promise<Response> {
  const {
    origin = null,
    contentType = "application/json",
    authorization = isForSignedIn(name) ? "Bearer cs_test" : null,
    key,
    query = "",
    body = {},
    address = "192.0.2.1",
    params
  } = call;
  const hasBody = method !== "GET" && method !== "DELETE";
  const headers = new Headers();
  if (origin !== null) headers.set("origin", origin);
  if (authorization !== null) headers.set("authorization", authorization);
  if (key !== undefined) headers.set("idempotency-key", key);
  if (hasBody && contentType !== null) headers.set("content-type", contentType);
  const url = new URL(STOREFRONT_URL + query);
  const request = new Request(url, {
    method,
    headers,
    // Bytes, because `Request` names a type of its own for a string.
    ...(hasBody && { body: new TextEncoder().encode(JSON.stringify(body)) })
  });

  return run({
    request,
    url,
    clientAddress: address,
    params: { orderCode: "X", productId: "x", token: "x", id: "x", ...params },
    locals: {},
    cookies: { get: () => undefined }
  } as unknown as Parameters<APIRoute>[0]);
}

const inDays = (days: number): string =>
  new Date(Date.now() + days * 86_400_000).toISOString().slice(0, 10);
const guest = { name: "A", phone: PHONE };
const payment = { method: "manual_bank" };
const shipping = { method: "self_pickup" };
const lines = [{ productId: ID, quantity: 1 }];

/** What a handler needs besides an empty request to get past its form checks. */
const WELL_FORMED: Record<string, StorefrontCall> = {
  "POST cart/quote.ts": { body: { lines, shipping } },
  "POST orders/index.ts": {
    body: { idempotencyKey: KEY, customer: guest, shipping, lines, payment }
  },
  "GET orders/[orderCode]/index.ts": { query: `?phone=${PHONE}` },
  "POST orders/[orderCode]/cancel.ts": { body: { phone: PHONE } },
  "POST orders/[orderCode]/payment-confirmations.ts": {
    body: { phone: PHONE, method: "manual_qris", amount: "10000.00" }
  },
  "POST orders/[orderCode]/payment-gateway/sessions.ts": {
    body: { phone: PHONE }
  },
  "POST reviews/index.ts": {
    body: {
      orderCode: "X",
      phone: PHONE,
      productId: ID,
      rating: 5,
      body: "Good"
    }
  },
  "GET booking/availability.ts": {
    query: `?offeringId=${ID}&resourceId=${ID}&checkInDate=${inDays(3)}&checkOutDate=${inDays(5)}`
  },
  "GET booking/quote.ts": { query: `?offeringId=${ID}` },
  "POST booking/reservations/index.ts": {
    key: KEY,
    body: {
      offeringId: ID,
      resourceId: ID,
      startsAt: "2030-01-01T09:00:00Z",
      partySize: 1,
      guest,
      payment
    }
  },
  "GET booking/reservations/[orderCode].ts": { query: `?phone=${PHONE}` },
  "GET booking/reservations/[orderCode]/cancellation-quote.ts": {
    query: `?phone=${PHONE}`
  },
  "POST booking/reservations/[orderCode]/cancel.ts": {
    key: KEY,
    body: { acknowledgedRefund: "0.00", phone: PHONE }
  },
  "GET document-links/[token].ts": {
    params: { token: generateDocumentLinkToken() }
  },
  "POST account/privacy/erasure.ts": { key: KEY, body: { code: "123456" } }
};

/** A request that `handler` answers only after it has looked up the shop. */
export const wellFormed = ({ name }: StorefrontHandler): StorefrontCall =>
  WELL_FORMED[name] ?? {};
