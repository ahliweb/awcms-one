/**
 * Issue #566 - the four `commerce` provider clients under a provider outage.
 *
 * `commerce` keeps its own clients for Midtrans, RajaOngkir, Fonnte and the Meta
 * WhatsApp Cloud API (ADR-0017 D1). The upstream resilience work these tests
 * answer for is the single half-open circuit-breaker probe (ahliweb/awcms#1409,
 * PRs #1416 and #1431: `canAttempt` is gone, a call reserves the probe with
 * `tryAcquire` and gives it back with `permit.release()`) and the typed
 * third-party outcome taxonomy (#1410, PR #1426). Upstream proves the half-open
 * rule for ITS adapters in `provider-adapters-single-probe.test.ts`; nothing
 * proved it for the clients in this module, which the `ff876138` sync had to
 * rewrite by hand.
 *
 * Every test here drives the REAL client against a LOCAL HTTP seam
 * (`Bun.serve` on 127.0.0.1, the seam `commerce-whatsapp-providers.test.ts` and
 * `commerce-payment-gateway-providers.test.ts` already use). No database, no
 * real network call, no credential. The breaker registry is the real one; its
 * state is moved by recording failures with a timestamp in the past, so no
 * test sleeps for the 30 s open window.
 *
 * What is proven, per client:
 *   - five consecutive 5xx answers, five timeouts, five connection errors and
 *     five answers that are not JSON each open the breaker, and the next call
 *     never reaches the wire;
 *   - in `half_open`, N concurrent calls put exactly ONE request on the wire,
 *     the rest are refused, and a good probe closes the breaker;
 *   - a probe that fails re-opens it and admits nobody;
 *   - (WhatsApp clients) a probe that gets no verdict - a 4xx about the message
 *     - hands the probe back instead of holding it;
 *   - (WhatsApp clients) a 429, a page instead of JSON and a refused connection
 *     are retryable, so the message is kept, and 429 answers open the breaker.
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
import { createFonnteWhatsappProvider } from "../src/modules/commerce/infrastructure/fonnte-provider";
import { createMetaWhatsappProvider } from "../src/modules/commerce/infrastructure/meta-whatsapp-provider";
import { createMidtransProvider } from "../src/modules/commerce/infrastructure/midtrans-provider";
import { createRajaOngkirProvider } from "../src/modules/commerce/infrastructure/rajaongkir-provider";
import { resolvePaymentGatewayProvider } from "../src/modules/commerce/infrastructure/payment-gateway-provider-resolver";
import { resolveShippingRateProvider } from "../src/modules/commerce/infrastructure/shipping-rate-provider-resolver";
import {
  isWhatsappProviderConfigured,
  resolveWhatsappProvider
} from "../src/modules/commerce/infrastructure/whatsapp-provider-resolver";
import { parseDockerfile } from "./support/bun-only-launch-scan";
import { LOCAL_PROVIDER_ENV } from "./support/local-provider-env";

/** `DEFAULT_PROVIDER_FAILURE_THRESHOLD` of `circuit-breaker.ts`. */
const THRESHOLD = 5;
/** Longer than the 30 s default open window, so the breaker is half_open now. */
const LONG_AGO_MS = 60_000;
const BATCH = 6;
// A client that waits for an answer, held probe included, gets far more time
// than a loaded CI host can need to carry the request there and back.
const ANSWER_TIMEOUT_MS = 10_000;
/** Only for the cases that want the call to run out of time. */
const SHORT_TIMEOUT_MS = 60;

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

