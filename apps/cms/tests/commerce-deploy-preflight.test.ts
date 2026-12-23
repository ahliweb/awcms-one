import { randomBytes } from "node:crypto";

import { describe, expect, test } from "bun:test";

import {
  checkOtpDelivery,
  checkPaymentAndShipping,
  checkPublicUrls,
  checkRemovedWhatsappVariables,
  checkRuntimeRoleShape,
  checkWhatsappChannel,
  dsnUser,
  isProduction,
  isValidHttpsUrl,
  redact,
  REMOVED_COMMERCE_WHATSAPP_VARIABLES
} from "../scripts/commerce-deploy-preflight";

/**
 * Shape/config tests only — no real credentials, no database connection. See
 * `docs/adr/0019-production-topology-two-images-a-jobs-sidecar-and-a-fail-closed-preflight.md`
 * D5 for why this preflight is fail-closed, and the `awcms-one-commerce`
 * skill for the two `Bun.SQL` quirks that do NOT apply here (this script
 * reads env only for these functions; the `--live` path is exercised
 * manually against a disposable database, see the issue #150 PR body).
 */

function statusOf(results: { name: string; status: string }[], needle: string) {
  const match = results.find((r) => r.name.includes(needle));
  if (!match)
    throw new Error(
      `no check matched "${needle}" among: ${results.map((r) => r.name).join(", ")}`
    );
  return match.status;
}

describe("isProduction", () => {
  test("APP_ENV=production is production", () => {
    expect(isProduction({ APP_ENV: "production" }, false)).toBe(true);
  });
  test("--production forces production even without APP_ENV", () => {
    expect(isProduction({}, true)).toBe(true);
  });
  test("development is not production", () => {
    expect(isProduction({ APP_ENV: "development" }, false)).toBe(false);
  });
});

describe("dsnUser / isValidHttpsUrl", () => {
  test("extracts the username from a postgres DSN", () => {
    expect(dsnUser("postgres://awcms_app:secret@db:5432/awcms")).toBe(
      "awcms_app"
    );
  });
  test("undefined DSN yields undefined user", () => {
    expect(dsnUser(undefined)).toBeUndefined();
  });
  test("https URL passes, http fails", () => {
    expect(isValidHttpsUrl("https://shop.example.test")).toBe(true);
    expect(isValidHttpsUrl("http://shop.example.test")).toBe(false);
    expect(isValidHttpsUrl(undefined)).toBe(false);
  });
});

describe("checkRuntimeRoleShape", () => {
  test("owner DSN (postgres superuser) is refused", () => {
    const result = checkRuntimeRoleShape({
      DATABASE_URL: "postgres://postgres:pw@db:5432/awcms"
    });
    expect(result.status).toBe("FAIL");
  });

  test("least-privilege awcms_app role passes", () => {
    const result = checkRuntimeRoleShape({
      DATABASE_URL: "postgres://awcms_app:pw@db:5432/awcms"
    });
    expect(result.status).toBe("PASS");
  });

  test("runtime DSN matching the SETUP_DATABASE_URL user is refused", () => {
    const result = checkRuntimeRoleShape({
      DATABASE_URL: "postgres://awcms_shared:pw@db:5432/awcms",
      SETUP_DATABASE_URL: "postgres://awcms_shared:pw@db:5432/awcms"
    });
    expect(result.status).toBe("FAIL");
  });

  test("missing DATABASE_URL fails", () => {
    expect(checkRuntimeRoleShape({}).status).toBe("FAIL");
  });
});

describe("checkOtpDelivery — customer accounts always require OTP delivery", () => {
  test("production with EMAIL_ENABLED=false fails", () => {
    const results = checkOtpDelivery({ EMAIL_ENABLED: "false" }, true);
    expect(statusOf(results, "e-mail delivery")).toBe("FAIL");
  });

  test("production with EMAIL_PROVIDER=log fails, even if enabled", () => {
    const results = checkOtpDelivery(
      { EMAIL_ENABLED: "true", EMAIL_PROVIDER: "log" },
      true
    );
    expect(statusOf(results, "e-mail delivery")).toBe("FAIL");
  });

  test("production with a real provider passes", () => {
    const results = checkOtpDelivery(
      { EMAIL_ENABLED: "true", EMAIL_PROVIDER: "mailketing" },
      true
    );
    expect(statusOf(results, "e-mail delivery")).toBe("PASS");
  });

  test("non-production is skipped", () => {
    const results = checkOtpDelivery({}, false);
    expect(statusOf(results, "e-mail delivery")).toBe("SKIP");
  });
});

