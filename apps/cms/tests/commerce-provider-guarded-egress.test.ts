/**
 * Issue #719 - every request the store sends to Midtrans, RajaOngkir, Fonnte and
 * the Meta WhatsApp Cloud API goes through the core's guard for outgoing
 * requests: a redirect is refused, so the customer's data stays with the service
 * it was meant for; the time limit covers the whole answer and closes the
 * connection; an answer over the cap and an address that is not public are
 * refused.
 *
 * Real sockets on loopback, reached through the guard's own
 * `AUTH_SSO_ALLOW_INSECURE_HOSTS` list, the seam
 * `mailketing-v1-guarded-egress.test.ts` uses. What a failed call does to the
 * circuit breaker is in `commerce-provider-outage.test.ts`.
 */
import { afterEach, beforeEach, describe, expect, mock, test } from "bun:test";
import * as dns from "node:dns/promises";

import { resetProviderCircuitBreakersForTests } from "../src/lib/database/circuit-breaker";
import { createFonnteWhatsappProvider } from "../src/modules/commerce/infrastructure/fonnte-provider";
import { createMetaWhatsappProvider } from "../src/modules/commerce/infrastructure/meta-whatsapp-provider";
import { createMidtransProvider } from "../src/modules/commerce/infrastructure/midtrans-provider";
import { createRajaOngkirProvider } from "../src/modules/commerce/infrastructure/rajaongkir-provider";
import { LOCAL_PROVIDER_ENV } from "./support/local-provider-env";

const SECRET = "test-credential";
/** The limit given to a client that is expected to run into it. */
const SHORT_LIMIT_MS = 100;
/** The limit of a client that is expected to finish long before it. */
const LONG_LIMIT_MS = 10_000;
/** How long a test waits for something that should have happened already. */
const PATIENCE_MS = 4_000;

type Settings = { baseUrl: string; timeoutMs: number; env: NodeJS.ProcessEnv };

type Call = {
  name: string;
  /** What the service answers when all is well. */
  goodAnswer: Record<string, unknown>;
  start: (settings: Settings) => Promise<unknown>;
};

const midtrans = ({ baseUrl, ...rest }: Settings) =>
  createMidtransProvider({
    serverKey: SECRET,
    isProduction: false,
    snapBaseUrl: baseUrl,
    statusBaseUrl: baseUrl,
    ...rest
  });

const rajaOngkir = (settings: Settings) =>
  createRajaOngkirProvider({ apiKey: SECRET, ...settings });

const fonnte = (settings: Settings) =>
  createFonnteWhatsappProvider({ token: SECRET, ...settings });

const meta = (settings: Settings) =>
  createMetaWhatsappProvider({
    token: SECRET,
    phoneNumberId: "1234567890",
    ...settings
  });

const MESSAGE = {
  toPhone: "+6281234567890",
  templateKey: "commerce.order_paid",
  body: "Pesanan ORD-1 telah dibayar."
};

const CALLS: Call[] = [
  {
    name: "Midtrans createSession",
    goodAnswer: { token: "tok-1", redirect_url: "https://pay.example.test/x" },
    start: (settings) =>
      midtrans(settings).createSession({
        orderCode: "ORD-1",
        attempt: 1,
        grossAmount: "150000.00",
        customerName: "Budi",
        customerPhone: "+6281234567890",
        customerEmail: null
      })
  },
  {
    name: "Midtrans fetchStatus",
    goodAnswer: { status_code: "200", transaction_status: "settlement" },
    start: (settings) => midtrans(settings).fetchStatus("ORD-1-1")
  },
  {
    name: "Midtrans refund",
    goodAnswer: { status_code: "200", refund_key: "refund-leg-1" },
    start: (settings) =>
      midtrans(settings).refund!({
        providerRef: "ORD-1-1",
        amount: "1000.00",
        refundKey: "refund-leg-1",
        reason: "guarded request test"
      })
  },
  {
    name: "RajaOngkir searchDestination",
    goodAnswer: { data: [{ id: 1, label: "Sukajadi, Bandung" }] },
    start: (settings) => rajaOngkir(settings).searchDestination("Sukajadi")
  },
  {
    name: "RajaOngkir getRates",
    goodAnswer: { data: [{ code: "jne", service: "REG", cost: 12000 }] },
    start: (settings) =>
      rajaOngkir(settings).getRates({
        originId: "1",
        destinationId: "2",
        weightGrams: 1000,
        couriers: ["jne"]
      })
  },
  {
    name: "Fonnte send",
    goodAnswer: { status: true, id: "m1" },
    start: (settings) => fonnte(settings).send(MESSAGE)
  },
  {
    name: "Meta send",
    goodAnswer: { messages: [{ id: "wamid.1" }] },
    start: (settings) => meta(settings).send(MESSAGE)
  },
  {
    name: "Meta healthCheck",
    goodAnswer: { id: "1234567890" },
    start: (settings) => meta(settings).healthCheck()
  }
];

type Outcome = "answered" | "still waiting" | { error: string };

