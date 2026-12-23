/**
 * Cross-origin policy for the anonymous storefront commerce endpoints
 * (Issue #29), copied from `newsletter/domain/newsletter-cors.ts` almost
 * verbatim — the storefront-endpoints contract states plainly that this
 * family follows "the same cross-origin pattern awcms already hardened for
 * newsletter, search and comments." See that file's own header for the full
 * "what was actually broken" history this repeats rather than relitigates:
 * an unanswered preflight, an unreadable answer with no
 * `Access-Control-Allow-Origin`, and a tenant resolved from the wrong thing
 * (the request HOST, which for a statically built storefront is always this
 * CMS, never the shopper's own site).
 *
 * ## Never `*`, `Vary: Origin` on every response, no credentials
 *
 * Same three rules, same reasons, as `newsletter-cors.ts`. This surface
 * additionally never sets `Access-Control-Allow-Credentials` — no route
 * under `/api/v1/commerce/storefront/*` reads or sets a cookie; every
 * "session" here is a `(orderCode, phone)` pair or a client-generated
 * `idempotencyKey`, carried in the request body/query, never a cookie.
 */
export type CommerceOriginDecision =
  | { kind: "same_origin" }
  | { kind: "granted"; origin: string }
  | { kind: "refused" };

/** Same value newsletter/search settled on — long enough a shopper's whole checkout flow pays for one preflight, short enough a removed domain takes effect promptly. */
export const COMMERCE_PREFLIGHT_MAX_AGE_SECONDS = 600;

/**
 * `Retry-After` is not a CORS-safelisted response header, so without this
 * a cross-origin storefront sees the `429` but `headers.get("retry-after")`
 * returns `null` and it can only say "try again later" (found by Issue
 * #431's notification settings page). Every route in this family that
 * rate-limits already sets it; exposing it on every granted answer keeps
 * the policy family-wide, like the method list below.
 */
export const COMMERCE_EXPOSED_RESPONSE_HEADERS = ["retry-after"] as const;

export function commerceCorsHeaders(
  decision: CommerceOriginDecision
): Record<string, string> {
  if (decision.kind === "granted") {
    return {
      "access-control-allow-origin": decision.origin,
      "access-control-expose-headers":
        COMMERCE_EXPOSED_RESPONSE_HEADERS.join(", "),
      vary: "Origin"
    };
  }
  return { vary: "Origin" };
}

/** Body types that a browser sends to another origin without a preflight (Fetch: "CORS-safelisted"). */
const TYPES_WITHOUT_PREFLIGHT = [
  "application/x-www-form-urlencoded",
  "multipart/form-data",
  "text/plain"
];

/**
 * True when a browser sends this request to another origin only after a
 * preflight (issue #695). This family grants the preflight to the origin of a
 * shop alone, so the page of any other site never gets to send such a request.
 */
export function needsPreflight({ method, headers }: Request): boolean {
  const type = headers.get("content-type")?.split(";")[0]!.trim().toLowerCase();
  return (
    !["GET", "HEAD", "POST"].includes(method) ||
    headers.has("authorization") ||
    headers.has("idempotency-key") ||
    (type !== undefined && !TYPES_WITHOUT_PREFLIGHT.includes(type))
  );
}

/**
 * `allowedHeaders` defaults to the family's original single header —
 * `content-type` is all any `/storefront/*` route needed until Issue #89.
 * The account routes (`otp/request`, `otp/verify`, `me`, `logout`) pass
 * `["content-type", "authorization"]` so a bearer request's preflight is
 * actually answered — omitting `authorization` here would make every
 * cross-origin `Authorization: Bearer …` call fail the preflight before the
 * browser ever sends it, no matter what the route itself accepts. Still no
 * `Access-Control-Allow-Credentials` anywhere in this family (see this
 * file's own header) — a bearer token is a capability the browser attaches
 * explicitly, never a cookie the browser would send automatically.
 *
 * `PUT`/`DELETE` joined `GET, POST, PATCH, OPTIONS` with Issue #91's account
 * resource routes (`PUT .../account/wishlist`,
 * `DELETE .../account/addresses/{id}`/`.../wishlist/{productId}`) — listed
 * for every route in this family rather than varying per route, since the
 * method list is a preflight-level policy, not a per-endpoint one, and a
 * wider allow-list here costs nothing: an actual route still answers
 * `405`/404 on a method it does not implement.
 */
/**
 * Issue #513 — the preflight `Access-Control-Allow-Headers` list for a route
 * that accepts an `Idempotency-Key`. The header is non-simple, so a browser
 * preflights every cross-origin call that carries it and blocks the call unless
 * the answer lists it. Every route that takes the key passes
 * `commerceIdempotentPreflightHeaders([...its own headers])` instead of typing
 * the string, so the list cannot drift from the route.
 */
export function commerceIdempotentPreflightHeaders(
  base: readonly string[] = ["content-type"]
): readonly string[] {
  return base.includes("idempotency-key") ? base : [...base, "idempotency-key"];
}

export function commercePreflightHeaders(
  decision: CommerceOriginDecision,
  allowedHeaders: readonly string[] = ["content-type"]
): Record<string, string> {
  const granted = commerceCorsHeaders(decision);
  if (decision.kind !== "granted") return granted;

  return {
    ...granted,
    "access-control-allow-methods": "GET, POST, PUT, PATCH, DELETE, OPTIONS",
    "access-control-allow-headers": allowedHeaders.join(", "),
    "access-control-max-age": String(COMMERCE_PREFLIGHT_MAX_AGE_SECONDS)
  };
}