/** Generated: only its shape matters. */
const HASH_KEYS = `test1:${randomBytes(32).toString("base64")}`;

describe("checkWhatsappChannel — the whatsapp_delivery channel commerce sends through (ADR-0065)", () => {
  const usable = {
    WHATSAPP_ENABLED: "true",
    WHATSAPP_PROVIDER: "fonnte",
    WHATSAPP_FONNTE_TOKEN: "placeholder-token",
    WHATSAPP_RECIPIENT_HASH_KEYS: HASH_KEYS
  };

  test("disabled is skipped regardless of environment", async () => {
    for (const production of [true, false]) {
      expect((await checkWhatsappChannel({}, production)).status).toBe("SKIP");
      expect(
        (
          await checkWhatsappChannel(
            { ...usable, WHATSAPP_ENABLED: "false" },
            production
          )
        ).status
      ).toBe("SKIP");
    }
  });

  test("a complete fonnte channel passes", async () => {
    const result = await checkWhatsappChannel(usable, true);

    expect(result.status).toBe("PASS");
    expect(result.name).toBe(
      "WhatsApp OTP delivery is production-capable when enabled"
    );
  });

  test("a missing, unknown or removed-style provider fails", async () => {
    for (const WHATSAPP_PROVIDER of [undefined, "", "twilio", "FONNTE"]) {
      const result = await checkWhatsappChannel(
        { ...usable, WHATSAPP_PROVIDER },
        true
      );

      expect(result.status).toBe("FAIL");
      expect(result.reason).toContain("WHATSAPP_PROVIDER");
    }
  });

  test("the log provider fails in production and is skipped outside it", async () => {
    const env = { ...usable, WHATSAPP_PROVIDER: "log" };

    expect((await checkWhatsappChannel(env, true)).status).toBe("FAIL");
    expect((await checkWhatsappChannel(env, false)).status).toBe("SKIP");
  });

  test("the log provider in production passes only while tenants can have a number of their own", async () => {
    const env = { ...usable, WHATSAPP_PROVIDER: "log" };
    const on = await checkWhatsappChannel(
      { ...env, CHANNEL_ACCOUNTS_ENABLED: "true" },
      true
    );
    expect(on.status).toBe("PASS");
    expect(on.reason).toContain(
      "the deployment itself sends nothing, only tenants with a number of their own do"
    );

    for (const CHANNEL_ACCOUNTS_ENABLED of [undefined, "false", "TRUE"]) {
      const off = await checkWhatsappChannel(
        { ...env, CHANNEL_ACCOUNTS_ENABLED },
        true
      );
      expect(off.status).toBe("FAIL");
      expect(off.reason).toContain("CHANNEL_ACCOUNTS_ENABLED");
    }
  });

  test("missing or unusable recipient hash keys fail without printing them", async () => {
    for (const WHATSAPP_RECIPIENT_HASH_KEYS of [undefined, "k1:short-value"]) {
      const result = await checkWhatsappChannel(
        { ...usable, WHATSAPP_RECIPIENT_HASH_KEYS },
        true
      );

      expect(result.status).toBe("FAIL");
      expect(result.reason).toContain("WHATSAPP_RECIPIENT_HASH_KEYS");
      expect(result.reason).not.toContain("short-value");
    }
  });

  test("missing provider credentials fail; the removed COMMERCE_* credentials do not count", async () => {
    const fonnte = await checkWhatsappChannel(
      {
        ...usable,
        WHATSAPP_FONNTE_TOKEN: undefined,
        COMMERCE_FONNTE_TOKEN: "placeholder-token"
      },
      true
    );
    expect(fonnte.status).toBe("FAIL");
    expect(fonnte.reason).toContain("WHATSAPP_FONNTE_TOKEN");

    const meta = await checkWhatsappChannel(
      {
        ...usable,
        WHATSAPP_PROVIDER: "meta",
        WHATSAPP_META_ACCESS_TOKEN: "placeholder-token"
      },
      true
    );
    expect(meta.status).toBe("FAIL");
    expect(meta.reason).toContain("WHATSAPP_META_PHONE_NUMBER_ID");
  });

  test("a configured Meta channel passes, and the reason says commerce sends nothing through it yet (issue #675)", async () => {
    const result = await checkWhatsappChannel(
      {
        ...usable,
        WHATSAPP_PROVIDER: "meta",
        WHATSAPP_META_ACCESS_TOKEN: "placeholder-token",
        WHATSAPP_META_PHONE_NUMBER_ID: "100000000000001"
      },
      true
    );

    expect(result.status).toBe("PASS");
    expect(result.reason).toContain(
      "Commerce sends nothing through this provider yet (issue #675)"
    );
    expect(result.reason).not.toContain("placeholder-token");
    expect((await checkWhatsappChannel(usable, true)).reason).not.toContain(
      "Commerce sends nothing"
    );
  });
});

