/**
 * A storefront route gives some answers before it knows the shop: too many
 * requests, a malformed request, a body that is too large. The page that called
 * may read them (issue #695, ADR-0007): without the header the browser reports a
 * failed connection, and the shopper does not learn how long to wait.
 *
 * Calls every handler under `storefront/`. In place of the database stands a
 * client that throws: a handler that gets as far as the shop throws, so whatever
 * it returns was said before. What a page may read after that is in
 * `integration/commerce-storefront-readable-refusals.integration.test.ts`.
 */
import {
  afterAll,
  beforeAll,
  beforeEach,
  describe,
  expect,
  mock,
  spyOn,
  test
} from "bun:test";

import * as realDatabaseClient from "../src/lib/database/client";
import { resetRateLimitForTests } from "../src/lib/security/rate-limit";
import { earlyRefusalHeaders } from "../src/modules/commerce/application/public-commerce-tenant";
import {
  callStorefront,
  KEY,
  loadStorefrontHandlers,
  PHONE,
  STOREFRONT_URL,
  wellFormed,
  type StorefrontCall,
  type StorefrontHandler
} from "./support/commerce-storefront-handlers";

const SHOP = "https://shop.example";
/** Above every limit that these routes start with. */
const MANY = 130;

/**
 * They look the shop up before they count, or do not count at all, so their
 * `429` carries the headers of an answer to a known shop.
 */
const NOT_COUNTED_BEFORE_THE_LOOKUP = [
  "GET account/me.ts",
  "PATCH account/me.ts",
  "POST account/logout.ts",
  "POST account/privacy/erasure.ts",
  "POST account/privacy/export.ts",
  "POST orders/[orderCode]/payment-proof/upload-sessions/[sessionId]/finalize.ts",
  "POST orders/[orderCode]/payment-proof/upload-sessions/index.ts"
];

/** Any site can have a browser send this; the other body types need a preflight. */
const UNASKED: StorefrontCall = {
  contentType: "text/plain",
  authorization: null
};

/**
 * The whole suite is one process, and it keeps the first client that any file
 * opens. Without a replacement this file would meet that one, or none, depending
 * on the order of the files. Copied before the mock changes the module in place.
 */
const DATABASE_CLIENT = { ...realDatabaseClient };
class ShopLookup extends Error {}

let handlers: StorefrontHandler[] = [];
const handler = (name: string): StorefrontHandler => {
  const found = handlers.find((candidate) => candidate.name === name);
  if (!found) throw new Error(`no handler ${name}`);
  return found;
};

/** `null` when the handler went on to look the shop up. */
async function call(
  which: StorefrontHandler,
  options: StorefrontCall = {}
): Promise<Response | null> {
  try {
    return await callStorefront(which, { origin: SHOP, ...options });
  } catch (error) {
    if (error instanceof ShopLookup) return null;
    throw error;
  }
}

async function untilTooMany(
  which: StorefrontHandler,
  options: (attempt: number) => StorefrontCall = () => ({})
): Promise<Response | null> {
  for (let attempt = 1; attempt <= MANY; attempt += 1) {
    const answer = await call(which, options(attempt));
    if (answer?.status === 429) return answer;
  }
  return null;
}

async function messageOf(answer: Response): Promise<string> {
  const { error } = (await answer.clone().json()) as {
    error: { message: string };
  };
  return error.message;
}

/** Names the page's own origin, never `*` and never with credentials. */
const readable = ({ headers }: Response): boolean =>
  headers.get("access-control-allow-origin") === SHOP &&
  headers.get("access-control-expose-headers") === "retry-after" &&
  headers.get("vary") === "Origin" &&
  !headers.has("access-control-allow-credentials");
const unreadable = ({ headers }: Response): boolean =>
  !headers.has("access-control-allow-origin") &&
  headers.get("vary") === "Origin";
const saysHowLong = ({ headers }: Response): boolean =>
  Number(headers.get("retry-after")) > 0;

const silenced = (["log", "warn", "error"] as const).map((level) =>
  spyOn(console, level)
);

