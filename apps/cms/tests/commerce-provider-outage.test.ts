/**
 * Issue #566 - the two `commerce` provider clients under a provider outage.
 *
 * `commerce` keeps its own clients for Midtrans and RajaOngkir (ADR-0017 D1);
 * its WhatsApp clients are gone (ADR-0065) and `whatsapp_delivery`'s are proven
 * by its own tests. The upstream resilience work these tests
 * answer for is the single half-open circuit-breaker probe (ahliweb/awcms#1409,
 * PRs #1416 and #1431: `canAttempt` is gone, a call reserves the probe with
 * `tryAcquire` and gives it back with `permit.release()`) and the typed
 * third-party outcome taxonomy (#1410, PR #1426). Upstream proves the half-open
 * rule for ITS adapters in `provider-adapters-single-probe.test.ts`; nothing
 * proved it for the clients in this module, which the `ff876138` sync had to
 * rewrite by hand.
 *
 * Every test here drives the REAL client against a LOCAL HTTP seam
 * (`Bun.serve` on 127.0.0.1, the seam
 * `commerce-payment-gateway-providers.test.ts` already uses). No database, no
 * real network call, no credential. The breaker registry is the real one; its
 * state is moved by recording failures with a timestamp in the past, so no
 * test sleeps for the 30 s open window.
 *
 * What is proven, per client:
 *   - five consecutive 5xx answers, five timeouts and five connection errors
 *     each open the breaker, and the next call never reaches the wire;
 *   - in `half_open`, N concurrent calls put exactly ONE request on the wire,
 *     the rest are refused, and a good probe closes the breaker;
 *   - a probe that fails re-opens it and admits nobody.
 *
 * And, because the issue says an unknown outcome must never switch provider:
 *   - an open breaker on the configured provider is never answered by calling
 *     the other provider of the same family, through the production resolvers.
 *
 * What is NOT proven here, and where it is: the persisted state after a failed
 * call (queue rows, ledger legs, idempotent retry) lives in the DB-gated
 * `integration/commerce-payment-unknown-outcomes`, `commerce-refund-unknown-outcomes`,
 * `commerce-gateway-outage` and `commerce-customer-push-fanout` suites.
 */
import { afterEach, beforeEach, describe, expect, test } from "bun:test";
import { readFileSync } from "node:fs";

import {
  getProviderCircuitBreaker,
  resetProviderCircuitBreakersForTests
} from "../src/lib/database/circuit-breaker";
import { createMidtransProvider } from "../src/modules/commerce/infrastructure/midtrans-provider";
import { createRajaOngkirProvider } from "../src/modules/commerce/infrastructure/rajaongkir-provider";
import { resolvePaymentGatewayProvider } from "../src/modules/commerce/infrastructure/payment-gateway-provider-resolver";
import { resolveShippingRateProvider } from "../src/modules/commerce/infrastructure/shipping-rate-provider-resolver";
import { parseDockerfile } from "./support/bun-only-launch-scan";

/** `DEFAULT_PROVIDER_FAILURE_THRESHOLD` of `circuit-breaker.ts`. */
const THRESHOLD = 5;
/** Longer than the 30 s default open window, so the breaker is half_open now. */
const LONG_AGO_MS = 60_000;
const BATCH = 6;
const CLIENT_TIMEOUT_MS = 60;
// The concurrent half-open test HOLDS its single probe on purpose while the other
// callers decide. With the 60 ms client timeout above, a loaded CI host can hold
// it past the timeout, turning the probe into a failure that tests nothing about
// concurrency. That probe gets a budget well beyond any hold.
const HELD_PROBE_TIMEOUT_MS = 10_000;

type Seam = {
  baseUrl: string;
  hits: () => number;
  respond: (answer: SeamAnswer) => void;
  /** Hold every request until `release()`; returns the release function. */
  hold: () => () => void;
  stop: () => void;
};

type SeamAnswer =
  | { kind: "ok" }
  | { kind: "status"; status: number; body?: string }
  | { kind: "slow"; ms: number };

const seams: Seam[] = [];