describe("checkRemovedWhatsappVariables — the ten names nothing reads any more (ADR-0065 D7)", () => {
  test("the legacy flag on while the channel is off fails", () => {
    for (const WHATSAPP_ENABLED of [undefined, "false", "TRUE"]) {
      const result = checkRemovedWhatsappVariables(
        { COMMERCE_WHATSAPP_ENABLED: "true", WHATSAPP_ENABLED },
        true
      );

      expect(result.status).toBe("FAIL");
      expect(result.reason).toContain("COMMERCE_WHATSAPP_ENABLED");
      expect(result.reason).toContain("WHATSAPP_ENABLED");
    }
  });

  test("the legacy flag on while the channel is on passes and asks for its deletion", () => {
    const result = checkRemovedWhatsappVariables(
      { COMMERCE_WHATSAPP_ENABLED: "true", WHATSAPP_ENABLED: "true" },
      true
    );

    expect(result.status).toBe("PASS");
    expect(result.reason).toContain("delete them: COMMERCE_WHATSAPP_ENABLED.");
  });

  test("the legacy flag on fails while the provider cannot carry commerce's templates (issue #675)", () => {
    const result = checkRemovedWhatsappVariables(
      {
        COMMERCE_WHATSAPP_ENABLED: "true",
        WHATSAPP_ENABLED: "true",
        WHATSAPP_PROVIDER: "meta"
      },
      true
    );

    expect(result.status).toBe("FAIL");
    for (const part of [
      "WHATSAPP_PROVIDER=meta",
      "#675",
      "Stay on v0.23.x",
      "use another provider",
      "delete COMMERCE_WHATSAPP_ENABLED"
    ]) {
      expect(result.reason).toContain(part);
    }
    // Without the legacy flag nobody relied on commerce WhatsApp.
    expect(
      checkRemovedWhatsappVariables(
        { WHATSAPP_ENABLED: "true", WHATSAPP_PROVIDER: "meta" },
        true
      ).status
    ).toBe("PASS");
  });

  test("the legacy flag on fails in production while the provider only records a line", () => {
    // Tenants' own numbers do not change it: whether commerce relies on them
    // alone is what the operator says by deleting the flag.
    for (const CHANNEL_ACCOUNTS_ENABLED of [undefined, "true"]) {
      const env = {
        CHANNEL_ACCOUNTS_ENABLED,
        COMMERCE_WHATSAPP_ENABLED: "true",
        WHATSAPP_ENABLED: "true",
        WHATSAPP_PROVIDER: "log"
      };
      const result = checkRemovedWhatsappVariables(env, true);

      expect(result.status).toBe("FAIL");
      expect(result.reason).toContain('WHATSAPP_PROVIDER is "log"');
      expect(result.reason).toContain("delete COMMERCE_WHATSAPP_ENABLED");
      expect(checkRemovedWhatsappVariables(env, false).status).toBe("PASS");
      expect(
        checkRemovedWhatsappVariables(
          { ...env, COMMERCE_WHATSAPP_ENABLED: undefined },
          true
        ).status
      ).toBe("PASS");
    }
  });

  test("a value the removed parser read as off is a leftover, not a deployment that expects WhatsApp", () => {
    for (const value of ["TRUE", " true ", "1", "yes", "false", ""]) {
      const result = checkRemovedWhatsappVariables(
        { COMMERCE_WHATSAPP_ENABLED: value },
        true
      );

      expect(result.status).toBe("PASS");
      expect(result.reason).toContain("COMMERCE_WHATSAPP_ENABLED");
    }
  });

  test("every leftover is listed by name and no value is printed", () => {
    expect(REMOVED_COMMERCE_WHATSAPP_VARIABLES).toHaveLength(10);

    const env = Object.fromEntries(
      REMOVED_COMMERCE_WHATSAPP_VARIABLES.map((name, index) => [
        name,
        `placeholder-value-${index}`
      ])
    );
    const result = checkRemovedWhatsappVariables(env, true);

    expect(result.status).toBe("PASS");
    for (const name of REMOVED_COMMERCE_WHATSAPP_VARIABLES) {
      expect(result.reason).toContain(name);
    }
    expect(result.reason).not.toContain("placeholder-value");
  });

  test("with none of them set there is nothing to delete", () => {
    expect(
      checkRemovedWhatsappVariables({ WHATSAPP_ENABLED: "true" }, true)
    ).toMatchObject({ status: "PASS", reason: "none of them is set." });
  });
});

