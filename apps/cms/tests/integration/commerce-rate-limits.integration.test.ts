/**
 * The storefront's rate limits through the REAL route handlers: cases R1 to R4
 * of `docs/plan-identity-aware-rate-limit-adoption.md` section 5 (issue #600),
 * run because the AWCMS v11.0.0 sync changed how the shared counter behaves
 * under a `commerce` caller. The limiter itself is upstream's and has its own
 * suites; this file asks what a shopper, a second tenant and a staff member
 * see. World 2 of `harness.ts`: a storefront request names its tenant through
 * the `Origin` header and `awcms_tenant_domains`, as a browser's does.
 *
 * A route reads its limits when its module loads, so each case loads the routes
 * again under a query string of its own, with limits small enough to exhaust.
 */
import {
  afterAll,
  afterEach,
  beforeAll,
  beforeEach,
  describe,
  expect,
  test
} from "bun:test";
import type { APIRoute } from "astro";

import {
  createCookieJar,
  ensureHandlerDatabaseReady,
  getHandlerAdminSql,
  integrationEnabled,
  invoke,
  resetHandlerDatabase,
  teardownHandlerDatabase
} from "./harness";
import {
  checkRedisHealth,
  resetRedisClientForTests
} from "../../src/lib/redis/client";
import { resetRateLimitForTests } from "../../src/lib/security/rate-limit";
import { issueOtp } from "../../src/modules/commerce/application/customer-account-store";
import { saveStoreSettings } from "../../src/modules/commerce/application/store-settings-directory";
import { OTP_MAX_ATTEMPTS } from "../../src/modules/commerce/domain/customer-otp";
import {
  generateCustomerSessionToken,
  hashCustomerSessionToken
} from "../../src/modules/commerce/domain/customer-session-token";
import { validateStoreSettingsInput } from "../../src/modules/commerce/domain/store-settings-validation";
import { POST as authLogin } from "../../src/pages/api/v1/auth/login";
import { POST as setupInitialize } from "../../src/pages/api/v1/setup/initialize";
import { POST as vouchersPost } from "../../src/pages/api/v1/commerce/vouchers/index";

const TENANT_A = "60000000-0600-4000-8000-00000000000a";
const TENANT_B = "60000000-0600-4000-8000-00000000000b";
const ACTOR = "60000000-0600-4000-8000-0000000000ac";
const ORIGIN_A = "https://shop-a.example.test";
const ORIGIN_B = "https://shop-b.example.test";
/** Addresses of the documentation ranges (RFC 5737). */
const SHARED_ADDRESS = "192.0.2.10";
const OTHER_ADDRESS = "198.51.100.7";
/** A window no run can cross, so only the count decides. */
const ONE_YEAR_SEC = "31536000";

type Envelope = {
  success: boolean;
  data?: Record<string, unknown>;
  error?: { code: string; message: string };
};
type Routes = {
  quote: APIRoute;
  order: APIRoute;
  accountOrders: APIRoute;
  verifyOtp: APIRoute;
};

// ---------------------------------------------------------------------------
// Environment, restored after every case
// ---------------------------------------------------------------------------

const savedEnv = new Map<string, string | undefined>();

function setEnv(values: Record<string, string>): void {
  for (const [name, value] of Object.entries(values)) {
    if (!savedEnv.has(name)) savedEnv.set(name, process.env[name]);
    process.env[name] = value;
  }
}

function restoreEnv(): void {
  for (const [name, value] of savedEnv) {
    if (value === undefined) delete process.env[name];
    else process.env[name] = value;
  }
  savedEnv.clear();
}

const LIMIT_SETTINGS = [
  ["COMMERCE_STOREFRONT_RATE_LIMIT", "MAX"],
  ["COMMERCE_ORDER_CREATE_RATE_LIMIT", "MAX_PER_IP"],
  ["COMMERCE_ACCOUNT_OTP_VERIFY_RATE_LIMIT", "MAX_PER_IP"]
] as const;
let loads = 0;

