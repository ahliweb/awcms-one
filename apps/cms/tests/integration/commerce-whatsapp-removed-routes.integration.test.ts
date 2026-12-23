/**
 * The three WhatsApp operations commerce no longer serves, and the storefront's
 * WhatsApp flag, through the REAL route handlers (issue #394, ADR-0065 D4/D5).
 * WORLD 2 (see `harness.ts`): runs against the migrated `DATABASE_URL` database;
 * skips cleanly when it is not migrated.
 *
 *   - `GET .../whatsapp/messages` answers `308` to `/api/v1/whatsapp/diagnostics`
 *     and `GET`/`POST .../whatsapp/mode` answer `410 WHATSAPP_MODE_REMOVED`, but
 *     only to a caller the old operation would have served: the guard runs first;
 *   - none of them reads the request: a query, a body, an `Idempotency-Key` or a
 *     missing step-up changes nothing, and nothing is written;
 *   - `whatsappOtpEnabled` and the OTP request give one answer per tenant.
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
  installUsableWhatsappEnv,
  setProcessEnv,
  setWhatsappSignIn
} from "../support/commerce-whatsapp-env";
import { hashSessionToken } from "../../src/lib/auth/session-token";
import { POST as postOtpRequest } from "../../src/pages/api/v1/commerce/storefront/account/otp/request";
import { GET as getStoreSettings } from "../../src/pages/api/v1/commerce/store-settings/public";
import { GET as getMessages } from "../../src/pages/api/v1/commerce/whatsapp/messages/index";
import {
  GET as getMode,
  POST as postMode
} from "../../src/pages/api/v1/commerce/whatsapp/mode";

type Envelope = {
  success: boolean;
  data?: { whatsappOtpEnabled?: boolean };
  error?: { code: string };
};
type Principal = { tenantId: string; token: string };

const TENANT_A = "39410000-0000-4000-8000-00000000000a";
const TENANT_B = "39410000-0000-4000-8000-00000000000b";

const ALIASES: {
  name: string;
  handler: APIRoute;
  method: string;
  path: string;
  permission: string;
}[] = [
  {
    name: "GET /whatsapp/messages",
    handler: getMessages,
    method: "GET",
    path: "/api/v1/commerce/whatsapp/messages",
    permission: "commerce.whatsapp.read"
  },
  {
    name: "GET /whatsapp/mode",
    handler: getMode,
    method: "GET",
    path: "/api/v1/commerce/whatsapp/mode",
    permission: "commerce.whatsapp_mode.read"
  },
  {
    name: "POST /whatsapp/mode",
    handler: postMode,
    method: "POST",
    path: "/api/v1/commerce/whatsapp/mode",
    permission: "commerce.whatsapp_mode.manage"
  }
];

let counter = 0;

async function seedTenant(id: string, code: string): Promise<void> {
  await getHandlerAdminSql()`
    INSERT INTO awcms_tenants
      (id, tenant_code, tenant_name, legal_name, status, default_locale, default_theme)
    VALUES (${id}, ${code}, ${code}, ${code}, 'active', 'en', 'light')
    ON CONFLICT (id) DO NOTHING
  `;
}

/** A tenant user holding ONLY the given permission keys, with a live session and no step-up. */
async function seedPrincipal(
  tenantId: string,
  permissions: string[]
): Promise<Principal> {
  const admin = getHandlerAdminSql();
  counter += 1;
  const label = `alias-${counter}`;
  const [profile] = (await admin`
    INSERT INTO awcms_profiles (tenant_id, profile_type, display_name)
    VALUES (${tenantId}, 'person', ${label}) RETURNING id
  `) as { id: string }[];
  const [identity] = (await admin`
    INSERT INTO awcms_identities (tenant_id, profile_id, login_identifier, password_hash)
    VALUES (${tenantId}, ${profile!.id}, ${`${label}@example.test`}, 'x') RETURNING id
  `) as { id: string }[];
  const [user] = (await admin`
    INSERT INTO awcms_tenant_users (tenant_id, identity_id)
    VALUES (${tenantId}, ${identity!.id}) RETURNING id
  `) as { id: string }[];
  const [role] = (await admin`
    INSERT INTO awcms_roles (tenant_id, role_code, role_name)
    VALUES (${tenantId}, ${label}, ${label}) RETURNING id
  `) as { id: string }[];
  for (const key of permissions) {
    const [moduleKey, activityCode, action] = key.split(".");
    const granted = (await admin`
      INSERT INTO awcms_role_permissions (tenant_id, role_id, permission_id)
      SELECT ${tenantId}, ${role!.id}, id FROM awcms_permissions
      WHERE module_key = ${moduleKey!} AND activity_code = ${activityCode!}
        AND action = ${action!}
      RETURNING permission_id
    `) as unknown[];
    if (granted.length !== 1) throw new Error(`${key} is not seeded`);
  }
  await admin`
    INSERT INTO awcms_access_policies (tenant_id, tenant_user_id, role_id, scope_type, scope_id)
    VALUES (${tenantId}, ${user!.id}, ${role!.id}, 'tenant', ${tenantId})
  `;
  const token = `it-token-${label}-${Date.now()}`;
  await admin`
    INSERT INTO awcms_sessions (tenant_id, identity_id, token_hash, expires_at)
    VALUES (${tenantId}, ${identity!.id}, ${hashSessionToken(token)}, ${new Date(Date.now() + 3_600_000)})
  `;

  return { tenantId, token };
}