describe("checkPaymentAndShipping — log adapters refused in production", () => {
  test("COMMERCE_PAYMENT_GATEWAY unset fails in production", () => {
    const results = checkPaymentAndShipping({}, true);
    expect(statusOf(results, "payment gateway")).toBe("FAIL");
  });

  test("COMMERCE_PAYMENT_GATEWAY=log fails in production", () => {
    const results = checkPaymentAndShipping(
      { COMMERCE_PAYMENT_GATEWAY: "log" },
      true
    );
    expect(statusOf(results, "payment gateway")).toBe("FAIL");
  });

  test("COMMERCE_PAYMENT_GATEWAY=log is skipped outside production", () => {
    const results = checkPaymentAndShipping(
      { COMMERCE_PAYMENT_GATEWAY: "log" },
      false
    );
    expect(statusOf(results, "payment gateway")).toBe("SKIP");
  });

  test("midtrans missing server key fails", () => {
    const results = checkPaymentAndShipping(
      { COMMERCE_PAYMENT_GATEWAY: "midtrans" },
      true
    );
    expect(statusOf(results, "payment gateway")).toBe("FAIL");
  });

  test("midtrans with server key but sandbox (IS_PRODUCTION not true) fails", () => {
    const results = checkPaymentAndShipping(
      {
        COMMERCE_PAYMENT_GATEWAY: "midtrans",
        COMMERCE_MIDTRANS_SERVER_KEY: "placeholder-key",
        COMMERCE_MIDTRANS_IS_PRODUCTION: "false"
      },
      true
    );
    expect(statusOf(results, "payment gateway")).toBe("FAIL");
  });

  test("midtrans fully configured for production passes", () => {
    const results = checkPaymentAndShipping(
      {
        COMMERCE_PAYMENT_GATEWAY: "midtrans",
        COMMERCE_MIDTRANS_SERVER_KEY: "placeholder-key",
        COMMERCE_MIDTRANS_IS_PRODUCTION: "true",
        COMMERCE_SHIPPING_RATE_PROVIDER: "rajaongkir",
        COMMERCE_RAJAONGKIR_API_KEY: "placeholder-key"
      },
      true
    );
    expect(statusOf(results, "payment gateway")).toBe("PASS");
  });

  test("COMMERCE_SHIPPING_RATE_PROVIDER=log fails in production", () => {
    const results = checkPaymentAndShipping(
      { COMMERCE_SHIPPING_RATE_PROVIDER: "log" },
      true
    );
    expect(statusOf(results, "shipping rate provider")).toBe("FAIL");
  });

  test("rajaongkir missing api key fails", () => {
    const results = checkPaymentAndShipping(
      { COMMERCE_SHIPPING_RATE_PROVIDER: "rajaongkir" },
      true
    );
    expect(statusOf(results, "shipping rate provider")).toBe("FAIL");
  });
});

