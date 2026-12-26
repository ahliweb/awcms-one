/**
 * Issue #566 - `commerce` dispatch and courier lookups under a provider outage,
 * against a REAL migrated PostgreSQL through `tests/integration/harness.ts`.
 * Gated on `DATABASE_URL`; skips cleanly without one. It cannot run on the
 * work machine - it is proven by `local-ci/check-cms` on the CI server.
 *
 * Unit-level proof of the breaker rules of the four provider clients is in
 * `tests/commerce-provider-outage.test.ts` (no database). Payment sessions,
 * refunds and webhooks under failure are already covered, with a real
 * database, by `commerce-payment-unknown-outcomes` and
 * `commerce-refund-unknown-outcomes` (Issues #564, #567, #569); customer Web
 * Push by `commerce-customer-push-fanout`. This file covers what those leave:
 *
 *   W  the LEGACY-mode WhatsApp dispatcher (`application/whatsapp-dispatch.ts`):
 *      a retryable failure, a permanent one, an exhausted retry budget, a
 *      breaker refusal, the pass gate, a whole batch crossing the breaker, and
 *      that no other provider is ever called;
 *   C  consent and opt-out in UPSTREAM mode: provider health never changes an
 *      enqueue decision, in either direction;
 *   S  courier lookups: a cache is served during an outage, a cold cache says
 *      "unavailable", and an outage never writes a cache row.
 *
 * No provider is real: a scripted `WhatsappProvider`, or the real client
 * against a `Bun.serve` seam on 127.0.0.1. No credential is used.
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

import {
  getProviderCircuitBreaker,
  resetProviderCircuitBreakersForTests
} from "../../src/lib/database/circuit-breaker";
import { withTenantOrThrow } from "../../src/lib/database/tenant-context";
import { dispatchWhatsappQueue } from "../../src/modules/commerce/application/whatsapp-dispatch";
import { enqueueWhatsappMessage } from "../../src/modules/commerce/application/whatsapp-enqueue";
import {
  getCourierRates,
  resolveDestination
} from "../../src/modules/commerce/application/shipping-rate-directory";
import type { WhatsappProvider } from "../../src/modules/commerce/domain/whatsapp-provider";
import type {
  ShippingRate,
  ShippingRateProvider
} from "../../src/modules/commerce/domain/shipping-rate-provider";
import {
  createRajaOngkirProvider,
  ShippingProviderCallFailedError
} from "../../src/modules/commerce/infrastructure/rajaongkir-provider";
import { createSuppression } from "../../src/modules/whatsapp-delivery/application/whatsapp-consent-directory";
import { WHATSAPP_CIRCUIT_BREAKER_KEY } from "../../src/modules/whatsapp-delivery/domain/whatsapp-config";
import { LOCAL_PROVIDER_ENV } from "../support/local-provider-env";
import { restoreProcessEnv } from "../support/restore-process-env";
import {
  getAdminSql,
  getRuntimeSql,
  integrationEnabled,
  resetDatabase,
  setupIntegrationDatabase,
  teardownIntegrationDatabase
} from "./harness";

const suite = integrationEnabled ? describe : describe.skip;

const TENANT_A = "11111111-1111-1111-1111-111111111111";
const ORIGINAL_ENV = { ...process.env };
const ONE_DAY_MS = 24 * 60 * 60 * 1000;
const THRESHOLD = 5;

async function seedTenant(id: string, code: string): Promise<void> {
  const admin = getAdminSql();
  await admin`
    INSERT INTO awcms_tenants
      (id, tenant_code, tenant_name, legal_name, status, default_locale, default_theme)
    VALUES (${id}, ${code}, ${code + " Name"}, ${code + " Legal"}, 'active', 'en', 'light')
    ON CONFLICT (id) DO NOTHING
  `;
}

function inTenant<T>(
  tenantId: string,
  fn: (tx: Bun.TransactionSQL) => Promise<T>
): Promise<T> {
  return withTenantOrThrow(getRuntimeSql(), tenantId, fn);
}

// ---------------------------------------------------------------------------
// W - the legacy-mode WhatsApp dispatcher under an outage
// ---------------------------------------------------------------------------

type LegacyRow = {
  id: string;
  status: string;
  attempts: number;
  next_attempt_at: Date | null;
  last_error: string | null;
};

async function enqueueLegacy(count: number): Promise<string[]> {
  const ids: string[] = [];
  for (let i = 0; i < count; i += 1) {
    const enqueued = await inTenant(TENANT_A, (tx) =>
      enqueueWhatsappMessage(tx, {
        tenantId: TENANT_A,
        toPhone: `+62812345678${String(i).padStart(2, "0")}`,
        templateKey: "commerce.order_paid",
        variables: {
          orderCode: `ORD-OUT-${i}`,
          total: "Rp 10.000",
          storeName: "Toko Uji"
        }
      })
    );
    expect(enqueued.enqueued).not.toBe(false);
    ids.push(enqueued.id);
  }

  return ids;
}

async function legacyRows(): Promise<LegacyRow[]> {
  return (await getAdminSql()`
    SELECT id, status, attempts::int AS attempts, next_attempt_at, last_error
    FROM awcms_commerce_whatsapp_messages
    WHERE tenant_id = ${TENANT_A}
    ORDER BY created_at, id
  `) as LegacyRow[];
}

async function attemptCount(): Promise<number> {
  const rows = (await getAdminSql()`
    SELECT count(*)::int AS n FROM awcms_commerce_whatsapp_delivery_attempts
    WHERE tenant_id = ${TENANT_A}
  `) as { n: number }[];

  return rows[0]!.n;
}

function legacyEnv(extra: Record<string, string> = {}): NodeJS.ProcessEnv {
  return {
    ...process.env,
    ...LOCAL_PROVIDER_ENV,
    COMMERCE_WHATSAPP_ENABLED: "true",
    COMMERCE_WHATSAPP_PROVIDER: "fonnte",
    COMMERCE_FONNTE_TOKEN: "test-token",
    ...extra
  } as NodeJS.ProcessEnv;
}

/** A provider that answers from a script and records every call. */
function scriptedProvider(
  answer: Awaited<ReturnType<WhatsappProvider["send"]>>
): WhatsappProvider & { calls: () => number } {
  let calls = 0;

  return {
    calls: () => calls,
    async send() {
      calls += 1;

      return answer;
    },
    async healthCheck() {
      return { ok: true };
    }
  };
}