function startSeam(okBody: unknown): Seam {
  let hits = 0;
  let answer: SeamAnswer = { kind: "ok" };
  let gate: Promise<void> | null = null;

  const server = Bun.serve({
    port: 0,
    hostname: "127.0.0.1",
    async fetch() {
      hits += 1;
      if (gate) await gate;
      const current = answer;
      if (current.kind === "slow") {
        await new Promise((resolve) => setTimeout(resolve, current.ms));
        return Response.json(okBody);
      }
      if (current.kind === "status") {
        return new Response(current.body ?? "{}", {
          status: current.status,
          headers: { "content-type": "application/json" }
        });
      }
      return Response.json(okBody);
    }
  });

  const seam: Seam = {
    baseUrl: `http://127.0.0.1:${server.port}`,
    hits: () => hits,
    respond: (next) => {
      answer = next;
    },
    hold: () => {
      let open!: () => void;
      gate = new Promise<void>((resolve) => {
        open = resolve;
      });
      return () => {
        open();
        gate = null;
      };
    },
    stop: () => server.stop(true)
  };
  seams.push(seam);

  return seam;
}

/** A base URL nothing listens on: a connection error, not an HTTP answer. */
function deadBaseUrl(): string {
  const server = Bun.serve({
    port: 0,
    hostname: "127.0.0.1",
    fetch: () => new Response("x")
  });
  const url = `http://127.0.0.1:${server.port}`;
  server.stop(true);

  return url;
}

beforeEach(() => {
  resetProviderCircuitBreakersForTests();
});

afterEach(() => {
  while (seams.length > 0) seams.pop()!.stop();
  resetProviderCircuitBreakersForTests();
});

async function waitFor(condition: () => boolean, ms = 1000): Promise<void> {
  const deadline = Date.now() + ms;
  while (!condition() && Date.now() < deadline) {
    await new Promise((resolve) => setTimeout(resolve, 5));
  }
}

/** One call's result, whatever the port shape: it went through, was refused by the breaker, or failed. */
type Verdict = "ok" | "refused" | "failed";

type Client = {
  name: string;
  breakerKey: string;
  okBody: unknown;
  /** Build the client against `baseUrl`; `call` is one operation. */
  build: (
    baseUrl: string,
    timeoutMs?: number
  ) => { call: () => Promise<Verdict> };
};

async function verdictOfThrower(run: () => Promise<unknown>): Promise<Verdict> {
  try {
    await run();

    return "ok";
  } catch (error) {
    return error instanceof Error && /circuit is open/i.test(error.message)
      ? "refused"
      : "failed";
  }
}

const CLIENTS: Client[] = [
  {
    name: "Midtrans",
    breakerKey: "commerce-midtrans",
    okBody: {
      token: "tok-1",
      redirect_url: "https://app.sandbox.midtrans.com/snap/v1/x"
    },
    build: (baseUrl, timeoutMs = CLIENT_TIMEOUT_MS) => {
      const provider = createMidtransProvider({
        serverKey: "SB-Mid-server-test",
        isProduction: false,
        snapBaseUrl: baseUrl,
        statusBaseUrl: baseUrl,
        timeoutMs
      });

      return {
        call: () =>
          verdictOfThrower(() =>
            provider.createSession({
              orderCode: "ORD-OUTAGE",
              attempt: 1,
              grossAmount: "150000.00",
              customerName: "Budi",
              customerPhone: "+6281234567890",
              customerEmail: null
            })
          )
      };
    }
  },
  {
    name: "RajaOngkir",
    breakerKey: "commerce-rajaongkir",
    okBody: {
      data: [
        { name: "JNE", code: "jne", service: "REG", cost: 12000, etd: "2-3" }
      ]
    },
    build: (baseUrl, timeoutMs = CLIENT_TIMEOUT_MS) => {
      const provider = createRajaOngkirProvider({
        apiKey: "test-key",
        baseUrl,
        timeoutMs
      });

      return {
        call: () =>
          verdictOfThrower(() =>
            provider.getRates({
              originId: "1",
              destinationId: "2",
              weightGrams: 1000,
              couriers: ["jne"]
            })
          )
      };
    }
  }
];

/** Opens the real breaker the way an outage would, without waiting 30 s: `THRESHOLD` failures stamped in the past. */
function openLongAgo(key: string): void {
  const breaker = getProviderCircuitBreaker(key);
  const then = new Date(Date.now() - LONG_AGO_MS);
  for (let i = 0; i < THRESHOLD; i += 1) breaker.recordFailure(then);
}