describe("checkPublicUrls", () => {
  test("both URLs valid https in production pass", () => {
    const results = checkPublicUrls(
      {
        APP_URL: "https://cms.example.test",
        COMMERCE_STOREFRONT_PUBLIC_URL: "https://shop.example.test"
      },
      true
    );
    expect(statusOf(results, "APP_URL")).toBe("PASS");
    expect(statusOf(results, "COMMERCE_STOREFRONT_PUBLIC_URL")).toBe("PASS");
  });

  test("http APP_URL fails in production", () => {
    const results = checkPublicUrls(
      { APP_URL: "http://cms.example.test" },
      true
    );
    expect(statusOf(results, "APP_URL")).toBe("FAIL");
  });

  test("unset URLs are skipped outside production", () => {
    const results = checkPublicUrls({}, false);
    expect(statusOf(results, "APP_URL")).toBe("SKIP");
  });
});

describe("redact — issue #205, masks credential shapes before anything is printed", () => {
  test("masks a postgres DSN's password, keeping user/host/db legible", () => {
    const out = redact(
      "connecting to postgres://awcms_app:placeholder-pw@db.internal:5432/awcms failed"
    );
    expect(out).not.toContain("placeholder-pw");
    expect(out).toContain("postgres://awcms_app:***@db.internal:5432/awcms");
  });

  test("masks a bearer token surfaced in captured child-process stderr", () => {
    const fakeTokenNotARealSecret = "placeholder-example-token-987654321";
    const childStderr = `RajaOngkir request failed: 401 — header sent was "Authorization: Bearer ${fakeTokenNotARealSecret}" (rejected)`;
    const out = redact(childStderr);
    expect(out).not.toContain(fakeTokenNotARealSecret);
    expect(out).toContain("Bearer ***");
  });

  test("masks the value of a NAME=value pair whose NAME looks like a secret", () => {
    const out = redact(
      "DATABASE_URL=postgres://awcms_app:placeholder-pw@db/awcms"
    );
    expect(out).toBe("DATABASE_URL=***");
  });

  test("a benign env NAME=value pair passes through unchanged", () => {
    const line = "COMMERCE_PAYMENT_GATEWAY=midtrans";
    expect(redact(line)).toBe(line);
  });

  test("a benign, credential-free line passes through unchanged", () => {
    const line =
      'PASS  runtime DB role is not the owner/superuser (DSN shape)  — DATABASE_URL connects as "awcms_app", distinct from every known owner/superuser role name.';
    expect(redact(line)).toBe(line);
  });

  test("empty string and undefined both come back as an empty string", () => {
    expect(redact("")).toBe("");
    expect(redact(undefined)).toBe("");
  });
});

describe("happy path — a fully-configured production env bag has no FAIL among the pure checks", () => {
  test("every pure check passes for a complete production-shaped env", async () => {
    const env = {
      APP_ENV: "production",
      APP_URL: "https://cms.example.test",
      COMMERCE_STOREFRONT_PUBLIC_URL: "https://shop.example.test",
      DATABASE_URL: "postgres://awcms_app:pw@db:5432/awcms",
      EMAIL_ENABLED: "true",
      EMAIL_PROVIDER: "mailketing",
      WHATSAPP_ENABLED: "true",
      WHATSAPP_PROVIDER: "fonnte",
      WHATSAPP_FONNTE_TOKEN: "placeholder-token",
      WHATSAPP_RECIPIENT_HASH_KEYS: HASH_KEYS,
      COMMERCE_PAYMENT_GATEWAY: "midtrans",
      COMMERCE_MIDTRANS_SERVER_KEY: "placeholder-key",
      COMMERCE_MIDTRANS_IS_PRODUCTION: "true",
      COMMERCE_SHIPPING_RATE_PROVIDER: "rajaongkir",
      COMMERCE_RAJAONGKIR_API_KEY: "placeholder-key"
    };

    expect(checkRuntimeRoleShape(env).status).toBe("PASS");
    for (const r of checkOtpDelivery(env, true))
      expect(r.status).not.toBe("FAIL");
    expect((await checkWhatsappChannel(env, true)).status).toBe("PASS");
    expect(checkRemovedWhatsappVariables(env, true).status).toBe("PASS");
    for (const r of checkPaymentAndShipping(env, true))
      expect(r.status).not.toBe("FAIL");
    for (const r of checkPublicUrls(env, true))
      expect(r.status).not.toBe("FAIL");
  });
});