function call(
  alias: Pick<(typeof ALIASES)[number], "handler" | "method" | "path">,
  who: { tenantId: string; token?: string },
  extra: {
    query?: string;
    body?: unknown;
    headers?: Record<string, string>;
  } = {}
) {
  return invoke<Envelope>(alias.handler, {
    method: alias.method,
    path: `${alias.path}${extra.query ?? ""}`,
    headers: {
      "x-awcms-tenant-id": who.tenantId,
      ...(who.token ? { authorization: `Bearer ${who.token}` } : {}),
      ...(extra.body === undefined
        ? {}
        : { "content-type": "application/json" }),
      ...extra.headers
    },
    ...(extra.body === undefined ? {} : { body: extra.body }),
    cookies: createCookieJar()
  });
}

const suite = integrationEnabled ? describe : describe.skip;

suite("the removed commerce WhatsApp operations (issue #394)", () => {
  let handlerReady = false;

  beforeAll(async () => {
    handlerReady = await ensureHandlerDatabaseReady();
  });

  afterAll(async () => {
    await teardownHandlerDatabase();
  });

  beforeEach(async () => {
    if (!handlerReady) return;
    await resetHandlerDatabase();
    await seedTenant(TENANT_A, "alias-a");
    await seedTenant(TENANT_B, "alias-b");
  });

  const run = (name: string, fn: () => Promise<void>) =>
    test(name, async () => {
      if (!handlerReady) {
        console.warn(`[skip] ${name}: handler database is not migrated.`);
        return;
      }
      await fn();
    });

  for (const alias of ALIASES) {
    run(`${alias.name}: the guard runs first (401, 403)`, async () => {
      const everythingElse = ALIASES.map((other) => other.permission).filter(
        (permission) => permission !== alias.permission
      );
      const other = await seedPrincipal(TENANT_A, everythingElse);
      const holder = await seedPrincipal(TENANT_A, [alias.permission]);

      const anonymous = await call(alias, { tenantId: TENANT_A });
      expect(anonymous.status).toBe(401);
      expect(anonymous.response.headers.get("location")).toBeNull();

      const denied = await call(alias, other);
      expect(denied.status).toBe(403);
      expect(denied.response.headers.get("location")).toBeNull();
      expect(denied.body.error?.code).not.toBe("WHATSAPP_MODE_REMOVED");

      const crossed = await call(alias, { ...holder, tenantId: TENANT_B });
      expect([401, 403]).toContain(crossed.status);
    });
  }

  run(
    "GET /whatsapp/messages redirects with an empty body and forwards no query",
    async () => {
      const reader = await seedPrincipal(TENANT_A, ["commerce.whatsapp.read"]);

      for (const query of ["", "?status=failed&cursor=abc&next=//evil.test"]) {
        const response = await call(ALIASES[0]!, reader, { query });

        expect(response.status).toBe(308);
        expect(response.response.headers.get("location")).toBe(
          "/api/v1/whatsapp/diagnostics"
        );
        expect(response.body).toBeUndefined();
      }
    }
  );

  run(
    "GET and POST /whatsapp/mode answer 410 WHATSAPP_MODE_REMOVED whatever is sent, and write nothing",
    async () => {
      const reader = await seedPrincipal(TENANT_A, [
        "commerce.whatsapp_mode.read"
      ]);
      const manager = await seedPrincipal(TENANT_A, [
        "commerce.whatsapp_mode.manage"
      ]);
      const answers = [
        await call(ALIASES[1]!, reader),
        await call(ALIASES[1]!, reader, { query: "?to=legacy" }),
        // No step-up, no Idempotency-Key, no body.
        await call(ALIASES[2]!, manager),
        // The old request, and one the old validator refused with 400.
        await call(ALIASES[2]!, manager, {
          body: { to: "legacy", reason: "x", force: true },
          headers: { "idempotency-key": "alias-key-1" }
        }),
        await call(ALIASES[2]!, manager, { body: { unknown: true } })
      ];

      for (const answer of answers) {
        expect(answer.status).toBe(410);
        expect(answer.body).toMatchObject({
          success: false,
          error: { code: "WHATSAPP_MODE_REMOVED" }
        });
      }

      const [written] = (await getHandlerAdminSql()`
        SELECT
          (SELECT count(*)::int FROM awcms_idempotency_keys WHERE tenant_id = ${TENANT_A}) AS keys,
          (SELECT count(*)::int FROM awcms_audit_events
            WHERE tenant_id = ${TENANT_A} AND action LIKE 'whatsapp_mode.%') AS audits,
          (SELECT count(*)::int FROM awcms_commerce_store_settings WHERE tenant_id = ${TENANT_A}) AS settings
      `) as { keys: number; audits: number; settings: number }[];
      expect(written).toEqual({ keys: 0, audits: 0, settings: 0 });
    }
  );

  describe("whatsappOtpEnabled and the OTP request give one answer per tenant", () => {
    let restoreEnv = () => {};

    beforeEach(async () => {
      restoreEnv = installUsableWhatsappEnv();
      if (!handlerReady) return;
      for (const tenantId of [TENANT_A, TENANT_B]) {
        await setWhatsappSignIn(getHandlerAdminSql(), tenantId, true);
      }
    });

    afterEach(() => restoreEnv());

    const settingsFor = async (who: Principal) => {
      const response = await call(
        {
          handler: getStoreSettings,
          method: "GET",
          path: "/api/v1/commerce/store-settings/public"
        },
        who
      );
      expect(response.status).toBe(200);

      return response.body.data!.whatsappOtpEnabled;
    };

    /** The public OTP request of the storefront mapped to `tenantId`, and the OTP rows it left. */
    const requestOtp = async (tenantId: string, host: string) => {
      await getHandlerAdminSql()`
        INSERT INTO awcms_tenant_domains
          (tenant_id, hostname, normalized_hostname, status, verified_at)
        VALUES (${tenantId}, ${host}, ${host}, 'active', now())
      `;
      const response = await invoke<Envelope>(postOtpRequest, {
        method: "POST",
        path: "/api/v1/commerce/storefront/account/otp/request",
        headers: {
          "content-type": "application/json",
          origin: `https://${host}`
        },
        body: { purpose: "login", via: "whatsapp", phone: "081234567894" }
      });
      const [otps] = (await getHandlerAdminSql()`
        SELECT count(*)::int AS n FROM awcms_commerce_customer_otps
        WHERE tenant_id = ${tenantId}
      `) as { n: number }[];

      return {
        status: response.status,
        code: response.body.error?.code,
        otps: otps!.n
      };
    };

    run(
      "a working channel is not enough: a tenant that did not turn WhatsApp sign-in on is not offered it and gets no code",
      async () => {
        const a = await seedPrincipal(TENANT_A, ["commerce.settings.read"]);
        const b = await seedPrincipal(TENANT_B, ["commerce.settings.read"]);
        // No row at all: what every tenant that never opened "Features" has.
        await getHandlerAdminSql()`
          DELETE FROM awcms_module_settings WHERE tenant_id = ${TENANT_A}
        `;

        expect(await settingsFor(a)).toBe(false);
        expect(await requestOtp(TENANT_A, "a.alias.test")).toEqual({
          status: 409,
          code: "CHANNEL_UNAVAILABLE",
          otps: 0
        });
        expect(await settingsFor(b)).toBe(true);
        expect(await requestOtp(TENANT_B, "b.alias.test")).toEqual({
          status: 200,
          code: undefined,
          otps: 1
        });
      }
    );

    run(
      "false for the tenant with whatsapp_delivery disabled, true for another; false for both once the channel is off",
      async () => {
        const a = await seedPrincipal(TENANT_A, ["commerce.settings.read"]);
        const b = await seedPrincipal(TENANT_B, ["commerce.settings.read"]);
        await getHandlerAdminSql()`
          INSERT INTO awcms_modules (module_key, module_name)
          VALUES ('whatsapp_delivery', 'WhatsApp Delivery') ON CONFLICT DO NOTHING
        `;
        await getHandlerAdminSql()`
          INSERT INTO awcms_tenant_modules (tenant_id, module_key, enabled)
          VALUES (${TENANT_A}, 'whatsapp_delivery', false)
          ON CONFLICT (tenant_id, module_key) DO UPDATE SET enabled = false
        `;

        expect(await settingsFor(a)).toBe(false);
        expect(await settingsFor(b)).toBe(true);
        expect(await requestOtp(TENANT_A, "a.alias.test")).toEqual({
          status: 409,
          code: "CHANNEL_UNAVAILABLE",
          otps: 0
        });
        expect(await requestOtp(TENANT_B, "b.alias.test")).toEqual({
          status: 200,
          code: undefined,
          otps: 1
        });

        process.env.WHATSAPP_ENABLED = "false";
        expect(await settingsFor(b)).toBe(false);
      }
    );

    run(
      "WHATSAPP_PROVIDER=meta: not offered, and refused before an OTP row, while the templates have no identity (issue #675)",
      async () => {
        const a = await seedPrincipal(TENANT_A, ["commerce.settings.read"]);
        process.env.WHATSAPP_PROVIDER = "meta";

        expect(await settingsFor(a)).toBe(false);
        expect(await requestOtp(TENANT_A, "a.alias.test")).toEqual({
          status: 409,
          code: "CHANNEL_UNAVAILABLE",
          otps: 0
        });
      }
    );

    run(
      "a tenant with a default number of its own is served whatever the deployment's provider is, while such numbers are allowed; its neighbor is not",
      async () => {
        const a = await seedPrincipal(TENANT_A, ["commerce.settings.read"]);
        const b = await seedPrincipal(TENANT_B, ["commerce.settings.read"]);
        const admin = getHandlerAdminSql();
        // An unofficial provider's device cannot be connected without one.
        await admin`
          INSERT INTO awcms_channel_provider_risk_acknowledgements
            (tenant_id, provider, tenant_user_id, text_version, text_sha256)
          SELECT ${TENANT_A}, 'starsender', id, 'fixture', ${"0".repeat(64)}
          FROM awcms_tenant_users WHERE tenant_id = ${TENANT_A}
        `;
        await admin`
          WITH account AS (
            INSERT INTO awcms_channel_accounts
              (tenant_id, provider, account_kind, external_id, display_name, auth_mode, status)
            VALUES (${TENANT_A}, 'starsender', 'device', '4000000001', 'device', 'device_key', 'connected')
            RETURNING id
          )
          INSERT INTO awcms_whatsapp_sender_policies (tenant_id, default_sender_account_id)
          SELECT ${TENANT_A}, id FROM account
        `;
        // A policy needs a connected account, which can stop being one later.
        // Whether it can send right now is the queue's answer, per message, not
        // the storefront's.
        await admin`
          UPDATE awcms_channel_accounts SET status = 'degraded'
          WHERE tenant_id = ${TENANT_A}
        `;
        // What the production images set; `log` is then no channel for B.
        const restoreSwitches = setProcessEnv({
          APP_ENV: "production",
          CHANNEL_ACCOUNTS_ENABLED: "true"
        });

        try {
          expect(await settingsFor(a)).toBe(true);
          expect(await settingsFor(b)).toBe(false);
          expect(await requestOtp(TENANT_A, "a.alias.test")).toEqual({
            status: 200,
            code: undefined,
            otps: 1
          });
          expect(await requestOtp(TENANT_B, "b.alias.test")).toEqual({
            status: 409,
            code: "CHANNEL_UNAVAILABLE",
            otps: 0
          });

          // The queue refuses A's number now and picks no other sender for A.
          delete process.env.CHANNEL_ACCOUNTS_ENABLED;
          process.env.APP_ENV = "development";
          expect(await settingsFor(a)).toBe(false);
          expect(await settingsFor(b)).toBe(true);
        } finally {
          restoreSwitches();
        }
      }
    );
  });
});