describe.each(CLIENTS)("$name under an outage (Issue #566)", (client) => {
  test("five 5xx answers open the breaker; the sixth call never reaches the wire", async () => {
    const seam = startSeam(client.okBody);
    seam.respond({ kind: "status", status: 503 });
    const { call } = client.build(seam.baseUrl);

    for (let i = 0; i < THRESHOLD; i += 1) {
      expect(await call()).toBe("failed");
    }
    expect(seam.hits()).toBe(THRESHOLD);
    expect(
      getProviderCircuitBreaker(client.breakerKey).getState(new Date())
    ).toBe("open");

    expect(await call()).toBe("refused");
    expect(seam.hits()).toBe(THRESHOLD);
  });

  test("five timeouts open the breaker the same way", async () => {
    const seam = startSeam(client.okBody);
    seam.respond({ kind: "slow", ms: CLIENT_TIMEOUT_MS * 4 });
    const { call } = client.build(seam.baseUrl);

    for (let i = 0; i < THRESHOLD; i += 1) {
      expect(await call()).toBe("failed");
    }
    expect(
      getProviderCircuitBreaker(client.breakerKey).getState(new Date())
    ).toBe("open");
    const before = seam.hits();
    expect(await call()).toBe("refused");
    expect(seam.hits()).toBe(before);
  });

  test("five connection errors open the breaker, and the open breaker makes no further attempt", async () => {
    const dead = deadBaseUrl();
    const { call } = client.build(dead);

    for (let i = 0; i < THRESHOLD; i += 1) {
      expect(await call()).toBe("failed");
    }
    expect(
      getProviderCircuitBreaker(client.breakerKey).getState(new Date())
    ).toBe("open");
    expect(await call()).toBe("refused");
  });

  test("half_open: concurrent callers put exactly one request on the wire; a good probe closes the breaker", async () => {
    const seam = startSeam(client.okBody);
    openLongAgo(client.breakerKey);
    const breaker = getProviderCircuitBreaker(client.breakerKey);
    expect(breaker.getState(new Date())).toBe("half_open");

    const release = seam.hold();
    const { call } = client.build(seam.baseUrl, HELD_PROBE_TIMEOUT_MS);
    const pending = Array.from({ length: BATCH }, () => call());

    await waitFor(() => seam.hits() >= 1);
    // Give every other caller time to reach its own decision.
    await new Promise((resolve) => setTimeout(resolve, 30));
    expect(seam.hits()).toBe(1);

    release();
    const verdicts = await Promise.all(pending);

    expect(verdicts.filter((verdict) => verdict === "ok")).toHaveLength(1);
    expect(verdicts.filter((verdict) => verdict === "refused")).toHaveLength(
      BATCH - 1
    );
    expect(seam.hits()).toBe(1);
    expect(breaker.getState(new Date())).toBe("closed");
  });

  test("half_open: a probe that fails re-opens the breaker and admits nobody", async () => {
    const seam = startSeam(client.okBody);
    seam.respond({ kind: "status", status: 503 });
    openLongAgo(client.breakerKey);
    const { call } = client.build(seam.baseUrl);

    expect(await call()).toBe("failed");
    expect(seam.hits()).toBe(1);
    expect(
      getProviderCircuitBreaker(client.breakerKey).getState(new Date())
    ).toBe("open");

    expect(await call()).toBe("refused");
    expect(seam.hits()).toBe(1);
  });
});

describe("Midtrans: one breaker for every operation of the gateway (Issue #566)", () => {
  test("the breaker that createSession opened also refuses fetchStatus and refund, and none of them reaches the wire", async () => {
    const seam = startSeam({});
    seam.respond({ kind: "status", status: 500 });
    const provider = createMidtransProvider({
      serverKey: "SB-Mid-server-test",
      isProduction: false,
      snapBaseUrl: seam.baseUrl,
      statusBaseUrl: seam.baseUrl,
      timeoutMs: CLIENT_TIMEOUT_MS
    });

    for (let i = 0; i < THRESHOLD; i += 1) {
      await expect(
        provider.createSession({
          orderCode: "ORD-OUTAGE",
          attempt: i + 1,
          grossAmount: "1000.00",
          customerName: "Budi",
          customerPhone: "+6281234567890",
          customerEmail: null
        })
      ).rejects.toThrow();
    }
    expect(seam.hits()).toBe(THRESHOLD);

    await expect(provider.fetchStatus("ORD-OUTAGE-1")).rejects.toThrow(
      /circuit is open/i
    );
    await expect(
      provider.refund!({
        providerRef: "ORD-OUTAGE-1",
        amount: "1000.00",
        refundKey: "refund-leg-1",
        reason: "outage regression"
      })
    ).rejects.toThrow(/circuit is open/i);
    expect(seam.hits()).toBe(THRESHOLD);
  });
});