suite(
  "commerce WhatsApp (legacy mode) dispatch under an outage (Issue #566)",
  () => {
    let seamHits = 0;
    let seamStatus = 500;
    let seam: ReturnType<typeof Bun.serve>;
    let otherHits = 0;
    let other: ReturnType<typeof Bun.serve>;

    beforeAll(async () => {
      await setupIntegrationDatabase();
      seam = Bun.serve({
        port: 0,
        hostname: "127.0.0.1",
        fetch() {
          seamHits += 1;

          return seamStatus === 200
            ? Response.json({ status: true, id: `m${seamHits}` })
            : new Response("{}", { status: seamStatus });
        }
      });
      other = Bun.serve({
        port: 0,
        hostname: "127.0.0.1",
        fetch() {
          otherHits += 1;

          return Response.json({ messages: [{ id: "wamid.other" }] });
        }
      });
    }, 120000);

    afterAll(async () => {
      seam.stop(true);
      other.stop(true);
      await teardownIntegrationDatabase();
    }, 60000);

    beforeEach(async () => {
      seamHits = 0;
      seamStatus = 500;
      otherHits = 0;
      resetProviderCircuitBreakersForTests();
      await resetDatabase();
      await seedTenant(TENANT_A, "tenant-a");
    }, 30000);

    afterEach(() => {
      restoreProcessEnv(ORIGINAL_ENV);
      resetProviderCircuitBreakersForTests();
    });

    test("W1 a retryable failure queues the message again with its attempt counted and a later due time; it is not sent and not failed", async () => {
      const [id] = await enqueueLegacy(1);
      const provider = scriptedProvider({
        ok: false,
        error: "upstream 503",
        retryable: true
      });
      const now = new Date();

      const result = await dispatchWhatsappQueue(getRuntimeSql(), TENANT_A, {
        env: legacyEnv(),
        now,
        resolveProvider: () => provider
      });

      expect(result).toMatchObject({
        claimed: 1,
        sent: 0,
        retried: 1,
        failed: 0,
        deferred: 0
      });
      const [row] = await legacyRows();
      expect(row).toMatchObject({ id, status: "queued", attempts: 1 });
      expect(row!.next_attempt_at!.getTime()).toBeGreaterThan(now.getTime());
      expect(row!.last_error).toContain("upstream 503");
      expect(await attemptCount()).toBe(1);
      expect(provider.calls()).toBe(1);
    });

    test("W2 a permanent refusal is terminal on the first attempt: failed, one attempt row, never retried", async () => {
      await enqueueLegacy(1);
      const provider = scriptedProvider({
        ok: false,
        error: "invalid target",
        retryable: false
      });

      const first = await dispatchWhatsappQueue(getRuntimeSql(), TENANT_A, {
        env: legacyEnv(),
        resolveProvider: () => provider
      });
      expect(first).toMatchObject({ claimed: 1, failed: 1, retried: 0 });

      const second = await dispatchWhatsappQueue(getRuntimeSql(), TENANT_A, {
        env: legacyEnv(),
        now: new Date(Date.now() + ONE_DAY_MS),
        resolveProvider: () => provider
      });
      expect(second.claimed).toBe(0);

      const [row] = await legacyRows();
      expect(row).toMatchObject({ status: "failed", attempts: 1 });
      expect(await attemptCount()).toBe(1);
      expect(provider.calls()).toBe(1);
    });

    test("W3 the retry budget is bounded: a retryable failure at the last allowed attempt is failed, and nothing is sent after", async () => {
      await enqueueLegacy(1);
      const provider = scriptedProvider({
        ok: false,
        error: "still down",
        retryable: true
      });
      const env = legacyEnv({ COMMERCE_WHATSAPP_SEND_MAX_RETRIES: "2" });
      let now = new Date();

      const outcomes: string[] = [];
      for (let pass = 0; pass < 5; pass += 1) {
        const result = await dispatchWhatsappQueue(getRuntimeSql(), TENANT_A, {
          env,
          now,
          resolveProvider: () => provider
        });
        outcomes.push(`${result.retried}/${result.failed}`);
        now = new Date(now.getTime() + ONE_DAY_MS);
      }

      // Two retries are scheduled, the third failure is terminal, later passes find nothing.
      expect(outcomes).toEqual(["1/0", "1/0", "0/1", "0/0", "0/0"]);
      const [row] = await legacyRows();
      expect(row).toMatchObject({ status: "failed", attempts: 3 });
      expect(provider.calls()).toBe(3);
    });

    test("W4 a breaker refusal records no attempt and spends no retry: the message goes back to queued with its attempts intact", async () => {
      await enqueueLegacy(1);
      const provider = scriptedProvider({
        ok: false,
        error: "circuit breaker is open; no attempt was made.",
        retryable: true,
        skipped: true
      });

      const result = await dispatchWhatsappQueue(getRuntimeSql(), TENANT_A, {
        env: legacyEnv(),
        resolveProvider: () => provider
      });

      expect(result).toMatchObject({
        claimed: 1,
        deferred: 1,
        retried: 0,
        failed: 0,
        sent: 0
      });
      const [row] = await legacyRows();
      expect(row).toMatchObject({ status: "queued", attempts: 0 });
      expect(row!.next_attempt_at).toBeNull();
      expect(row!.last_error).toContain("Deferred (no attempt made)");
      expect(await attemptCount()).toBe(0);
    });

    test("W5 the pass gate: an open breaker claims nothing and never resolves a provider; the backlog waits untouched", async () => {
      await enqueueLegacy(3);
      for (let i = 0; i < THRESHOLD; i += 1) {
        getProviderCircuitBreaker("commerce-whatsapp-fonnte").recordFailure(
          new Date()
        );
      }
      let resolved = 0;

      const result = await dispatchWhatsappQueue(getRuntimeSql(), TENANT_A, {
        env: legacyEnv(),
        resolveProvider: () => {
          resolved += 1;

          return scriptedProvider({ ok: true });
        }
      });

      expect(result).toMatchObject({ breakerOpen: true, claimed: 0, sent: 0 });
      expect(resolved).toBe(0);
      const rows = await legacyRows();
      expect(rows.map((row) => [row.status, row.attempts])).toEqual([
        ["queued", 0],
        ["queued", 0],
        ["queued", 0]
      ]);
      expect(await attemptCount()).toBe(0);
    });

    test("W6 a batch that crosses the breaker: five attempts fail and are counted, the rest are deferred unattempted; after recovery every message is sent once, and no other provider is ever called", async () => {
      await enqueueLegacy(8);
      const env = legacyEnv({
        COMMERCE_FONNTE_API_BASE_URL: `http://127.0.0.1:${seam.port}`,
        // The OTHER provider is fully configured too: an outage must not reach it.
        COMMERCE_META_WA_TOKEN: "test-token",
        COMMERCE_META_WA_PHONE_NUMBER_ID: "1234567890",
        COMMERCE_META_WA_API_BASE_URL: `http://127.0.0.1:${other.port}`
      });

      const outage = await dispatchWhatsappQueue(getRuntimeSql(), TENANT_A, {
        env,
        limit: 8
      });

      expect(outage).toMatchObject({
        claimed: 8,
        sent: 0,
        retried: THRESHOLD,
        deferred: 8 - THRESHOLD,
        failed: 0
      });
      expect(seamHits).toBe(THRESHOLD);
      let rows = await legacyRows();
      expect(rows.every((row) => row.status === "queued")).toBe(true);
      expect(rows.filter((row) => row.attempts === 1)).toHaveLength(THRESHOLD);
      expect(rows.filter((row) => row.attempts === 0)).toHaveLength(
        8 - THRESHOLD
      );
      expect(await attemptCount()).toBe(THRESHOLD);

      // The open window elapses (modelled by clearing the registry) and Fonnte recovers.
      resetProviderCircuitBreakersForTests();
      seamStatus = 200;
      const hitsBefore = seamHits;
      const recovered = await dispatchWhatsappQueue(getRuntimeSql(), TENANT_A, {
        env,
        limit: 25,
        now: new Date(Date.now() + ONE_DAY_MS)
      });

      expect(recovered).toMatchObject({ claimed: 8, sent: 8, failed: 0 });
      // Exactly one successful send per message: no duplicates from the retries.
      expect(seamHits - hitsBefore).toBe(8);
      rows = await legacyRows();
      expect(rows.every((row) => row.status === "sent")).toBe(true);
      // At no point did the dispatcher fall back to the other configured provider.
      expect(otherHits).toBe(0);
    });
  }
);