/** The storefront routes with `max` requests per address and `windowSec`. */
async function routesWithLimit(
  max: number,
  windowSec: string = ONE_YEAR_SEC
): Promise<Routes> {
  loads += 1;
  for (const [family, suffix] of LIMIT_SETTINGS) {
    setEnv({
      [`${family}_${suffix}`]: String(max),
      [`${family}_WINDOW_SEC`]: windowSec
    });
  }
  const load = async (file: string, method: "GET" | "POST") => {
    const specifier = `../../src/pages/api/v1/commerce/storefront/${file}?limits=${loads}`;
    return ((await import(specifier)) as Record<string, APIRoute>)[method]!;
  };
  return {
    quote: await load("cart/quote.ts", "POST"),
    order: await load("orders/index.ts", "POST"),
    accountOrders: await load("account/orders/index.ts", "GET"),
    verifyOtp: await load("account/otp/verify.ts", "POST")
  };
}

// ---------------------------------------------------------------------------
// Fixtures
// ---------------------------------------------------------------------------

function inTenant<T>(
  tenantId: string,
  work: (tx: Bun.TransactionSQL) => Promise<T>
): Promise<T> {
  return getHandlerAdminSql().begin(async (tx) => {
    await tx`SELECT set_config('app.current_tenant_id', ${tenantId}, true)`;
    return work(tx);
  }) as Promise<T>;
}

/** An open shop with one product on sale; returns the product id. */
async function seedShop(tenantId: string, origin: string): Promise<string> {
  const admin = getHandlerAdminSql();
  const host = new URL(origin).hostname;
  await admin`
    INSERT INTO awcms_tenants (id, tenant_code, tenant_name, status)
    VALUES (${tenantId}, ${host.split(".")[0]!}, ${host}, 'active')
  `;
  await admin`
    INSERT INTO awcms_modules (module_key, module_name)
    VALUES ('commerce', 'Commerce') ON CONFLICT (module_key) DO NOTHING
  `;
  await admin`
    INSERT INTO awcms_tenant_modules (tenant_id, module_key, enabled)
    VALUES (${tenantId}, 'commerce', true)
  `;
  await admin`
    INSERT INTO awcms_tenant_domains
      (tenant_id, hostname, normalized_hostname, status, verified_at)
    VALUES (${tenantId}, ${host}, ${host}, 'active', now())
  `;
  const settings = validateStoreSettingsInput({
    storeName: "Rate limit shop",
    shipping: { selfPickup: true },
    payment: { manualQris: { active: true, mediaObjectId: null } }
  });
  if (!settings.valid) throw new Error(JSON.stringify(settings.errors));
  await inTenant(tenantId, (tx) =>
    saveStoreSettings(tx, tenantId, ACTOR, settings.value)
  );
  const product = (await admin`
    INSERT INTO awcms_commerce_products
      (tenant_id, sku, name, slug, price, stock, status)
    VALUES (${tenantId}, 'RL-1', ${`Product of ${host}`}, 'rate-limit-product',
            '10000.00', 1000, 'active')
    RETURNING id
  `) as { id: string }[];
  return product[0]!.id;
}

/** `count` signed-in shoppers; returns their session tokens. */
async function seedShoppers(
  tenantId: string,
  count: number
): Promise<string[]> {
  const admin = getHandlerAdminSql();
  const tokens: string[] = [];
  for (let n = 1; n <= count; n += 1) {
    const customer = (await admin`
      INSERT INTO awcms_commerce_customers (tenant_id, name, phone)
      VALUES (${tenantId}, ${`Shopper ${n}`}, ${`+62813000${String(n).padStart(5, "0")}`})
      RETURNING id
    `) as { id: string }[];
    const account = (await admin`
      INSERT INTO awcms_commerce_customer_accounts
        (tenant_id, customer_id, email_normalized, status, email_verified_at, history_from)
      VALUES (${tenantId}, ${customer[0]!.id}, ${`shopper${n}@example.test`},
              'active', now(), now() - interval '1 day')
      RETURNING id
    `) as { id: string }[];
    const token = generateCustomerSessionToken();
    await admin`
      INSERT INTO awcms_commerce_customer_sessions
        (tenant_id, account_id, token_hash, expires_at)
      VALUES (${tenantId}, ${account[0]!.id}, ${hashCustomerSessionToken(token)},
              now() + interval '1 day')
    `;
    tokens.push(token);
  }
  return tokens;
}

type Caller = { origin?: string; address?: string; token?: string };