describe("an answer given before the shop is known", () => {
  beforeAll(async () => {
    for (const spy of silenced) spy.mockImplementation(() => {});
    mock.module("../src/lib/database/client", () => ({
      ...DATABASE_CLIENT,
      getDatabaseClient: () => {
        throw new ShopLookup();
      }
    }));
    handlers = await loadStorefrontHandlers();
  });
  afterAll(() => {
    mock.module("../src/lib/database/client", () => DATABASE_CLIENT);
    for (const spy of silenced) spy.mockRestore();
    resetRateLimitForTests();
  });
  beforeEach(() => resetRateLimitForTests());

  test("a well-formed request gets none: the shop is looked up", async () => {
    const answered: string[] = [];
    for (const each of handlers) {
      const answer = await call(each, wellFormed(each));
      if (answer) {
        answered.push(`${each.name}: ${answer.status} ${await answer.text()}`);
      }
    }

    expect(handlers.length).toBeGreaterThan(50);
    expect(answered).toEqual([]);
  });

  test("too many requests: every route tells the page, with the time to wait", async () => {
    const silent: string[] = [];
    const notCounted: string[] = [];
    for (const each of handlers) {
      resetRateLimitForTests();
      const answer = await untilTooMany(each);
      if (!answer) {
        notCounted.push(each.name);
      } else if (!readable(answer) || !saysHowLong(answer)) {
        silent.push(each.name);
      }
    }

    expect(silent).toEqual([]);
    expect(notCounted.sort()).toEqual(NOT_COUNTED_BEFORE_THE_LOOKUP);
  }, 60_000);

  test("too many requests for one phone number or e-mail address", async () => {
    const order = "POST orders/index.ts";
    const reservation = "POST booking/reservations/index.ts";
    const cancellation = "POST booking/reservations/[orderCode]/cancel.ts";
    const code = "POST account/otp/request.ts";
    const limits: {
      name: string;
      whose: string;
      body?: unknown;
      eachOrderOnce?: boolean;
    }[] = [
      { name: order, whose: "phone number" },
      { name: reservation, whose: "phone" },
      { name: cancellation, whose: "phone number" },
      { name: cancellation, whose: "phone number", eachOrderOnce: true },
      { name: code, whose: "phone number", body: { phone: PHONE } },
      {
        name: code,
        whose: "e-mail address",
        body: { email: "shopper@example.com" }
      }
    ];

    for (const { name, whose, body, eachOrderOnce } of limits) {
      resetRateLimitForTests();
      const which = handler(name);
      // Another address each time: only the limit per person can answer.
      const answer = await untilTooMany(which, (attempt) => ({
        ...wellFormed(which),
        ...(body !== undefined && { body }),
        address: `192.0.2.${attempt}`,
        params: { orderCode: eachOrderOnce ? `X${attempt}` : "X" }
      }));

      expect(await messageOf(answer!)).toContain(whose);
      expect([name, readable(answer!), saysHowLong(answer!)]).toEqual([
        name,
        true,
        true
      ]);
    }
  });

  test("a malformed or too large request: every route that says so tells the page", async () => {
    const requests: Record<string, StorefrontCall> = {
      "nothing sent": {},
      "an unknown query": { query: "?cursor=x&unknown=1" },
      "a malformed key": { key: "short" },
      "an amount set by the page": { body: { phone: PHONE, amount: "1.00" } },
      "an unknown field": { body: { phone: PHONE, extra: 1 } },
      "an unknown purpose": { body: { phone: PHONE, purpose: "other" } },
      "a body that is too large": { key: KEY, body: "x".repeat(3_000_000) }
    };
    const silent: string[] = [];
    const statuses: number[] = [];
    const messages: string[] = [];
    for (const [what, request] of Object.entries(requests)) {
      for (const each of handlers) {
        resetRateLimitForTests();
        const answer = await call(each, request);
        if (!answer) continue;
        statuses.push(answer.status);
        messages.push(await messageOf(answer));
        if (!readable(answer)) {
          silent.push(`${each.name}: ${answer.status} for ${what}`);
        }
      }
    }

    expect([...new Set(statuses)].sort()).toEqual([400, 404, 413]);
    expect(statuses.filter((status) => status === 413).length).toBeGreaterThan(
      15
    );
    expect(messages).toContain(
      "The amount is computed by the server and cannot be supplied."
    );
    expect(messages).toContain("extra is not a known field.");
    expect(messages).toContain(
      "purpose must be one of full, deposit, balance."
    );
    expect(silent).toEqual([]);
  }, 60_000);

  test("a request that any site can send without asking first: its page reads nothing", async () => {
    const telling: string[] = [];
    const statuses = new Set<number>();
    for (const each of handlers.filter(({ method }) => method === "POST")) {
      resetRateLimitForTests();
      const answers = [
        await call(each, UNASKED),
        await call(each, { ...UNASKED, body: "x".repeat(3_000_000) }),
        await untilTooMany(each, () => UNASKED)
      ];
      for (const answer of answers) {
        if (!answer) continue;
        statuses.add(answer.status);
        if (!unreadable(answer)) telling.push(`${each.name}: ${answer.status}`);
      }
    }

    expect([...statuses].sort()).toEqual([400, 413, 429]);
    expect(telling).toEqual([]);
  }, 60_000);

  test("names a web origin only: no opaque page, no extension, not the CMS itself", async () => {
    for (const origin of [
      "null",
      "chrome-extension://abcdefghijklmnop",
      "https://shop.example/path",
      new URL(STOREFRONT_URL).origin,
      null
    ]) {
      const answer = await call(handler("POST cart/quote.ts"), { origin });
      expect(answer?.status).toBe(400);
      expect(unreadable(answer!)).toBe(true);
    }
  });
});

/**
 * Which cross-origin requests a browser announces with a preflight first
 * (Fetch: "CORS-preflight fetch"). The preflight is granted to the origin of a
 * shop only, so another site's page never gets to send those.
 */
describe("earlyRefusalHeaders", () => {
  const told = (method: string, headers: Record<string, string> = {}) =>
    "access-control-allow-origin" in
    earlyRefusalHeaders(
      new Request(STOREFRONT_URL, {
        method,
        headers: { origin: SHOP, ...headers }
      })
    );

  test("a request that the browser announced, and a GET", () => {
    expect(told("GET")).toBe(true);
    expect(told("POST", { "content-type": "application/json" })).toBe(true);
    expect(
      told("POST", { "content-type": "application/json; charset=utf-8" })
    ).toBe(true);
    expect(told("POST", { authorization: "Bearer x" })).toBe(true);
    expect(told("POST", { "idempotency-key": KEY })).toBe(true);
    for (const method of ["PUT", "PATCH", "DELETE"]) {
      expect(told(method)).toBe(true);
    }
  });

  test.each([
    "text/plain",
    "Text/Plain ;charset=UTF-8",
    "application/x-www-form-urlencoded",
    "multipart/form-data; boundary=x"
  ])("not a form or plain text (%s)", (type) => {
    expect(told("POST", { "content-type": type })).toBe(false);
  });

  test("not a POST without a type, nor a HEAD", () => {
    expect(told("POST")).toBe(false);
    expect(told("HEAD")).toBe(false);
  });
});
