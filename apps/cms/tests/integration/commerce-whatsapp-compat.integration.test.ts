/**
 * Commerce's WhatsApp messages through the `whatsapp_delivery` queue, against a
 * REAL migrated PostgreSQL (Issue #392, ADR-0133 section 6; the only path since
 * issue #394, ADR-0065).
 *
 * What is proved, per kind of commerce message (customer OTP, order paid,
 * campaign) and, for document delivery, in
 * `commerce-document-delivery.integration.test.ts`:
 *
 *   - the message is ONE row in `awcms_whatsapp_messages` with the commerce
 *     template key, the registered purpose, the caller's correlation id and an
 *     idempotency key;
 *   - a refusal or suppression is returned (`enqueued: false`), never thrown,
 *     and writes no row;
 *   - the dispatcher sends a commerce message, clears an OTP at its terminal
 *     state, and a campaign dispatch tick works as `awcms_worker`.
 *
 * Gated on `DATABASE_URL` (harness).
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

import { withTenantOrThrow } from "../../src/lib/database/tenant-context";
import { createCampaign } from "../../src/modules/commerce/application/campaign-directory";
import { dispatchCampaignQueue } from "../../src/modules/commerce/application/campaign-dispatch";
import { createAccountForCustomer } from "../../src/modules/commerce/application/customer-account-store";
import { findOrCreateCustomerByPhone } from "../../src/modules/commerce/application/customer-directory";
import {
  requestCustomerOtp,
  updateMarketingConsent
} from "../../src/modules/commerce/application/customer-auth";
import { resetStoreSettings } from "../../src/modules/commerce/application/store-settings-directory";
import { resolveWhatsappCustomerOtpChannel } from "../../src/modules/commerce/application/whatsapp-otp-channel-adapter";
import { enqueueUpstreamWhatsappMessage } from "../../src/modules/commerce/application/whatsapp-upstream-enqueue";
import {
  createSuppression,
  grantMarketingConsent
} from "../../src/modules/whatsapp-delivery/application/whatsapp-consent-directory";
import { dispatchWhatsappQueue } from "../../src/modules/whatsapp-delivery/application/whatsapp-dispatch";
import {
  getAdminSql,
  getRuntimeSql,
  getWorkerRoleSql,
  integrationEnabled,
  resetDatabase,
  setupIntegrationDatabase,
  teardownIntegrationDatabase
} from "./harness";
import { setWhatsappSignIn } from "../support/commerce-whatsapp-env";

const suite = integrationEnabled ? describe : describe.skip;

const TENANT_A = "39200000-0000-4000-8000-00000000000a";
const TENANT_B = "39200000-0000-4000-8000-00000000000b";
const STAFF = "39200000-0000-4000-8000-0000000000c1";
const PHONE = "+6281234567890";

const KEY = Buffer.from(
  Array.from({ length: 32 }, (_, i) => (i * 13 + 7) % 251)
).toString("base64");

const ENV_KEYS = [
  "WHATSAPP_ENABLED",
  "WHATSAPP_PROVIDER",
  "WHATSAPP_RECIPIENT_HASH_KEYS"
] as const;
const SAVED: Record<string, string | undefined> = {};

function setEnv(over: Partial<Record<(typeof ENV_KEYS)[number], string>> = {}) {
  process.env.WHATSAPP_ENABLED = "true";
  process.env.WHATSAPP_PROVIDER = "log";
  process.env.WHATSAPP_RECIPIENT_HASH_KEYS = `k1:${KEY}`;
  for (const [name, value] of Object.entries(over)) {
    if (value === undefined) delete process.env[name];
    else process.env[name] = value;
  }
}

async function seedTenant(id: string, code: string): Promise<void> {
  await getAdminSql()`
    INSERT INTO awcms_tenants
      (id, tenant_code, tenant_name, legal_name, status, default_locale, default_theme)
    VALUES (${id}, ${code}, ${code + " Name"}, ${code + " Legal"}, 'active', 'en', 'light')
    ON CONFLICT (id) DO NOTHING
  `;
}

async function seedStaff(tenantId: string): Promise<void> {
  const admin = getAdminSql();
  const profile = (await admin`
    INSERT INTO awcms_profiles (tenant_id, profile_type, display_name)
    VALUES (${tenantId}, 'person', 'Compat Test Actor')
    RETURNING id
  `) as { id: string }[];
  const identity = (await admin`
    INSERT INTO awcms_identities (tenant_id, profile_id, login_identifier, password_hash)
    VALUES (${tenantId}, ${profile[0]!.id}, ${`compat-${tenantId}@example.test`}, 'x')
    RETURNING id
  `) as { id: string }[];
  await admin`
    INSERT INTO awcms_tenant_users (id, tenant_id, identity_id)
    VALUES (${STAFF}, ${tenantId}, ${identity[0]!.id})
    ON CONFLICT (id) DO NOTHING
  `;
}

const inTenant = <T>(
  tenantId: string,
  fn: (tx: Bun.TransactionSQL) => Promise<T>
) => withTenantOrThrow(getRuntimeSql(), tenantId, fn);

type QueueRow = {
  id: string;
  template_key: string;
  purpose: string;
  correlation_id: string | null;
  idempotency_key: string;
  recipient: string;
  status: string;
  contains_secret: boolean;
  expires_at: Date | null;
  body: string;
};

async function queueRows(tenantId: string): Promise<QueueRow[]> {
  return (await getAdminSql()`
    SELECT id, template_key, purpose, correlation_id, idempotency_key, recipient,
           status, contains_secret, expires_at, body
    FROM awcms_whatsapp_messages WHERE tenant_id = ${tenantId}
    ORDER BY created_at, id
  `) as QueueRow[];
}

const OTP_VARIABLES = {
  code: "246810",
  expiresInMinutes: "10",
  storeName: "Toko A"
};
const OTP_REQUEST = {
  tenantId: TENANT_A,
  via: "whatsapp" as const,
  emailNormalized: null,
  phoneNormalized: PHONE,
  code: OTP_VARIABLES.code,
  purpose: "login" as const,
  expiresInMinutes: 10,
  storeName: "Toko A",
  correlationId: "otp-request-1"
};

async function seedAccount(tenantId: string, phone: string, consent: boolean) {
  return inTenant(tenantId, async (tx) => {
    await findOrCreateCustomerByPhone(
      tx,
      tenantId,
      "Campaign Shopper",
      phone,
      null
    );
    const account = await createAccountForCustomer(tx, tenantId, {
      name: "Campaign Shopper",
      phone,
      emailNormalized: `${phone.replace(/\D/g, "")}@example.test`
    });
    if (consent) await updateMarketingConsent(tx, tenantId, account, true);
    return account;
  });
}

async function sendCampaign(
  tenantId: string,
  body = "Hi {{name}}, visit {{storeName}}"
) {
  const campaign = await inTenant(tenantId, (tx) =>
    createCampaign(
      tx,
      tenantId,
      STAFF,
      {
        channel: "whatsapp",
        audience: { levels: [], hasAccount: null, lastOrderSince: null },
        subject: null,
        body
      },
      "compat-campaign"
    )
  );
  await getAdminSql()`
    UPDATE awcms_commerce_campaigns SET status = 'scheduled', scheduled_at = now()
    WHERE tenant_id = ${tenantId} AND id = ${campaign.id}
  `;
  return campaign;
}

suite(
  "commerce WhatsApp messages through whatsapp_delivery (Issues #392, #394)",
  () => {
    beforeAll(async () => {
      for (const name of ENV_KEYS) SAVED[name] = process.env[name];
      await setupIntegrationDatabase();
    }, 120000);

    afterAll(async () => {
      for (const name of ENV_KEYS) {
        if (SAVED[name] === undefined) delete process.env[name];
        else process.env[name] = SAVED[name];
      }
      await teardownIntegrationDatabase();
    }, 60000);

    beforeEach(async () => {
      setEnv();
      await resetDatabase();
      await seedTenant(TENANT_A, "tenant-a");
      await seedTenant(TENANT_B, "tenant-b");
      await seedStaff(TENANT_A);
      await setWhatsappSignIn(getAdminSql(), TENANT_A, true);
    }, 30000);

    afterEach(() => setEnv());

    // -------------------------------------------------------------------------
    describe("every message goes through the port", () => {
      test("customer OTP: a `security` message that expires with the code, in the caller's transaction", async () => {
        const before = Date.now();
        const sent = await inTenant(TENANT_A, (tx) =>
          resolveWhatsappCustomerOtpChannel().sendOtp(tx, OTP_REQUEST)
        );

        expect(sent).toEqual({ sent: true });
        const rows = await queueRows(TENANT_A);
        expect(rows).toHaveLength(1);
        expect(rows[0]).toMatchObject({
          template_key: "commerce.customer_otp",
          purpose: "security",
          correlation_id: "otp-request-1",
          recipient: PHONE,
          status: "queued",
          contains_secret: true
        });
        expect(rows[0]!.body).toContain("246810");
        expect(rows[0]!.idempotency_key.startsWith("commerce:")).toBe(true);
        const ttl = rows[0]!.expires_at!.getTime() - before;
        expect(ttl).toBeGreaterThan(9 * 60_000);
        expect(ttl).toBeLessThan(11 * 60_000);
      });

      test("two OTP requests are two messages: a replayed key must never deliver the old code for the new one", async () => {
        for (const code of ["111111", "222222"]) {
          await inTenant(TENANT_A, (tx) =>
            resolveWhatsappCustomerOtpChannel().sendOtp(tx, {
              ...OTP_REQUEST,
              code,
              correlationId: "same-correlation-id"
            })
          );
        }

        const rows = await queueRows(TENANT_A);
        expect(rows).toHaveLength(2);
        expect(
          rows.map(
            (r) => r.body.includes("111111") || r.body.includes("222222")
          )
        ).toEqual([true, true]);
      });

      test("the OTP request is available on the queue's own flag", async () => {
        const outcome = await inTenant(TENANT_A, (tx) =>
          requestCustomerOtp(
            tx,
            TENANT_A,
            "Toko A",
            { email: "", phone: PHONE, purpose: "login", via: "whatsapp" },
            resolveWhatsappCustomerOtpChannel(),
            "otp-corr"
          )
        );

        expect(outcome.kind).toBe("sent");
        expect(await queueRows(TENANT_A)).toHaveLength(1);

        // And off when the queue is off, before an OTP row is issued.
        setEnv({ WHATSAPP_ENABLED: "false" });
        const off = await inTenant(TENANT_A, (tx) =>
          requestCustomerOtp(
            tx,
            TENANT_A,
            "Toko A",
            { email: "", phone: PHONE, purpose: "login", via: "whatsapp" },
            resolveWhatsappCustomerOtpChannel()
          )
        );
        expect(off.kind).toBe("channel_unavailable");
      });

      test("order paid: a `transactional` message", async () => {
        const result = await inTenant(TENANT_A, (tx) =>
          enqueueUpstreamWhatsappMessage(tx, {
            tenantId: TENANT_A,
            toPhone: PHONE,
            templateKey: "commerce.order_paid",
            variables: {
              orderCode: "BJ-77",
              total: "30000.00",
              storeName: "Toko A"
            },
            correlationId: "order-77",
            idempotencyKey: "order_paid:77"
          })
        );

        expect(result.enqueued).toBe(true);
        expect(result.bodyRendered).toContain("BJ-77");
        const rows = await queueRows(TENANT_A);
        expect(rows).toHaveLength(1);
        expect(rows[0]).toMatchObject({
          id: result.id,
          template_key: "commerce.order_paid",
          purpose: "transactional",
          correlation_id: "order-77",
          idempotency_key: "commerce:order_paid:77",
          contains_secret: false,
          expires_at: null
        });
        expect(rows[0]!.body).toBe(result.bodyRendered);
      });

      test("an idempotent replay answers the same message and queues nothing twice", async () => {
        const send = () =>
          inTenant(TENANT_A, (tx) =>
            enqueueUpstreamWhatsappMessage(tx, {
              tenantId: TENANT_A,
              toPhone: PHONE,
              templateKey: "commerce.order_paid",
              variables: {
                orderCode: "BJ-5",
                total: "1.00",
                storeName: "Toko A"
              },
              idempotencyKey: "order_paid:5"
            })
          );
        const first = await send();
        const second = await send();

        expect(second).toMatchObject({ id: first.id, enqueued: true });
        expect(await queueRows(TENANT_A)).toHaveLength(1);
      });

      test("campaigns: a consented recipient is queued as `marketing`, an unconsented one is skipped", async () => {
        const consented = await seedAccount(TENANT_A, "+6281300000011", true);
        const unrecorded = await seedAccount(TENANT_A, "+6281300000012", true);
        // The queue has its own consent store: only the first customer is opted in THERE.
        await inTenant(TENANT_A, (tx) =>
          grantMarketingConsent(tx, TENANT_A, null, {
            phone: "+6281300000011",
            source: "commerce_test"
          })
        );
        const campaign = await sendCampaign(TENANT_A);

        const tick = await dispatchCampaignQueue(getRuntimeSql(), TENANT_A, {
          correlationId: "campaign-tick"
        });

        expect(tick).toMatchObject({
          claimed: 1,
          sent: 1,
          recipientsEnqueued: 1
        });
        const rows = await queueRows(TENANT_A);
        expect(rows).toHaveLength(1);
        expect(rows[0]).toMatchObject({
          template_key: "commerce.campaign",
          purpose: "marketing",
          recipient: "+6281300000011",
          correlation_id: "campaign-tick",
          idempotency_key: `commerce:campaign:${campaign.id}:${consented.customerId}`
        });
        const recipients = (await getAdminSql()`
        SELECT customer_id, status FROM awcms_commerce_campaign_recipients
        WHERE tenant_id = ${TENANT_A} AND campaign_id = ${campaign.id}
      `) as { customer_id: string; status: string }[];
        expect(
          Object.fromEntries(recipients.map((r) => [r.customer_id, r.status]))
        ).toEqual({
          [consented.customerId]: "enqueued",
          [unrecorded.customerId]: "skipped"
        });
      }, 30000);

      test("a campaign tick runs end to end as the real awcms_worker role", async () => {
        await seedAccount(TENANT_A, "+6281300000021", true);
        await inTenant(TENANT_A, (tx) =>
          grantMarketingConsent(tx, TENANT_A, null, {
            phone: "+6281300000021",
            source: "commerce_test"
          })
        );
        await sendCampaign(TENANT_A);

        const tick = await dispatchCampaignQueue(getWorkerRoleSql(), TENANT_A, {
          correlationId: "campaign-worker-tick"
        });

        expect(tick).toMatchObject({
          claimed: 1,
          sent: 1,
          recipientsEnqueued: 1
        });
        expect(await queueRows(TENANT_A)).toHaveLength(1);
      }, 30000);

      test("the dispatcher sends a commerce message and clears the OTP code at the terminal state", async () => {
        await inTenant(TENANT_A, (tx) =>
          resolveWhatsappCustomerOtpChannel().sendOtp(tx, OTP_REQUEST)
        );
        await inTenant(TENANT_A, (tx) =>
          enqueueUpstreamWhatsappMessage(tx, {
            tenantId: TENANT_A,
            toPhone: "+6281234567891",
            templateKey: "commerce.order_paid",
            variables: { orderCode: "BJ-9", total: "9.00", storeName: "Toko A" }
          })
        );

        const result = await dispatchWhatsappQueue(
          getWorkerRoleSql(),
          TENANT_A,
          {
            env: process.env
          }
        );

        expect(result).toMatchObject({ claimed: 2, sent: 2, failed: 0 });
        const rows = await queueRows(TENANT_A);
        expect(rows.map((r) => r.status)).toEqual(["sent", "sent"]);
        const otp = rows.find(
          (r) => r.template_key === "commerce.customer_otp"
        )!;
        expect(otp.body).toBe("");
        expect(otp.body).not.toContain("246810");
      });

      test("refusals are RETURNED and write nothing: queue off, no opt-in, opted out", async () => {
        setEnv({ WHATSAPP_ENABLED: "false" });
        const off = await inTenant(TENANT_A, (tx) =>
          enqueueUpstreamWhatsappMessage(tx, {
            tenantId: TENANT_A,
            toPhone: PHONE,
            templateKey: "commerce.order_paid",
            variables: { orderCode: "X", total: "1", storeName: "T" }
          })
        );
        expect(off).toMatchObject({
          id: "",
          enqueued: false,
          reason: "DISABLED"
        });
        // A refused OTP does not break the OTP channel: it reports `sent: false`.
        expect(
          await inTenant(TENANT_A, (tx) =>
            resolveWhatsappCustomerOtpChannel().sendOtp(tx, OTP_REQUEST)
          )
        ).toEqual({ sent: false });

        setEnv();
        const noConsent = await inTenant(TENANT_A, (tx) =>
          enqueueUpstreamWhatsappMessage(tx, {
            tenantId: TENANT_A,
            toPhone: PHONE,
            templateKey: "commerce.campaign",
            variables: { body: "Promo", storeName: "T" }
          })
        );
        expect(noConsent).toMatchObject({
          enqueued: false,
          reason: "CONSENT_REQUIRED"
        });

        await inTenant(TENANT_A, (tx) =>
          createSuppression(tx, TENANT_A, null, {
            phone: PHONE,
            reason: "manual"
          })
        );
        const suppressed = await inTenant(TENANT_A, (tx) =>
          enqueueUpstreamWhatsappMessage(tx, {
            tenantId: TENANT_A,
            toPhone: PHONE,
            templateKey: "commerce.order_paid",
            variables: { orderCode: "X", total: "1", storeName: "T" }
          })
        );
        expect(suppressed).toMatchObject({
          enqueued: false,
          reason: expect.stringMatching(/^SUPPRESSED_/)
        });

        expect(await queueRows(TENANT_A)).toHaveLength(0);
      });
    });

    // -------------------------------------------------------------------------
    test("two tenants in one database each see only their own message", async () => {
      for (const tenantId of [TENANT_A, TENANT_B]) {
        await inTenant(tenantId, (tx) =>
          enqueueUpstreamWhatsappMessage(tx, {
            tenantId,
            toPhone: PHONE,
            templateKey: "commerce.order_paid",
            variables: { orderCode: "Z", total: "1.00", storeName: "T" }
          })
        );
      }

      expect(await queueRows(TENANT_A)).toHaveLength(1);
      expect(await queueRows(TENANT_B)).toHaveLength(1);
    });

    test("resetting the store settings soft-deletes the row: nothing in it outlives a reset any more", async () => {
      await getAdminSql()`
      INSERT INTO awcms_commerce_store_settings (tenant_id) VALUES (${TENANT_A})
    `;
      await inTenant(TENANT_A, (tx) => resetStoreSettings(tx, TENANT_A, STAFF));

      const rows = (await getAdminSql()`
      SELECT deleted_at FROM awcms_commerce_store_settings
      WHERE tenant_id = ${TENANT_A}
    `) as { deleted_at: Date | null }[];

      expect(rows).toHaveLength(1);
      expect(rows[0]!.deleted_at).not.toBeNull();
    });
  }
);