/** One request from a browser behind the trusted proxy. */
function send(
  route: APIRoute,
  method: "GET" | "POST",
  caller: Caller,
  body?: unknown
) {
  return invoke<Envelope>(route, {
    method,
    path: "/api/v1/commerce/storefront",
    headers: {
      "content-type": "application/json",
      origin: caller.origin ?? ORIGIN_A,
      "x-forwarded-for": caller.address ?? SHARED_ADDRESS,
      ...(caller.token ? { authorization: `Bearer ${caller.token}` } : {})
    },
    body
  });
}

const cart = (productId: string) => ({
  lines: [{ productId, quantity: 1 }],
  shipping: { method: "self_pickup" }
});

const order = (productId: string, n: number) => ({
  ...cart(productId),
  idempotencyKey: crypto.randomUUID(),
  customer: {
    name: "Shopper",
    phone: `0813000${String(n).padStart(5, "0")}`,
    email: null
  },
  address: null,
  payment: { method: "manual_qris" }
});

function expectRefused(result: Awaited<ReturnType<typeof send>>): void {
  expect(result.status).toBe(429);
  expect(result.body.error?.code).toBe("RATE_LIMITED");
}

// ---------------------------------------------------------------------------
// A Redis server that can stop answering and come back
// ---------------------------------------------------------------------------

const HELLO_REPLY =
  "%3\r\n$6\r\nserver\r\n$5\r\nredis\r\n$5\r\nproto\r\n:3\r\n$4\r\nrole\r\n$6\r\nmaster\r\n";

/** Splits a buffered RESP request stream into whole commands and the rest. */
function readCommands(buffer: string): { commands: string[][]; rest: string } {
  const commands: string[][] = [];
  let at = 0;
  for (;;) {
    const header = /^\*(\d+)\r\n/.exec(buffer.slice(at));
    if (!header) return { commands, rest: buffer.slice(at) };
    let cursor = at + header[0].length;
    const command: string[] = [];
    for (let n = 0; n < Number(header[1]); n += 1) {
      const size = /^\$(\d+)\r\n/.exec(buffer.slice(cursor));
      if (!size) return { commands, rest: buffer.slice(at) };
      const start = cursor + size[0].length;
      const end = start + Number(size[1]);
      if (buffer.length < end + 2) return { commands, rest: buffer.slice(at) };
      command.push(buffer.slice(start, end));
      cursor = end + 2;
    }
    commands.push(command);
    at = cursor;
  }
}

/**
 * Just enough of Redis for the limiter (`SET key 0 NX PX`, `INCR`). While
 * paused it keeps the connection and the commands and answers nothing, as a
 * stalled server does; `resume()` answers them late and in order.
 */
function startPausableRedis() {
  const counters = new Map<string, number>();
  const late: (() => void)[] = [];
  let paused = false;

  const reply = (command: string[]): string => {
    const [name = "", key = ""] = command;
    switch (name.toUpperCase()) {
      case "HELLO":
        return HELLO_REPLY;
      case "PING":
        return "+PONG\r\n";
      case "SET":
        if (counters.has(key)) return "_\r\n";
        counters.set(key, 0);
        return "+OK\r\n";
      case "INCR": {
        const next = (counters.get(key) ?? 0) + 1;
        counters.set(key, next);
        return `:${next}\r\n`;
      }
      default:
        return "+OK\r\n";
    }
  };

  const server = Bun.listen<{ rest: string }>({
    hostname: "127.0.0.1",
    port: 0,
    socket: {
      open(socket) {
        socket.data = { rest: "" };
      },
      data(socket, chunk) {
        const { commands, rest } = readCommands(
          socket.data.rest + chunk.toString("latin1")
        );
        socket.data.rest = rest;
        for (const command of commands) {
          const answer = () => void socket.write(reply(command));
          if (paused) late.push(answer);
          else answer();
        }
      }
    }
  });

  return {
    url: `redis://127.0.0.1:${server.port}`,
    counted: () => [...counters.values()].reduce((sum, n) => sum + n, 0),
    pause: () => void (paused = true),
    resume: () => {
      paused = false;
      for (const answer of late.splice(0)) answer();
    },
    stop: () => server.stop(true)
  };
}

type TestRedis = ReturnType<typeof startPausableRedis>;

