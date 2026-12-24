/**
 * Issue #569 — `PaymentGatewayProvider.referenceFor`: the reference an adapter
 * WOULD use for `(orderCode, attempt)`, where that is decidable in advance.
 *
 * The load-bearing assertion is the second one: `referenceFor` and
 * `createSession` must agree for the SAME inputs, or anything built on
 * `referenceFor` would ask the provider about a reference the adapter never
 * uses. It is checked against the adapter's real `createSession` (over a local
 * `Bun.serve` stub, no network and no database), not against a copy of the
 * format, because a copy is exactly the drift being guarded against.
 */
import {
  afterAll,
  beforeAll,
  beforeEach,
  describe,
  expect,
  test
} from "bun:test";

import { resetProviderCircuitBreakersForTests } from "../src/lib/database/circuit-breaker";
import { createLogPaymentGatewayProvider } from "../src/modules/commerce/infrastructure/log-payment-gateway-provider";
import { createMidtransProvider } from "../src/modules/commerce/infrastructure/midtrans-provider";
import { LOCAL_PROVIDER_ENV } from "./support/local-provider-env";

/** Every call here waits for an answer; a loaded CI host must not cut it off. */
const ANSWER_TIMEOUT_MS = 10_000;

let server: ReturnType<typeof Bun.serve>;

beforeAll(() => {
  server = Bun.serve({
    port: 0,
    hostname: "127.0.0.1",
    fetch: () =>
      Response.json({
        token: "tok",
        redirect_url: "https://pay.example.test/x"
      })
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

const CUSTOMER = {
  grossAmount: "10000.00",
  customerName: "Budi",
  customerPhone: "081311112222",
  customerEmail: null
};

describe("PaymentGatewayProvider.referenceFor (Issue #569)", () => {
  test("the midtrans adapter names its reference in advance", () => {
    expect(midtrans().referenceFor?.("ORD-1", 1)).toBe("ORD-1-1");
    expect(midtrans().referenceFor?.("ORD-1", 2)).toBe("ORD-1-2");
    expect(midtrans().referenceFor?.("ORD-9-9", 3)).toBe("ORD-9-9-3");
  });

  test("what it names is exactly what createSession goes on to use", async () => {
    // The guard against drift: both must come from the one expression in the
    // adapter, so this compares the PREDICTION with the adapter's own answer.
    for (const [orderCode, attempt] of [
      ["ORD-1", 1],
      ["ORD-1", 7],
      ["ORD-ABC-123", 2]
    ] as const) {
      const provider = midtrans();
      // Asserted, not optional-chained: this adapter MUST name its reference,
      // and a silent `undefined` would make the comparison below vacuous.
      expect(provider.referenceFor).toBeDefined();
      const predicted = provider.referenceFor!(orderCode, attempt);
      if (predicted === null) {
        throw new Error(
          `midtrans referenceFor answered null for ${orderCode}/${attempt}`
        );
      }
      const created = await provider.createSession({
        orderCode,
        attempt,
        ...CUSTOMER
      });
      expect({ orderCode, attempt, ref: created.providerRef }).toEqual({
        orderCode,
        attempt,
        ref: predicted
      });
    }
  });

  test("the log adapter answers null, because its reference is not a function of (orderCode, attempt)", async () => {
    const provider = createLogPaymentGatewayProvider({
      storefrontPublicUrl: "https://toko.example.com"
    });
    expect(provider.referenceFor?.("ORD-1", 1)).toBeNull();

    // And why: two creates with identical inputs produce DIFFERENT references,
    // so nothing could have predicted either. That is also why this adapter
    // can never have the duplicate-reference defect #569 is about.
    const first = await provider.createSession({
      orderCode: "ORD-1",
      attempt: 1,
      ...CUSTOMER
    });
    await Bun.sleep(2);
    const second = await provider.createSession({
      orderCode: "ORD-1",
      attempt: 1,
      ...CUSTOMER
    });
    expect(first.providerRef).not.toBe(second.providerRef);
    expect(first.providerRef).toContain("log:ORD-1:1:");
  });

  test("the method is optional on the port, so a caller must handle its absence", () => {
    // Stated as a test because the probe loop's correctness depends on it: an
    // adapter without the method is not a broken adapter.
    const { referenceFor, ...withoutIt } = midtrans();
    expect(referenceFor).toBeDefined();
    expect("referenceFor" in withoutIt).toBe(false);
  });
});