// ---------------------------------------------------------------------------
// C - consent and opt-out in upstream mode: provider health decides nothing
// ---------------------------------------------------------------------------

suite(
  "commerce WhatsApp (upstream mode) consent is independent of provider health (Issue #566)",
  () => {
    beforeAll(async () => {
      await setupIntegrationDatabase();
    }, 120000);

    afterAll(async () => {
      await teardownIntegrationDatabase();
    }, 60000);

    beforeEach(async () => {
      resetProviderCircuitBreakersForTests();
      await resetDatabase();
      await seedTenant(TENANT_A, "tenant-a");
      process.env.WHATSAPP_ENABLED = "true";
      process.env.WHATSAPP_PROVIDER = "log";
      process.env.WHATSAPP_RECIPIENT_HASH_KEYS = `k1:${Buffer.from(Array.from({ length: 32 }, (_, i) => (i * 13 + 7) % 251)).toString("base64")}`;
      await getAdminSql()`
      INSERT INTO awcms_commerce_store_settings (tenant_id, whatsapp_mode, whatsapp_mode_changed_at)
      VALUES (${TENANT_A}, 'upstream', now())
      ON CONFLICT (tenant_id) DO UPDATE SET whatsapp_mode = 'upstream', whatsapp_mode_changed_at = now()
    `;
    }, 30000);

    afterEach(() => {
      restoreProcessEnv(ORIGINAL_ENV);
      resetProviderCircuitBreakersForTests();
    });

    async function decide(
      phone: string,
      templateKey: "commerce.order_paid" | "commerce.campaign"
    ) {
      return inTenant(TENANT_A, (tx) =>
        enqueueWhatsappMessage(tx, {
          tenantId: TENANT_A,
          toPhone: phone,
          templateKey,
          variables:
            templateKey === "commerce.campaign"
              ? { body: "Promo akhir pekan", storeName: "Toko Uji" }
              : {
                  orderCode: "ORD-C",
                  total: "Rp 10.000",
                  storeName: "Toko Uji"
                },
          idempotencyKey: `outage-${phone}-${templateKey}-${crypto.randomUUID()}`
        })
      );
    }

    async function queueSize(): Promise<number> {
      const rows = (await getAdminSql()`
      SELECT count(*)::int AS n FROM awcms_whatsapp_messages WHERE tenant_id = ${TENANT_A}
    `) as { n: number }[];

      return rows[0]!.n;
    }

    test("C1 an opted-out number is refused and an unrelated number is still queued, with the provider healthy and with its breaker open", async () => {
      await inTenant(TENANT_A, (tx) =>
        createSuppression(tx, TENANT_A, null, {
          phone: "+6281234567890",
          reason: "manual"
        })
      );

      const healthy = {
        suppressed: await decide("+6281234567890", "commerce.order_paid"),
        other: await decide("+6281234567891", "commerce.order_paid"),
        marketing: await decide("+6281234567892", "commerce.campaign")
      };
      expect(healthy.suppressed.enqueued).toBe(false);
      expect(healthy.other.enqueued).toBe(true);
      expect(healthy.marketing).toMatchObject({
        enqueued: false,
        reason: "CONSENT_REQUIRED"
      });
      const queuedWhenHealthy = await queueSize();
      expect(queuedWhenHealthy).toBe(1);

      // The provider goes down: the shared breaker opens. Enqueue is a database
      // decision and must decide exactly the same.
      for (let i = 0; i < THRESHOLD; i += 1) {
        getProviderCircuitBreaker(WHATSAPP_CIRCUIT_BREAKER_KEY).recordFailure(
          new Date()
        );
      }
      expect(
        getProviderCircuitBreaker(WHATSAPP_CIRCUIT_BREAKER_KEY).getState(
          new Date()
        )
      ).toBe("open");

      const down = {
        suppressed: await decide("+6281234567890", "commerce.order_paid"),
        other: await decide("+6281234567893", "commerce.order_paid"),
        marketing: await decide("+6281234567894", "commerce.campaign")
      };
      expect(down.suppressed.enqueued).toBe(false);
      expect((down.suppressed as { reason?: string }).reason).toBe(
        (healthy.suppressed as { reason?: string }).reason
      );
      expect(down.other.enqueued).toBe(true);
      expect(down.marketing).toMatchObject({
        enqueued: false,
        reason: "CONSENT_REQUIRED"
      });
      // One more queued row (the unrelated number), none for the refused ones.
      expect(await queueSize()).toBe(queuedWhenHealthy + 1);
    });
  }
);