function useRedis(url: string): void {
  setEnv({
    REDIS_ENABLED: "true",
    REDIS_URL: url,
    // Far above the limiter's own command timeout, so a request that waited for
    // the connection instead of that timeout is plain to see.
    REDIS_CONNECTION_TIMEOUT_MS: "30000"
  });
  resetRedisClientForTests();
}

/**
 * Runs `work` against a connected `redis`. It waits for the connection first:
 * a command sent before it exists fails, and the limiter then lets the request
 * through uncounted.
 */
async function withRedis(
  work: (redis: TestRedis) => Promise<void>
): Promise<void> {
  const redis = startPausableRedis();
  try {
    useRedis(redis.url);
    for (let n = 0; (await checkRedisHealth()).status !== "healthy"; n += 1) {
      if (n === 200) throw new Error("the test Redis is not reachable");
      await Bun.sleep(10);
    }
    await work(redis);
  } finally {
    resetRedisClientForTests();
    redis.stop();
  }
}

/** A request may wait for the 250 ms command timeout, never for the server. */
const OUTAGE_CEILING_MS = 5_000;

async function timed<T>(work: () => Promise<T>): Promise<[T, number]> {
  const start = performance.now();
  const result = await work();
  return [result, performance.now() - start];
}

// ---------------------------------------------------------------------------

const suite = integrationEnabled ? describe : describe.skip;
let ready = false;

/** The harness skips loudly when `DATABASE_URL` holds no migrated schema. */
function onReadyDatabase(name: string, work: () => Promise<void>): void {
  test(
    name,
    async () => {
      if (ready) await work();
    },
    60_000
  );
}

/**
 * Section 5.1 of the plan: counting in the process and counting in Redis are
 * two code paths of the limiter, and a shopper must see the same from both.
 */
function inBothShapes(name: string, work: () => Promise<void>): void {
  onReadyDatabase(`${name} (counted in the process)`, work);
  onReadyDatabase(`${name} (counted in Redis)`, () =>
    withRedis(async (redis) => {
      await work();
      expect(redis.counted()).toBeGreaterThan(0);
    })
  );
}

