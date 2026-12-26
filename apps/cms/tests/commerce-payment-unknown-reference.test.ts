/**
 * Issue #569, phase 1 — `fetchStatus` reports "the provider has no transaction
 * under that reference" as its own outcome, and that answer is not a circuit-
 * breaker failure.
 *
 * Why this file exists at all: before it, the Midtrans adapter could not tell
 * a reference the provider had NEVER SEEN from one it was holding UNPAID, and
 * which of the two it produced depended on a wire shape nobody could confirm.
 * On the HTTP-404 shape it threw and recorded a breaker failure, so five
 * ordinary first-time probes opened the circuit and took the gateway down for
 * every shopper; on the HTTP-200-with-`status_code:"404"` shape it answered
 * `pending`, because `mapMidtransStatus`'s `default` is `pending`. Both shapes
 * are classified now, and both are pinned here.
 *
 * The REAL adapter against a local `Bun.serve` stub — no network, no database.
 */
import {
  afterAll,
  beforeAll,
  beforeEach,
  describe,
  expect,
  test
} from "bun:test";

import {
  getProviderCircuitBreaker,
  resetProviderCircuitBreakersForTests
} from "../src/lib/database/circuit-breaker";
import { createLogPaymentGatewayProvider } from "../src/modules/commerce/infrastructure/log-payment-gateway-provider";
import { createMidtransProvider } from "../src/modules/commerce/infrastructure/midtrans-provider";
import { LOCAL_PROVIDER_ENV } from "./support/local-provider-env";

type Shape =
  | "http404"
  | "ok200_body404"
  | "ok200_settlement"
  | "ok200_no_status"
  | "http500";

/** Every call here waits for an answer; a loaded CI host must not cut it off. */
const ANSWER_TIMEOUT_MS = 10_000;

let server: ReturnType<typeof Bun.serve>;
let shape: Shape = "http404";

const NOT_FOUND_BODY = {
  status_code: "404",
  status_message: "Transaction doesn't exist."
};

beforeAll(() => {
  server = Bun.serve({
    port: 0,
    hostname: "127.0.0.1",
    fetch() {
      switch (shape) {
        case "http404":
          return Response.json(NOT_FOUND_BODY, { status: 404 });
        case "ok200_body404":
          return Response.json(NOT_FOUND_BODY, { status: 200 });
        case "http500":
          return Response.json({ status_code: "500" }, { status: 500 });
        case "ok200_no_status":
          return Response.json({ status_code: "500" });
        case "ok200_settlement":
          return Response.json({
            status_code: "200",
            transaction_status: "settlement",
            gross_amount: "10000.00"
          });
      }
    }
  });
});

afterAll(() => {
  server.stop(true);
});

beforeEach(() => {
  resetProviderCircuitBreakersForTests();
});

function midtrans() {
  return createMidtransProvider({
    serverKey: "SB-Mid-server-test",
    isProduction: false,
    snapBaseUrl: `http://127.0.0.1:${server.port}`,
    statusBaseUrl: `http://127.0.0.1:${server.port}`,
    timeoutMs: ANSWER_TIMEOUT_MS,
    env: LOCAL_PROVIDER_ENV
  });
}

describe("fetchStatus reports an unknown reference (Issue #569)", () => {
  for (const candidate of ["http404", "ok200_body404"] as const) {
    test(`the ${candidate} shape of "Transaction doesn't exist" reads as unknown_reference`, async () => {
      shape = candidate;
      const result = await midtrans().fetchStatus("ORD-NEVER-SEEN-1");
      expect(result.status).toBe("unknown_reference");
      // Never `pending`: that was the old reading, and it made a never-seen
      // reference indistinguishable from one the provider is holding unpaid.
      expect(result.status).not.toBe("pending");
      expect(result.raw).toMatchObject({ status_code: "404" });
    });

    test(`the ${candidate} shape is not a circuit-breaker failure`, async () => {
      shape = candidate;
      const breaker = getProviderCircuitBreaker("commerce-midtrans");
      // Ten in a row: before this issue, five of the throwing shape opened it.
      for (let i = 1; i <= 10; i += 1) {
        const result = await midtrans().fetchStatus(`ORD-NEVER-SEEN-${i}`);
        expect(result.status).toBe("unknown_reference");
      }
      expect(breaker.wouldAllowAttempt(new Date())).toBe(true);
    });
  }

  test("a 5xx is still a failure, and still trips the breaker", async () => {
    // The exemption is for one documented answer, not a loosening of the
    // accounting: a provider outage must still open the circuit.
    shape = "http500";
    const breaker = getProviderCircuitBreaker("commerce-midtrans");
    let threw = 0;
    let openedAfter = 0;
    for (let i = 1; i <= 10; i += 1) {
      try {
        await midtrans().fetchStatus(`ORD-${i}`);
      } catch {
        threw += 1;
      }
      if (openedAfter === 0 && !breaker.wouldAllowAttempt(new Date())) {
        openedAfter = i;
      }
    }
    expect(threw).toBeGreaterThan(0);
    expect(openedAfter).toBeGreaterThan(0);
  });

  test("an answer that names no transaction status does not read as an unpaid payment", async () => {
    shape = "ok200_no_status";
    await expect(midtrans().fetchStatus("ORD-1-1")).rejects.toThrow(
      "named no transaction status"
    );
  });

  test("a real status still maps as before", async () => {
    shape = "ok200_settlement";
    const result = await midtrans().fetchStatus("ORD-1-1");
    expect(result.status).toBe("paid");
  });

  test("the log adapter reports an unparseable reference the same way", async () => {
    const provider = createLogPaymentGatewayProvider({
      storefrontPublicUrl: "https://toko.example.com"
    });
    const result = await provider.fetchStatus("not-a-log-ref");
    expect(result.status).toBe("unknown_reference");
    expect(result.raw).toMatchObject({ reason: "unrecognized_ref" });
  });
});