// ---------------------------------------------------------------------------
// S - courier lookups under an outage
// ---------------------------------------------------------------------------

const DISTRICT_CODE = "99.99.99";

async function seedRegionDataset(): Promise<void> {
  const admin = getAdminSql();
  const datasetRows = (await admin`
    INSERT INTO awcms_idn_region_datasets
      (dataset_code, source_type, source_repository, source_path, source_commit_sha, source_file_sha256, row_count, status, activated_at)
    VALUES ('test-dataset', 'third_party_github_repository', 'example/repo', 'dataset.csv', 'deadbeef', 'deadbeef', 4, 'active', now())
    ON CONFLICT (dataset_code) DO UPDATE SET status = 'active', activated_at = now()
    RETURNING id
  `) as { id: string }[];
  const datasetId = datasetRows[0]!.id;

  await admin`
    INSERT INTO awcms_idn_admin_regions
      (dataset_id, code, code_compact, parent_code, level, region_type, official_name, normalized_name, full_path_name, source_row_hash)
    VALUES
      (${datasetId}, '99', '99', NULL, 1, 'province', 'Kalimantan Uji', 'kalimantan uji', 'Kalimantan Uji', 'h1'),
      (${datasetId}, '99.99', '9999', '99', 2, 'regency', 'Kota Uji', 'kota uji', 'Kalimantan Uji, Kota Uji', 'h2'),
      (${datasetId}, '99.99.99', '999999', '99.99', 3, 'district', 'Sukajadi Uji', 'sukajadi uji', 'Kalimantan Uji, Kota Uji, Sukajadi Uji', 'h3'),
      (${datasetId}, ${DISTRICT_CODE}, '999999999', '99.99.99', 4, 'village', 'Sukajadi Uji', 'sukajadi uji', 'Kalimantan Uji, Kota Uji, Sukajadi Uji, Sukajadi Uji', 'h4')
    ON CONFLICT (dataset_id, code) DO NOTHING
  `;
}

