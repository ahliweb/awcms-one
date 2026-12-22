/**
 * OTP via WhatsApp (Issue #108, contract #106/ADR-0017 D5) against a REAL
 * migrated PostgreSQL, through `tests/integration/harness.ts` - same
 * ephemeral-database world `commerce-customer-auth.integration.test.ts` (#89)
 * already exercises. Gated on `DATABASE_URL`; skips cleanly without one.
 *
 * - OTP via WhatsApp: request (login, phone, channel available) -> verify by
 *   phone -> a live bearer session, resolved against an account that already
 *   existed (created here through the ordinary e-mail register/verify flow,
 *   then logged into by phone).
 * - the real channel puts the message in the `whatsapp_delivery` queue in the
 *   OTP row's own transaction.
 * - channel unavailable for the tenant - switched off for the deployment, the
 *   `whatsapp_delivery` module disabled for this tenant, or the tenant's own
 *   `whatsappSignIn` feature off - answers
 *   `channel_unavailable`, the outcome the route maps to `409
 *   CHANNEL_UNAVAILABLE`, WITHOUT issuing an OTP row at all.
 *
 * The queue itself is `commerce-whatsapp-compat.integration.test.ts`.
 */
import {
  afterAll,
  beforeAll,
  beforeEach,
  describe,
  expect,
  test
} from "bun:test";

import { withTenantOrThrow } from "../../src/lib/database/tenant-context";
import {
  requestCustomerOtp,
  verifyCustomerOtp
} from "../../src/modules/commerce/application/customer-auth";
import { createEmailCustomerOtpChannel } from "../../src/modules/commerce/application/customer-otp-channel-adapters";
import { createWhatsappCustomerOtpChannel } from "../../src/modules/commerce/application/whatsapp-otp-channel-adapter";
import type { CustomerOtpChannel } from "../../src/modules/commerce/domain/customer-otp-channel";
import {
  getAdminSql,
  getRuntimeSql,
  integrationEnabled,
  resetDatabase,
  setupIntegrationDatabase,
  teardownIntegrationDatabase
} from "./harness";
import {
  installUsableWhatsappEnv,
  setWhatsappSignIn,
  USABLE_WHATSAPP_ENV
} from "../support/commerce-whatsapp-env";

const suite = integrationEnabled ? describe : describe.skip;

const TENANT_A = "11111111-1111-1111-1111-111111111111";
const TENANT_B = "22222222-2222-2222-2222-222222222222";

const WHATSAPP_ON = USABLE_WHATSAPP_ENV as NodeJS.ProcessEnv;
let restoreEnv = () => {};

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