/** A thrown error and a WhatsApp client's `{ ok: false, error }` mean the same here. */
async function outcomeOf(pending: Promise<unknown>): Promise<Outcome> {
  const settled = pending.then(
    (result): Outcome => {
      const { ok, error } = result as { ok?: boolean; error?: string };

      return ok === false ? { error: String(error) } : "answered";
    },
    (error: unknown): Outcome => ({
      error: error instanceof Error ? error.message : String(error)
    })
  );

  return Promise.race([
    settled,
    Bun.sleep(PATIENCE_MS).then((): Outcome => "still waiting")
  ]);
}

const servers: ReturnType<typeof Bun.serve>[] = [];

function serve(
  answer: (request: Request) => Response | Promise<Response>
): string {
  const server = Bun.serve({ port: 0, hostname: "127.0.0.1", fetch: answer });
  servers.push(server);

  return `http://127.0.0.1:${server.port}`;
}

/** What a deployment has: the guard's list of exceptions is empty. */
const DEPLOYMENT_ENV = {} as NodeJS.ProcessEnv;

/** A copy, because `mock.module` changes the module object itself. */
const REAL_DNS = { ...dns };

beforeEach(() => {
  resetProviderCircuitBreakersForTests();
});

afterEach(() => {
  while (servers.length > 0) servers.pop()!.stop(true);
  resetProviderCircuitBreakersForTests();
});

describe.each(CALLS)("$name", ({ goodAnswer, start }) => {
  test("a redirect is refused, and the server it names sees no request", async () => {
    let redirected = 0;
    const elsewhere = serve(() => {
      redirected += 1;
      return Response.json(goodAnswer);
    });
    const baseUrl = serve(
      () =>
        new Response(null, { status: 307, headers: { location: elsewhere } })
    );

    const outcome = await outcomeOf(
      start({ baseUrl, timeoutMs: LONG_LIMIT_MS, env: LOCAL_PROVIDER_ENV })
    );

    expect(redirected).toBe(0);
    expect(outcome).toEqual({
      error: expect.stringContaining("too_many_redirects")
    });
    // The text ends up in logs and in a queue row.
    expect(JSON.stringify(outcome)).not.toContain("127.0.0.1");
    expect(JSON.stringify(outcome)).not.toContain(SECRET);
  });

  for (const [title, answer] of [
    ["an answer that never starts", () => new Promise<Response>(() => {})],
    [
      "an answer that stops halfway",
      () =>
        new Response(
          new ReadableStream({
            start(controller) {
              controller.enqueue(
                new TextEncoder().encode(JSON.stringify(goodAnswer).slice(0, 8))
              );
            }
          })
        )
    ]
  ] as const) {
    test(`${title} ends the call at its limit and closes the connection`, async () => {
      let arrived = 0;
      let closed = 0;
      const baseUrl = serve((request) => {
        arrived += 1;
        request.signal.addEventListener("abort", () => (closed += 1));
        return answer();
      });

      // On a busy machine the limit can run out before the request has reached
      // the service, and then no connection was opened that could be closed.
      // Such a call says nothing here, so the next one gets twice the time.
      for (
        let timeoutMs = SHORT_LIMIT_MS;
        arrived === 0 && timeoutMs < PATIENCE_MS / 2;
        timeoutMs *= 2
      ) {
        resetProviderCircuitBreakersForTests();
        expect(
          await outcomeOf(
            start({ baseUrl, timeoutMs, env: LOCAL_PROVIDER_ENV })
          )
        ).toEqual({ error: expect.any(String) });
      }

      const end = Date.now() + PATIENCE_MS;
      while (closed < arrived && Date.now() < end) await Bun.sleep(5);

      expect(arrived).toBeGreaterThan(0);
      expect(closed).toBe(arrived);
    });
  }

  test("a host name that is not found in time ends the call at its limit", async () => {
    mock.module("node:dns/promises", () => ({
      ...REAL_DNS,
      lookup: () => new Promise(() => {})
    }));

    try {
      expect(
        await outcomeOf(
          start({
            baseUrl: "https://provider.example.test",
            timeoutMs: SHORT_LIMIT_MS,
            env: DEPLOYMENT_ENV
          })
        )
      ).toEqual({ error: expect.stringContaining("Timed out") });
    } finally {
      mock.module("node:dns/promises", () => REAL_DNS);
    }
  });

  test("an answer over the cap is refused", async () => {
    const baseUrl = serve(() =>
      Response.json({ ...goodAnswer, padding: "x".repeat(2 * 1024 * 1024) })
    );

    expect(
      await outcomeOf(
        start({ baseUrl, timeoutMs: LONG_LIMIT_MS, env: LOCAL_PROVIDER_ENV })
      )
    ).toEqual({ error: expect.stringContaining("response_too_large") });
  });

  test("an address that is not public, or not https, is refused without a request", async () => {
    let requests = 0;
    const baseUrl = serve(() => {
      requests += 1;
      return Response.json(goodAnswer);
    });
    const at = (address: string) =>
      outcomeOf(
        start({
          baseUrl: address,
          timeoutMs: LONG_LIMIT_MS,
          env: DEPLOYMENT_ENV
        })
      );

    expect(await at(baseUrl)).toEqual({
      error: expect.stringContaining("scheme_not_allowed")
    });
    expect(await at("https://127.0.0.1")).toEqual({
      error: expect.stringContaining("blocked_address")
    });
    expect(requests).toBe(0);
  });
});