const CANDIDATE = {
  id: "dest-1",
  label: "Sukajadi Uji, Kota Uji",
  provinceName: "Kalimantan Uji",
  cityName: "Kota Uji",
  districtName: "Sukajadi Uji",
  subdistrictName: null,
  zipCode: null
};

function rate(courier: string): ShippingRate {
  return {
    courier,
    service: "REG",
    name: `${courier.toUpperCase()} REG`,
    cost: "12000.00",
    etd: "2-3"
  };
}

/** A provider whose search and rate calls fail on demand and are counted. */
function flakyProvider() {
  const state = { down: false, searchCalls: 0, rateCalls: 0 };
  const provider: ShippingRateProvider = {
    async searchDestination() {
      state.searchCalls += 1;
      if (state.down) {
        throw new ShippingProviderCallFailedError("provider is down");
      }

      return [CANDIDATE];
    },
    async getRates(params) {
      state.rateCalls += 1;
      if (state.down) {
        throw new ShippingProviderCallFailedError("provider is down");
      }

      return params.couriers.map(rate);
    }
  };

  return { provider, state };
}

const RATE_PARAMS = {
  districtCode: DISTRICT_CODE,
  weightGrams: 1250,
  originId: "origin-1"
};

suite("commerce courier lookups under an outage (Issue #566)", () => {
  beforeAll(async () => {
    await setupIntegrationDatabase();
  }, 120000);

  afterAll(async () => {
    await teardownIntegrationDatabase();
  }, 60000);

  beforeEach(async () => {
    resetProviderCircuitBreakersForTests();
    await resetDatabase();
    await seedTenant(TENANT_A, "tenant-a");
    await seedRegionDataset();
  }, 30000);

  async function count(table: string): Promise<number> {
    const rows = (await getAdminSql().unsafe(
      `SELECT count(*)::int AS n FROM ${table} WHERE tenant_id = '${TENANT_A}'`
    )) as { n: number }[];

    return rows[0]!.n;
  }

  test("S1 a destination search outage resolves nothing and caches nothing; the next search after recovery resolves and caches", async () => {
    const { provider, state } = flakyProvider();
    const sql = getRuntimeSql();

    state.down = true;
    expect(
      await resolveDestination(
        sql,
        TENANT_A,
        provider,
        "rajaongkir",
        DISTRICT_CODE
      )
    ).toBeNull();
    expect(await count("awcms_commerce_courier_destinations")).toBe(0);

    state.down = false;
    expect(
      await resolveDestination(
        sql,
        TENANT_A,
        provider,
        "rajaongkir",
        DISTRICT_CODE
      )
    ).toBe("dest-1");
    expect(await count("awcms_commerce_courier_destinations")).toBe(1);
  });

  test("S2 a rate outage with a cold cache answers 'unavailable' and writes no rate; after recovery the same call succeeds", async () => {
    const { provider, state } = flakyProvider();
    const sql = getRuntimeSql();
    const params = { ...RATE_PARAMS, couriers: ["jne", "jnt"] };

    // Resolve the destination while up, so the outage is on the rate call.
    await resolveDestination(
      sql,
      TENANT_A,
      provider,
      "rajaongkir",
      DISTRICT_CODE
    );

    state.down = true;
    const during = await getCourierRates(
      sql,
      TENANT_A,
      params,
      provider,
      "rajaongkir"
    );
    expect(during.available).toBe(false);
    expect(await count("awcms_commerce_shipping_rates")).toBe(0);

    state.down = false;
    const after = await getCourierRates(
      sql,
      TENANT_A,
      params,
      provider,
      "rajaongkir"
    );
    expect(after.available).toBe(true);
    if (after.available) expect(after.options).toHaveLength(2);
    expect(await count("awcms_commerce_shipping_rates")).toBe(2);
  });

  test("S3 a warm cache is served through an outage for the couriers it holds, and the missing courier is simply absent, never invented", async () => {
    const { provider, state } = flakyProvider();
    const sql = getRuntimeSql();

    // Warm the cache for one courier only.
    const warm = await getCourierRates(
      sql,
      TENANT_A,
      { ...RATE_PARAMS, couriers: ["jne"] },
      provider,
      "rajaongkir"
    );
    expect(warm.available).toBe(true);
    const callsAfterWarm = state.rateCalls;

    state.down = true;
    const during = await getCourierRates(
      sql,
      TENANT_A,
      { ...RATE_PARAMS, couriers: ["jne", "jnt"] },
      provider,
      "rajaongkir"
    );

    expect(during.available).toBe(true);
    if (!during.available) return;
    expect(during.options.map((option) => option.courier)).toEqual(["jne"]);
    // The provider was asked once for the missing courier and failed; nothing was cached for it.
    expect(state.rateCalls).toBe(callsAfterWarm + 1);
    expect(await count("awcms_commerce_shipping_rates")).toBe(1);
  });

  test("S4 with the real RajaOngkir client: five 5xx answers open the breaker, and from then on a quote makes no request to the provider", async () => {
    let hits = 0;
    const server = Bun.serve({
      port: 0,
      hostname: "127.0.0.1",
      fetch() {
        hits += 1;

        return new Response("{}", { status: 503 });
      }
    });

    try {
      const sql = getRuntimeSql();
      // The destination is cached, so every quote goes straight to the rate call.
      await getAdminSql()`
        INSERT INTO awcms_commerce_courier_destinations (tenant_id, district_code, provider, destination_id, label)
        VALUES (${TENANT_A}, ${DISTRICT_CODE}, 'rajaongkir', 'dest-1', 'Sukajadi Uji')
      `;
      const provider = createRajaOngkirProvider({
        apiKey: "test-key",
        baseUrl: `http://127.0.0.1:${server.port}`,
        // Every quote that reaches the service waits for its answer.
        timeoutMs: 10_000,
        env: LOCAL_PROVIDER_ENV
      });
      const params = { ...RATE_PARAMS, couriers: ["jne"] };

      for (let i = 0; i < THRESHOLD; i += 1) {
        const result = await getCourierRates(
          sql,
          TENANT_A,
          params,
          provider,
          "rajaongkir"
        );
        expect(result.available).toBe(false);
      }
      expect(hits).toBe(THRESHOLD);

      const refused = await getCourierRates(
        sql,
        TENANT_A,
        params,
        provider,
        "rajaongkir"
      );
      expect(refused.available).toBe(false);
      expect(hits).toBe(THRESHOLD);
      expect(await count("awcms_commerce_shipping_rates")).toBe(0);
    } finally {
      server.stop(true);
    }
  });
});