suite("commerce OTP via WhatsApp (Issues #108, #394)", () => {
  beforeAll(async () => {
    restoreEnv = installUsableWhatsappEnv();
    await setupIntegrationDatabase();
  }, 120000);

  afterAll(async () => {
    restoreEnv();
    await teardownIntegrationDatabase();
  }, 60000);

  beforeEach(async () => {
    await resetDatabase();
    await seedTenant(TENANT_A, "tenant-a");
    await seedTenant(TENANT_B, "tenant-b");
    await setWhatsappSignIn(getAdminSql(), TENANT_A, true);
    await setWhatsappSignIn(getAdminSql(), TENANT_B, true);
  }, 30000);

  test("OTP via WhatsApp: an existing account (registered by e-mail) can log in by phone", async () => {
    // Create the account the ordinary e-mail way first — ADR-0017 D5 keeps
    // registration e-mail-OTP only, so WhatsApp is a LOGIN channel for an
    // account that already exists.
    const emailChannel = createEmailCustomerOtpChannel();
    const requested = await inTenant(TENANT_A, (tx) =>
      requestCustomerOtp(
        tx,
        TENANT_A,
        "Toko A",
        {
          email: "siti@example.com",
          purpose: "register",
          name: "Siti",
          phone: "081234567892"
        },
        emailChannel
      )
    );
    expect(requested.kind).toBe("sent");

    const admin = getAdminSql();
    const otpRow = await admin<{ code_hash: string }[]>`
      SELECT code_hash FROM awcms_commerce_customer_otps
      WHERE tenant_id = ${TENANT_A} AND email_normalized = 'siti@example.com'
      ORDER BY created_at DESC LIMIT 1
    `;
    expect(otpRow.length).toBe(1);

    // Verify by brute-force isn't feasible (hashed) — instead capture the
    // code the SAME way the e-mail auth integration suite does: intercept
    // the channel. Re-run the request with a capturing channel to get a
    // fresh, known code.
    let capturedCode = "";
    const capturingChannel: CustomerOtpChannel = {
      async sendOtp(_tx, request) {
        capturedCode = request.code;
        return { sent: true };
      }
    };
    const requested2 = await inTenant(TENANT_A, (tx) =>
      requestCustomerOtp(
        tx,
        TENANT_A,
        "Toko A",
        {
          email: "siti@example.com",
          purpose: "register",
          name: "Siti",
          phone: "081234567892"
        },
        capturingChannel,
        undefined,
        // Issue #513's resend window: a second request for the same
        // registration inside 60 s is a no-op that sends nothing, so ask for
        // the fresh code just past the window.
        new Date(Date.now() + 61_000)
      )
    );
    expect(requested2.kind).toBe("sent");
    expect(capturedCode).toMatch(/^\d{6}$/);

    const verified = await inTenant(TENANT_A, (tx) =>
      verifyCustomerOtp(
        tx,
        TENANT_A,
        { email: "siti@example.com", code: capturedCode, purpose: "register" },
        { clientIpHash: null, userAgentSummary: null }
      )
    );
    expect(verified.kind).toBe("success");
    if (verified.kind !== "success") return;
    expect(verified.account.phone).toBe("+6281234567892");

    // Now log in again — this time via WhatsApp, by phone, no e-mail
    // supplied at all.
    let whatsappCapturedCode = "";
    const whatsappCapturingChannel: CustomerOtpChannel = {
      async sendOtp(_tx, request) {
        whatsappCapturedCode = request.code;
        expect(request.via).toBe("whatsapp");
        expect(request.phoneNormalized).toBe("+6281234567892");
        expect(request.emailNormalized).toBeNull();
        return { sent: true };
      }
    };

    const whatsappRequested = await inTenant(TENANT_A, (tx) =>
      requestCustomerOtp(
        tx,
        TENANT_A,
        "Toko A",
        { email: "", purpose: "login", via: "whatsapp", phone: "081234567892" },
        whatsappCapturingChannel,
        undefined,
        new Date(),
        WHATSAPP_ON
      )
    );
    expect(whatsappRequested.kind).toBe("sent");
    expect(whatsappCapturedCode).toMatch(/^\d{6}$/);

    const whatsappVerified = await inTenant(TENANT_A, (tx) =>
      verifyCustomerOtp(
        tx,
        TENANT_A,
        {
          email: "",
          phone: "081234567892",
          code: whatsappCapturedCode,
          purpose: "login"
        },
        { clientIpHash: null, userAgentSummary: null }
      )
    );
    expect(whatsappVerified.kind).toBe("success");
    if (whatsappVerified.kind !== "success") return;
    expect(whatsappVerified.account.phone).toBe("+6281234567892");
    expect(whatsappVerified.token).not.toBe("");

    // And the OTP row really was keyed by phone_normalized, not e-mail.
    const phoneOtpRows = await admin<{ n: number }[]>`
      SELECT count(*)::int AS n FROM awcms_commerce_customer_otps
      WHERE tenant_id = ${TENANT_A} AND phone_normalized = '+6281234567892'
    `;
    expect(phoneOtpRows[0]!.n).toBeGreaterThan(0);
  });

  test("the real WhatsApp channel enqueues into the queue inside the same transaction as the OTP row", async () => {
    // Reuse the register/verify dance above just far enough to have a
    // real account bound to a phone.
    const emailChannel = createEmailCustomerOtpChannel();
    let code = "";
    const capture: CustomerOtpChannel = {
      async sendOtp(_tx, request) {
        code = request.code;
        return emailChannel.sendOtp(_tx, request);
      }
    };
    await inTenant(TENANT_A, (tx) =>
      requestCustomerOtp(
        tx,
        TENANT_A,
        "Toko A",
        {
          email: "rudi@example.com",
          purpose: "register",
          name: "Rudi",
          phone: "081234567893"
        },
        capture
      )
    );
    const verified = await inTenant(TENANT_A, (tx) =>
      verifyCustomerOtp(
        tx,
        TENANT_A,
        { email: "rudi@example.com", code, purpose: "register" },
        { clientIpHash: null, userAgentSummary: null }
      )
    );
    expect(verified.kind).toBe("success");

    const whatsappChannel = createWhatsappCustomerOtpChannel();
    const outcome = await inTenant(TENANT_A, (tx) =>
      requestCustomerOtp(
        tx,
        TENANT_A,
        "Toko A",
        { email: "", purpose: "login", via: "whatsapp", phone: "081234567893" },
        whatsappChannel,
        undefined,
        new Date(),
        WHATSAPP_ON
      )
    );
    expect(outcome.kind).toBe("sent");

    const admin = getAdminSql();
    const messages = await admin<{ n: number }[]>`
      SELECT count(*)::int AS n FROM awcms_whatsapp_messages
      WHERE tenant_id = ${TENANT_A} AND recipient = '+6281234567893'
        AND template_key = 'commerce.customer_otp'
    `;
    expect(messages[0]!.n).toBe(1);
  });

  /** Asks for a WhatsApp login code; the channel throws if it is ever reached. */
  async function requestUnavailable(tenantId: string, env: NodeJS.ProcessEnv) {
    const explodingChannel: CustomerOtpChannel = {
      sendOtp: () => {
        throw new Error("must not send when the channel is unavailable");
      }
    };
    const outcome = await inTenant(tenantId, (tx) =>
      requestCustomerOtp(
        tx,
        tenantId,
        "Toko A",
        { email: "", purpose: "login", via: "whatsapp", phone: "081234567894" },
        explodingChannel,
        undefined,
        new Date(),
        env
      )
    );
    const otpRows = (await getAdminSql()`
      SELECT count(*)::int AS n FROM awcms_commerce_customer_otps
      WHERE tenant_id = ${tenantId} AND phone_normalized = '+6281234567894'
    `) as { n: number }[];

    return { kind: outcome.kind, otpRows: otpRows[0]!.n };
  }

  test("channel switched off: channel_unavailable - configuration, not enumeration - before an OTP row is ever issued", async () => {
    expect(await requestUnavailable(TENANT_A, {} as NodeJS.ProcessEnv)).toEqual(
      { kind: "channel_unavailable", otpRows: 0 }
    );
  });

  test("the tenant's own switch is off: channel_unavailable and no OTP row, although the channel works", async () => {
    await setWhatsappSignIn(getAdminSql(), TENANT_A, false);

    expect(await requestUnavailable(TENANT_A, WHATSAPP_ON)).toEqual({
      kind: "channel_unavailable",
      otpRows: 0
    });
  });

  test("whatsapp_delivery disabled for ONE tenant: that tenant gets channel_unavailable and no OTP row, another tenant is served", async () => {
    await getAdminSql()`
      INSERT INTO awcms_modules (module_key, module_name)
      VALUES ('whatsapp_delivery', 'WhatsApp Delivery') ON CONFLICT DO NOTHING
    `;
    await getAdminSql()`
      INSERT INTO awcms_tenant_modules (tenant_id, module_key, enabled)
      VALUES (${TENANT_A}, 'whatsapp_delivery', false)
      ON CONFLICT (tenant_id, module_key) DO UPDATE SET enabled = false
    `;

    expect(await requestUnavailable(TENANT_A, WHATSAPP_ON)).toEqual({
      kind: "channel_unavailable",
      otpRows: 0
    });

    const served = await inTenant(TENANT_B, (tx) =>
      requestCustomerOtp(
        tx,
        TENANT_B,
        "Toko B",
        { email: "", purpose: "login", via: "whatsapp", phone: "081234567894" },
        createWhatsappCustomerOtpChannel(),
        undefined,
        new Date(),
        WHATSAPP_ON
      )
    );
    expect(served.kind).toBe("sent");
  });
});