suite("commerce rate limits through the route handlers (issue #600)", () => {
  beforeAll(async () => {
    ready = await ensureHandlerDatabaseReady();
  }, 120_000);

  beforeEach(async () => {
    if (!ready) return;
    await resetHandlerDatabase();
    resetRateLimitForTests();
    setEnv({
      REDIS_ENABLED: "false",
      TRUSTED_PROXY_ENABLED: "true",
      TRUSTED_PROXY_HOP_COUNT: "1"
    });
  }, 60_000);

  afterEach(() => {
    restoreEnv();
    resetRedisClientForTests();
    resetRateLimitForTests();
  });

  afterAll(async () => {
    await teardownHandlerDatabase();
  }, 60_000);

  inBothShapes(
    "R1: shoppers behind one address share one allowance per route",
    async () => {
      const productId = await seedShop(TENANT_A, ORIGIN_A);
      const shoppers = await seedShoppers(TENANT_A, 21);
      const routes = await routesWithLimit(20);

      for (const token of shoppers.slice(0, 20)) {
        const quoted = await send(
          routes.quote,
          "POST",
          { token },
          cart(productId)
        );
        expect(quoted.status).toBe(200);
        // A bucket of its own: the quotes above took nothing from it.
        const listed = await send(routes.accountOrders, "GET", { token });
        expect(listed.status).toBe(200);
      }

      const late = { token: shoppers[20]! };
      expectRefused(await send(routes.quote, "POST", late, cart(productId)));
      // The account list is signed in, and is still counted by address alone.
      expectRefused(await send(routes.accountOrders, "GET", late));

      // An entry the client wrote itself does not buy a new bucket.
      const forged = { ...late, address: `203.0.113.99, ${SHARED_ADDRESS}` };
      expectRefused(await send(routes.accountOrders, "GET", forged));

      const elsewhere = { ...late, address: OTHER_ADDRESS };
      expect((await send(routes.accountOrders, "GET", elsewhere)).status).toBe(
        200
      );
    }
  );

  onReadyDatabase(
    "R1: the addresses of one IPv6 network share one allowance, as in the core",
    async () => {
      const productId = await seedShop(TENANT_A, ORIGIN_A);
      const routes = await routesWithLimit(1);
      // Addresses of the documentation range (RFC 3849).
      const quoteFrom = (address: string) =>
        send(routes.quote, "POST", { address }, cart(productId));

      expect((await quoteFrom("2001:db8:0:1::1")).status).toBe(200);
      expectRefused(await quoteFrom("2001:db8:0:1::2"));
      expect((await quoteFrom("2001:db8:0:2::1")).status).toBe(200);
    }
  );

  inBothShapes(
    "R2: an address that spent its allowance at one shop is refused at the next shop too",
    async () => {
      // Observed, not wished for: the buckets of an anonymous route carry the
      // address and no tenant. A change of that rule changes this case.
      const productA = await seedShop(TENANT_A, ORIGIN_A);
      const productB = await seedShop(TENANT_B, ORIGIN_B);
      const routes = await routesWithLimit(2);

      for (let n = 0; n < 2; n += 1) {
        const quoted = await send(routes.quote, "POST", {}, cart(productA));
        expect(quoted.status).toBe(200);
      }
      const refused = await send(
        routes.quote,
        "POST",
        { origin: ORIGIN_B },
        cart(productB)
      );

      expectRefused(refused);
      const seen = JSON.stringify([
        refused.body,
        Object.fromEntries(refused.response.headers)
      ]);
      expect(seen).not.toContain(TENANT_A);
      expect(seen).not.toContain("shop-a");

      const elsewhere = { origin: ORIGIN_B, address: OTHER_ADDRESS };
      expect(
        (await send(routes.quote, "POST", elsewhere, cart(productB))).status
      ).toBe(200);
      // An admitted request still reads its own shop only.
      const foreign = await send(
        routes.quote,
        "POST",
        elsewhere,
        cart(productA)
      );
      expect(JSON.stringify(foreign.body)).not.toContain("shop-a");
    }
  );

  inBothShapes(
    "R3: the refusal names a wait inside the window, and the retry after it is admitted",
    async () => {
      const productId = await seedShop(TENANT_A, ORIGIN_A);
      const windowMs = 2_000;
      const routes = await routesWithLimit(1, String(windowMs / 1000));

      // Windows counted in Redis start at fixed times. Begin with a new one, so
      // that both requests fall into it.
      await Bun.sleep(windowMs - (Date.now() % windowMs));
      // An invalid cart is counted as well, and needs no database.
      expect((await send(routes.quote, "POST", {}, {})).status).toBe(400);
      const refused = await send(routes.quote, "POST", {}, cart(productId));

      expectRefused(refused);
      const wait = Number(refused.response.headers.get("retry-after"));
      expect(wait).toBeGreaterThanOrEqual(1);
      expect(wait).toBeLessThanOrEqual(2);

      await Bun.sleep(wait * 1000);
      expect(
        (await send(routes.quote, "POST", {}, cart(productId))).status
      ).toBe(200);
    }
  );

  onReadyDatabase(
    "R4: with Redis refusing connections, checkout and sign-in still complete",
    async () => {
      const productId = await seedShop(TENANT_A, ORIGIN_A);
      await seedShoppers(TENANT_A, 1);
      const routes = await routesWithLimit(1);
      // Port 1 (tcpmux): nothing listens there.
      useRedis("redis://127.0.0.1:1");
      expect((await checkRedisHealth()).status).toBe("unhealthy");

      for (let n = 1; n <= 3; n += 1) {
        const [quoted, quoteMs] = await timed(() =>
          send(routes.quote, "POST", {}, cart(productId))
        );
        expect(quoted.status).toBe(200);
        expect(quoteMs).toBeLessThan(OUTAGE_CEILING_MS);
        const placed = await send(
          routes.order,
          "POST",
          {},
          order(productId, 100 + n)
        );
        expect(placed.status).toBe(201);
      }

      const email = "shopper1@example.test";
      const verify = (code: string) =>
        send(routes.verifyOtp, "POST", {}, { email, code, purpose: "login" });
      const issue = () =>
        inTenant(TENANT_A, (tx) =>
          issueOtp(tx, TENANT_A, email, "login", null, new Date())
        );

      // The limiter counts nothing now. The code's own attempt counter is in
      // PostgreSQL and still ends the guessing, even for the right code.
      const guessed = await issue();
      const wrong = guessed.code === "000000" ? "000001" : "000000";
      for (let n = 0; n < OTP_MAX_ATTEMPTS; n += 1) {
        expect((await verify(wrong)).body.error?.code).toBe("OTP_INVALID");
      }
      expect((await verify(guessed.code)).body.error?.code).toBe("OTP_INVALID");

      const fresh = await issue();
      expect((await verify(fresh.code)).status).toBe(200);
    }
  );

  onReadyDatabase(
    "R4: a stalled Redis lets requests through within the command timeout, and counts again when it returns",
    async () => {
      const productId = await seedShop(TENANT_A, ORIGIN_A);
      const routes = await routesWithLimit(2);
      const quote = () => send(routes.quote, "POST", {}, cart(productId));

      await withRedis(async (redis) => {
        expect((await quote()).status).toBe(200);
        expect((await quote()).status).toBe(200);
        expectRefused(await quote());
        expect(redis.counted()).toBe(3);

        redis.pause();
        const [stalled, stalledMs] = await timed(quote);
        expect(stalled.status).toBe(200);
        expect(stalledMs).toBeLessThan(OUTAGE_CEILING_MS);
        expect((await checkRedisHealth()).status).toBe("unhealthy");
        expect(redis.counted()).toBe(3);

        // The same connection: nothing was restarted. The late answers include
        // the hit of the stalled request.
        redis.resume();
        expectRefused(await quote());
        expect(redis.counted()).toBe(5);
      });
    }
  );

  onReadyDatabase(
    "a commerce staff write is charged to the person by the route factory, and only refused in enforce mode",
    async () => {
      const password = "integration-test-owner-password";
      const loginIdentifier = "owner@example.com";
      const setup = await invoke<{ data: { tenantId: string } }>(
        setupInitialize,
        {
          method: "POST",
          path: "/api/v1/setup/initialize",
          headers: { "content-type": "application/json" },
          body: {
            tenantName: "Acme",
            tenantCode: "acme",
            officeCode: "hq",
            officeName: "HQ",
            ownerLoginIdentifier: loginIdentifier,
            ownerPassword: password,
            ownerDisplayName: "Owner"
          }
        }
      );
      const tenantId = setup.body.data.tenantId;
      const login = await invoke<{ data: { token: string } }>(authLogin, {
        method: "POST",
        path: "/api/v1/auth/login",
        headers: {
          "content-type": "application/json",
          "x-awcms-tenant-id": tenantId
        },
        body: { loginIdentifier, password },
        cookies: createCookieJar()
      });
      const createVoucher = (code: string) =>
        invoke<Envelope>(vouchersPost, {
          method: "POST",
          path: "/api/v1/commerce/vouchers",
          headers: {
            "content-type": "application/json",
            "x-awcms-tenant-id": tenantId,
            authorization: `Bearer ${login.body.data.token}`
          },
          body: {
            code,
            name: code,
            type: "nominal",
            value: "1000.00",
            startsAt: "2026-01-01T00:00:00Z",
            endsAt: "2030-01-01T00:00:00Z"
          }
        });

      setEnv({
        ROUTE_WRITE_RATE_LIMIT_MAX: "1",
        ROUTE_RATE_LIMIT_MODE: "report"
      });
      expect((await createVoucher("REPORT1")).status).toBe(201);
      expect((await createVoucher("REPORT2")).status).toBe(201);

      setEnv({ ROUTE_RATE_LIMIT_MODE: "enforce" });
      resetRateLimitForTests();
      expect((await createVoucher("ENFORCE1")).status).toBe(201);
      const refused = await createVoucher("ENFORCE2");
      expectRefused(refused);
      expect(
        Number(refused.response.headers.get("retry-after"))
      ).toBeGreaterThanOrEqual(1);

      const codes = (await getHandlerAdminSql()`
        SELECT code FROM awcms_commerce_vouchers
        WHERE tenant_id = ${tenantId} ORDER BY code
      `) as { code: string }[];
      expect(codes.map((row) => row.code)).toEqual([
        "ENFORCE1",
        "REPORT1",
        "REPORT2"
      ]);
    }
  );
});