async function waitFor(condition: () => boolean, ms = 10_000): Promise<void> {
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
  /** A client that returns a result object (WhatsApp) reports 4xx about the message without a breaker verdict. */
  noVerdictStatus?: number;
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

const WA_MESSAGE = {
  toPhone: "+6281234567890",
  templateKey: "commerce.order_paid",
  body: "Pesanan ORD-1 telah dibayar."
};

const CLIENTS: Client[] = [
  {
    name: "Fonnte",
    breakerKey: "commerce-whatsapp-fonnte",
    okBody: { status: true, id: "m1" },
    noVerdictStatus: 400,
    build: (baseUrl, timeoutMs = ANSWER_TIMEOUT_MS) => {
      const provider = createFonnteWhatsappProvider({
        token: "test-token",
        baseUrl,
        timeoutMs,
        env: LOCAL_PROVIDER_ENV
      });

      return {
        call: async () => {
          const result = await provider.send(WA_MESSAGE);
          if (result.ok) return "ok";

          return result.skipped === true ? "refused" : "failed";
        }
      };
    }
  },
  {
    name: "Meta WhatsApp Cloud API",
    breakerKey: "commerce-whatsapp-meta",
    okBody: { messages: [{ id: "wamid.1" }] },
    noVerdictStatus: 400,
    build: (baseUrl, timeoutMs = ANSWER_TIMEOUT_MS) => {
      const provider = createMetaWhatsappProvider({
        token: "test-token",
        phoneNumberId: "1234567890",
        baseUrl,
        timeoutMs,
        env: LOCAL_PROVIDER_ENV
      });

      return {
        call: async () => {
          const result = await provider.send(WA_MESSAGE);
          if (result.ok) return "ok";

          return result.skipped === true ? "refused" : "failed";
        }
      };
    }
  },
  {
    name: "Midtrans",
    breakerKey: "commerce-midtrans",
    okBody: {
      token: "tok-1",
      redirect_url: "https://app.sandbox.midtrans.com/snap/v1/x"
    },
    build: (baseUrl, timeoutMs = ANSWER_TIMEOUT_MS) => {
      const provider = createMidtransProvider({
        serverKey: "SB-Mid-server-test",
        isProduction: false,
        snapBaseUrl: baseUrl,
        statusBaseUrl: baseUrl,
        timeoutMs,
        env: LOCAL_PROVIDER_ENV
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
    build: (baseUrl, timeoutMs = ANSWER_TIMEOUT_MS) => {
      const provider = createRajaOngkirProvider({
        apiKey: "test-key",
        baseUrl,
        timeoutMs,
        env: LOCAL_PROVIDER_ENV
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
    seam.respond({ kind: "slow", ms: SHORT_TIMEOUT_MS * 4 });
    const { call } = client.build(seam.baseUrl, SHORT_TIMEOUT_MS);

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

  test("five answers that are not JSON open the breaker, whatever their status says", async () => {
    const seam = startSeam(client.okBody);
    seam.respond({ kind: "status", status: 200, body: "<html>" });
    const { call } = client.build(seam.baseUrl);

    for (let i = 0; i < THRESHOLD; i += 1) {
      expect(await call()).toBe("failed");
    }
    expect(
      getProviderCircuitBreaker(client.breakerKey).getState(new Date())
    ).toBe("open");

    expect(await call()).toBe("refused");
    expect(seam.hits()).toBe(THRESHOLD);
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
    const { call } = client.build(seam.baseUrl);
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

describe.each(CLIENTS.filter((client) => client.noVerdictStatus !== undefined))(
  "$name hands the half-open probe back when the call gave no verdict (Issue #566)",
  (client) => {
    test("a 4xx about the message is not a statement about the service: the breaker stays half_open and the next send is the probe", async () => {
      const seam = startSeam(client.okBody);
      seam.respond({
        kind: "status",
        status: client.noVerdictStatus!,
        body: JSON.stringify({ status: false, reason: "invalid target" })
      });
      openLongAgo(client.breakerKey);
      const breaker = getProviderCircuitBreaker(client.breakerKey);
      const { call } = client.build(seam.baseUrl);

      expect(await call()).toBe("failed");
      expect(seam.hits()).toBe(1);
      // Not re-opened, and not stuck holding the probe.
      expect(breaker.getState(new Date())).toBe("half_open");

      seam.respond({ kind: "ok" });
      expect(await call()).toBe("ok");
      expect(seam.hits()).toBe(2);
      expect(breaker.getState(new Date())).toBe("closed");
    });
  }
);

/**
 * `retryable` decides what the legacy dispatcher does with the row: `true` queues
 * it again, `false` fails it for good. A verdict of "failed" says nothing about
 * that, so it is asserted on its own.
 */
const WHATSAPP_ADAPTERS = [
  {
    name: "Fonnte",
    breakerKey: "commerce-whatsapp-fonnte",
    create: (baseUrl: string) =>
      createFonnteWhatsappProvider({
        token: "test-token",
        baseUrl,
        timeoutMs: ANSWER_TIMEOUT_MS,
        env: LOCAL_PROVIDER_ENV
      })
  },
  {
    name: "Meta WhatsApp Cloud API",
    breakerKey: "commerce-whatsapp-meta",
    create: (baseUrl: string) =>
      createMetaWhatsappProvider({
        token: "test-token",
        phoneNumberId: "1234567890",
        baseUrl,
        timeoutMs: ANSWER_TIMEOUT_MS,
        env: LOCAL_PROVIDER_ENV
      })
  }
];

describe.each(WHATSAPP_ADAPTERS)(
  "$name keeps a message for a later try when the service fails (Issue #566)",
  (adapter) => {
    test.each([
      { fault: "HTTP 429", status: 429, body: "{}" },
      {
        fault: "HTTP 429 with a page instead of JSON",
        status: 429,
        body: "<html>"
      },
      {
        fault: "HTTP 502 with a page instead of JSON",
        status: 502,
        body: "<html>"
      },
      {
        fault: "HTTP 200 with a page instead of JSON",
        status: 200,
        body: "<html>"
      }
    ])("$fault is retryable", async ({ status, body }) => {
      const seam = startSeam({});
      seam.respond({ kind: "status", status, body });

      const result = await adapter.create(seam.baseUrl).send(WA_MESSAGE);

      expect(result).toMatchObject({ ok: false, retryable: true });
      expect(seam.hits()).toBe(1);
    });

    test("a refused connection is retryable", async () => {
      const result = await adapter.create(deadBaseUrl()).send(WA_MESSAGE);

      expect(result).toMatchObject({ ok: false, retryable: true });
    });

    test("rate limiting is a statement about the service: five 429 answers open the breaker", async () => {
      const seam = startSeam({});
      seam.respond({ kind: "status", status: 429 });
      const provider = adapter.create(seam.baseUrl);

      for (let i = 0; i < THRESHOLD; i += 1) {
        await provider.send(WA_MESSAGE);
      }

      expect(await provider.send(WA_MESSAGE)).toMatchObject({
        ok: false,
        skipped: true
      });
      expect(seam.hits()).toBe(THRESHOLD);
    });
  }
);

describe("Midtrans: one breaker for every operation of the gateway (Issue #566)", () => {
  test("a JSON answer that lacks what the caller needs leaves the breaker closed: it can belong to one order", async () => {
    const seam = startSeam({ status_message: "no payment page" });
    const provider = createMidtransProvider({
      serverKey: "SB-Mid-server-test",
      isProduction: false,
      snapBaseUrl: seam.baseUrl,
      timeoutMs: ANSWER_TIMEOUT_MS,
      env: LOCAL_PROVIDER_ENV
    });

    for (let i = 0; i <= THRESHOLD; i += 1) {
      await expect(
        provider.createSession({
          orderCode: "ORD-ODD-ANSWER",
          attempt: i + 1,
          grossAmount: "1000.00",
          customerName: "Budi",
          customerPhone: "+6281234567890",
          customerEmail: null
        })
      ).rejects.toThrow("is missing token/redirect_url");
    }
    expect(seam.hits()).toBe(THRESHOLD + 1);
  });

  test("the breaker that createSession opened also refuses fetchStatus and refund, and none of them reaches the wire", async () => {
    const seam = startSeam({});
    seam.respond({ kind: "status", status: 500 });
    const provider = createMidtransProvider({
      serverKey: "SB-Mid-server-test",
      isProduction: false,
      snapBaseUrl: seam.baseUrl,
      statusBaseUrl: seam.baseUrl,
      timeoutMs: ANSWER_TIMEOUT_MS,
      env: LOCAL_PROVIDER_ENV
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
  test("WhatsApp: with Fonnte configured and its breaker open, the production resolver sends nothing through Meta", async () => {
    const fonnte = startSeam({ status: true, id: "m1" });
    const meta = startSeam({ messages: [{ id: "wamid.1" }] });
    openLongAgo("commerce-whatsapp-fonnte");
    // Past the open window the probe is allowed; make it fail so the breaker is open NOW.
    getProviderCircuitBreaker("commerce-whatsapp-fonnte").recordFailure(
      new Date()
    );

    const provider = resolveWhatsappProvider({
      ...LOCAL_PROVIDER_ENV,
      COMMERCE_WHATSAPP_PROVIDER: "fonnte",
      COMMERCE_FONNTE_TOKEN: "test-token",
      COMMERCE_FONNTE_API_BASE_URL: fonnte.baseUrl,
      COMMERCE_META_WA_TOKEN: "test-token",
      COMMERCE_META_WA_PHONE_NUMBER_ID: "1234567890",
      COMMERCE_META_WA_API_BASE_URL: meta.baseUrl
    } as NodeJS.ProcessEnv);

    const result = await provider.send(WA_MESSAGE);

    expect(result).toMatchObject({ ok: false, skipped: true });
    expect(fonnte.hits()).toBe(0);
    expect(meta.hits()).toBe(0);
  });

  test("WhatsApp: the other provider's own breaker is independent, so Meta still works when only Fonnte is down", async () => {
    const meta = startSeam({ messages: [{ id: "wamid.1" }] });
    getProviderCircuitBreaker("commerce-whatsapp-fonnte");
    for (let i = 0; i < THRESHOLD; i += 1) {
      getProviderCircuitBreaker("commerce-whatsapp-fonnte").recordFailure(
        new Date()
      );
    }

    const provider = resolveWhatsappProvider({
      ...LOCAL_PROVIDER_ENV,
      COMMERCE_WHATSAPP_PROVIDER: "meta",
      COMMERCE_META_WA_TOKEN: "test-token",
      COMMERCE_META_WA_PHONE_NUMBER_ID: "1234567890",
      COMMERCE_META_WA_API_BASE_URL: meta.baseUrl
    } as NodeJS.ProcessEnv);

    expect(await provider.send(WA_MESSAGE)).toMatchObject({ ok: true });
    expect(meta.hits()).toBe(1);
  });

  test("payments: a down Midtrans never falls back to the log gateway, which would issue a fake paid session", async () => {
    const midtrans = startSeam({});
    midtrans.respond({ kind: "status", status: 503 });

    const provider = resolvePaymentGatewayProvider({
      ...LOCAL_PROVIDER_ENV,
      COMMERCE_PAYMENT_GATEWAY: "midtrans",
      COMMERCE_MIDTRANS_SERVER_KEY: "SB-Mid-server-test",
      COMMERCE_MIDTRANS_SNAP_BASE_URL: midtrans.baseUrl,
      COMMERCE_MIDTRANS_STATUS_BASE_URL: midtrans.baseUrl,
      COMMERCE_MIDTRANS_TIMEOUT_MS: String(ANSWER_TIMEOUT_MS),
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

  test("WhatsApp: the log provider does not count as configured in the production image", () => {
    const log = { COMMERCE_WHATSAPP_PROVIDER: "log" };

    expect(
      isWhatsappProviderConfigured({ ...imageEnv("runtime"), ...log })
    ).toBe(false);
    expect(isWhatsappProviderConfigured({ ...log } as NodeJS.ProcessEnv)).toBe(
      true
    );
  });

  test("courier rates: a down RajaOngkir never falls back to the log rate provider", async () => {
    const rajaongkir = startSeam({});
    rajaongkir.respond({ kind: "status", status: 502 });

    const provider = resolveShippingRateProvider({
      ...LOCAL_PROVIDER_ENV,
      COMMERCE_SHIPPING_RATE_PROVIDER: "rajaongkir",
      COMMERCE_RAJAONGKIR_API_KEY: "test-key",
      COMMERCE_RAJAONGKIR_BASE_URL: rajaongkir.baseUrl,
      COMMERCE_RAJAONGKIR_TIMEOUT_MS: String(ANSWER_TIMEOUT_MS)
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