describe("an open breaker is never answered by another provider (Issue #566, taxonomy rule: unknown never switches)", () => {
  test("payments: a down Midtrans never falls back to the log gateway, which would issue a fake paid session", async () => {
    const midtrans = startSeam({});
    midtrans.respond({ kind: "status", status: 503 });

    const provider = resolvePaymentGatewayProvider({
      COMMERCE_PAYMENT_GATEWAY: "midtrans",
      COMMERCE_MIDTRANS_SERVER_KEY: "SB-Mid-server-test",
      COMMERCE_MIDTRANS_SNAP_BASE_URL: midtrans.baseUrl,
      COMMERCE_MIDTRANS_STATUS_BASE_URL: midtrans.baseUrl,
      COMMERCE_MIDTRANS_TIMEOUT_MS: String(CLIENT_TIMEOUT_MS),
      COMMERCE_STOREFRONT_PUBLIC_URL: "https://toko.example.test"
    } as NodeJS.ProcessEnv);
    expect(provider).not.toBeNull();

    const input = {
      orderCode: "ORD-NOSWITCH",
      attempt: 1,
      grossAmount: "1000.00",
      customerName: "Budi",
      customerPhone: "+6281234567890",
      customerEmail: null
    };
    for (let i = 0; i < THRESHOLD + 2; i += 1) {
      // Every call fails: none of them is answered with a session from anywhere else.
      await expect(provider!.createSession(input)).rejects.toThrow();
    }
    expect(midtrans.hits()).toBe(THRESHOLD);
  });

  /** What the image itself tells the process, before any operator setting. */
  function imageEnv(stage: "jobs" | "runtime"): NodeJS.ProcessEnv {
    return Object.fromEntries(
      parseDockerfile(readFileSync("Dockerfile.production", "utf8"))
        .filter((line) => line.stage === stage && line.keyword === "ENV")
        .map((line) => line.args.split("=", 2))
    );
  }

  test("payments: the log gateway is refused in both production images, so no outage can turn into a fake session there", () => {
    for (const env of [
      imageEnv("runtime"),
      imageEnv("jobs"),
      { NODE_ENV: "production" }
    ]) {
      expect(
        resolvePaymentGatewayProvider({
          ...env,
          COMMERCE_PAYMENT_GATEWAY: "log"
        } as NodeJS.ProcessEnv)
      ).toBeNull();
    }
  });

  test("payments: the log gateway stays available outside production", () => {
    for (const env of [{}, { APP_ENV: "development" }, { APP_ENV: "test" }]) {
      expect(
        resolvePaymentGatewayProvider({
          ...env,
          COMMERCE_PAYMENT_GATEWAY: "log"
        } as NodeJS.ProcessEnv)
      ).not.toBeNull();
    }
  });

  test("courier rates: a down RajaOngkir never falls back to the log rate provider", async () => {
    const rajaongkir = startSeam({});
    rajaongkir.respond({ kind: "status", status: 502 });

    const provider = resolveShippingRateProvider({
      COMMERCE_SHIPPING_RATE_PROVIDER: "rajaongkir",
      COMMERCE_RAJAONGKIR_API_KEY: "test-key",
      COMMERCE_RAJAONGKIR_BASE_URL: rajaongkir.baseUrl,
      COMMERCE_RAJAONGKIR_TIMEOUT_MS: String(CLIENT_TIMEOUT_MS)
    } as NodeJS.ProcessEnv);
    expect(provider).not.toBeNull();

    for (let i = 0; i < THRESHOLD + 2; i += 1) {
      await expect(
        provider!.getRates({
          originId: "1",
          destinationId: "2",
          weightGrams: 1000,
          couriers: ["jne"]
        })
      ).rejects.toThrow();
    }
    expect(rajaongkir.hits()).toBe(THRESHOLD);
  });
});
