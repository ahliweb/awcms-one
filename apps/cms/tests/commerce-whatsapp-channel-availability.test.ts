import { randomBytes } from "node:crypto";

import { describe, expect, test } from "bun:test";

import { isChannelAccountsEnabled } from "../src/modules/channel-accounts/domain/channel-accounts-constants";
import {
  isWhatsappChannelAvailable,
  isWhatsappChannelUsable,
  type WhatsappChannelFacts
} from "../src/modules/commerce/application/whatsapp-channel-availability";
import { isWhatsappOtpChannelAvailableForTenant } from "../src/modules/commerce/application/whatsapp-otp-channel-adapter";
import {
  canProviderSendCommerceTemplates,
  COMMERCE_WHATSAPP_TEMPLATE_DECLARATIONS
} from "../src/modules/commerce/domain/whatsapp-upstream-templates";

/**
 * Issue #394 (ADR-0065 D4) - when WhatsApp is available for a tenant: the
 * channel is on, its keys parse, the module is on, and the sender that the queue
 * will choose can carry commerce's messages (the tenant's own number, or else
 * the deployment's provider). Each of them, alone, must be able to say no. WhatsApp sign-in adds
 * the tenant's `whatsappSignIn` switch; the storefront flag and the `409` answer,
 * which both ask for it, are proven against the database in
 * `integration/commerce-whatsapp-removed-routes.integration.test.ts`.
 */
const TENANT = "11111111-1111-4111-8111-111111111111";
const OTHER_ID = "22222222-2222-4222-8222-222222222222";
const SENDER = "33333333-3333-4333-8333-333333333333";

const USABLE: WhatsappChannelFacts = {
  channelEnabled: true,
  moduleEnabled: true,
  recipientHashKeysUsable: true,
  tenantHasOwnSender: false,
  ownSendersAllowed: true,
  provider: "fonnte",
  production: true
};

/** Generated: only its shape matters. */
const ENV: NodeJS.ProcessEnv = {
  APP_ENV: "production",
  CHANNEL_ACCOUNTS_ENABLED: "true",
  WHATSAPP_ENABLED: "true",
  WHATSAPP_PROVIDER: "fonnte",
  WHATSAPP_RECIPIENT_HASH_KEYS: `test1:${randomBytes(32).toString("base64")}`
};

type PolicyFixture = { scoped?: boolean; sender: string | null };

/**
 * Stands in for `awcms_tenant_modules`, `awcms_whatsapp_sender_policies` and
 * `awcms_module_settings`; records which of them is read, in order.
 */
function txWith(
  moduleEnabled: boolean | null,
  policies: PolicyFixture[] = [],
  features: Record<string, unknown> = {}
): { tx: Bun.SQL; reads: string[] } {
  const reads: string[] = [];
  const tx = ((strings: TemplateStringsArray) => {
    if (strings.join("?").includes("awcms_whatsapp_sender_policies")) {
      reads.push("policy");

      return Promise.resolve(
        policies.map(({ scoped, sender }, index) => ({
          id: `policy-${index}`,
          business_scope_type: scoped ? "brand" : null,
          business_scope_id: scoped ? OTHER_ID : null,
          default_sender_account_id: sender,
          config_version: 1,
          effective_from: new Date(0),
          updated_at: new Date(0)
        }))
      );
    }
    if (strings.join("?").includes("awcms_module_settings")) {
      reads.push("settings");

      return Promise.resolve([
        { schema_version: 1, settings: { features }, updated_at: new Date(0) }
      ]);
    }
    reads.push("module");

    return Promise.resolve(
      moduleEnabled === null ? [] : [{ enabled: moduleEnabled }]
    );
  }) as unknown as Bun.SQL;

  return { tx, reads };
}

describe("isWhatsappChannelUsable: each fact is able to say no", () => {
  test("every fact holds", () => {
    expect(isWhatsappChannelUsable(USABLE)).toBe(true);
  });

  test("the tenant's own number replaces the provider, and nothing else", () => {
    const own = { ...USABLE, tenantHasOwnSender: true };

    for (const provider of ["log", "meta", "twilio", undefined]) {
      expect(isWhatsappChannelUsable({ ...own, provider })).toBe(true);
    }
    for (const off of [
      { channelEnabled: false },
      { moduleEnabled: false },
      { recipientHashKeysUsable: false }
    ]) {
      expect(isWhatsappChannelUsable({ ...own, ...off })).toBe(false);
    }
  });

  test("while tenants' numbers are not allowed, one is not replaced by the provider", () => {
    const off = { ...USABLE, ownSendersAllowed: false };

    expect(isWhatsappChannelUsable({ ...off, tenantHasOwnSender: true })).toBe(
      false
    );
    expect(isWhatsappChannelUsable(off)).toBe(true);
  });

  test("a provider that cannot carry commerce's templates is not usable (issue #675)", () => {
    expect(isWhatsappChannelUsable({ ...USABLE, provider: "meta" })).toBe(
      false
    );
  });

  for (const [fact, off] of [
    ["channelEnabled", { channelEnabled: false }],
    ["moduleEnabled", { moduleEnabled: false }],
    ["recipientHashKeysUsable", { recipientHashKeysUsable: false }],
    ["provider unset", { provider: undefined }],
    ["provider unknown", { provider: "twilio" }]
  ] as [string, Partial<WhatsappChannelFacts>][]) {
    test(`${fact} alone makes it unavailable`, () => {
      expect(isWhatsappChannelUsable({ ...USABLE, ...off })).toBe(false);
    });
  }

  test("the log provider counts outside production only", () => {
    const log = { ...USABLE, provider: "log" };

    expect(isWhatsappChannelUsable({ ...log, production: false })).toBe(true);
    expect(isWhatsappChannelUsable({ ...log, production: true })).toBe(false);
  });
});

describe("canProviderSendCommerceTemplates reads the declared identities", () => {
  const approved = COMMERCE_WHATSAPP_TEMPLATE_DECLARATIONS.map((template) => ({
    ...template,
    providerTemplate: { name: "approved_name", language: "id" }
  }));
  const oneMissing = [
    ...approved.slice(1),
    COMMERCE_WHATSAPP_TEMPLATE_DECLARATIONS[0]!
  ];

  test("Meta: true when every template has an identity, false when one lacks it", () => {
    expect(approved.length).toBeGreaterThan(1);
    expect(canProviderSendCommerceTemplates("meta", approved)).toBe(true);
    expect(canProviderSendCommerceTemplates("meta", oneMissing)).toBe(false);
  });

  test("fonnte and log need no identity", () => {
    for (const provider of ["fonnte", "log"]) {
      expect(canProviderSendCommerceTemplates(provider)).toBe(true);
      expect(canProviderSendCommerceTemplates(provider, oneMissing)).toBe(true);
    }
  });
});

describe("isWhatsappChannelAvailable: the facts come from the environment and the tenant", () => {
  test("a configured channel follows the tenant's module row; no row means enabled", async () => {
    expect(await isWhatsappChannelAvailable(txWith(true).tx, TENANT, ENV)).toBe(
      true
    );
    expect(await isWhatsappChannelAvailable(txWith(null).tx, TENANT, ENV)).toBe(
      true
    );
    expect(
      await isWhatsappChannelAvailable(txWith(false).tx, TENANT, ENV)
    ).toBe(false);
  });

  for (const [name, over] of [
    ["WHATSAPP_ENABLED unset", { WHATSAPP_ENABLED: undefined }],
    ["WHATSAPP_ENABLED not exactly true", { WHATSAPP_ENABLED: "TRUE" }],
    ["hash keys unset", { WHATSAPP_RECIPIENT_HASH_KEYS: undefined }],
    ["hash keys malformed", { WHATSAPP_RECIPIENT_HASH_KEYS: "k1:short" }]
  ] as [string, NodeJS.ProcessEnv][]) {
    test(`${name}: unavailable even with an own number, and the database is not asked`, async () => {
      const { tx, reads } = txWith(true, [{ sender: SENDER }]);

      expect(
        await isWhatsappChannelAvailable(tx, TENANT, { ...ENV, ...over })
      ).toBe(false);
      expect(reads).toEqual([]);
    });
  }

  for (const [name, provider] of [
    ["log in production", "log"],
    ["Meta without template identities", "meta"],
    ["no provider", undefined],
    ["an unknown provider", "twilio"]
  ] as [string, string | undefined][]) {
    test(`${name}: only a tenant-wide policy that names a number makes it available`, async () => {
      const env = { ...ENV, WHATSAPP_PROVIDER: provider };
      const answer = (policies: PolicyFixture[]) =>
        isWhatsappChannelAvailable(txWith(true, policies).tx, TENANT, env);

      expect(await answer([{ sender: SENDER }])).toBe(true);
      expect(await answer([])).toBe(false);
      expect(await answer([{ sender: null }])).toBe(false);
      expect(await answer([{ scoped: true, sender: SENDER }])).toBe(false);
      expect(
        await answer([{ sender: null }, { scoped: true, sender: SENDER }])
      ).toBe(false);
    });
  }

  test("CHANNEL_ACCOUNTS_ENABLED not exactly true: a tenant with its own number has no WhatsApp, every other tenant has the provider's", async () => {
    const own = [{ sender: SENDER }];

    for (const value of ["true", "TRUE", "1", "false", undefined]) {
      const env = { ...ENV, CHANNEL_ACCOUNTS_ENABLED: value };
      const answer = (policies: PolicyFixture[]) =>
        isWhatsappChannelAvailable(txWith(true, policies).tx, TENANT, env);

      // The registry's own reading of the variable decides, as in the queue.
      expect(await answer(own)).toBe(isChannelAccountsEnabled(env));
      expect(await answer([])).toBe(true);
      expect(await answer([{ sender: null }])).toBe(true);
    }

    const nothingLeft = txWith(true, own);
    expect(
      await isWhatsappChannelAvailable(nothingLeft.tx, TENANT, {
        ...ENV,
        CHANNEL_ACCOUNTS_ENABLED: undefined,
        WHATSAPP_PROVIDER: "log"
      })
    ).toBe(false);
    expect(nothingLeft.reads).toEqual([]);
  });

  test("the policy is read only when it decides, and never for a disabled module", async () => {
    const carries = txWith(true, [{ sender: SENDER }]);
    await isWhatsappChannelAvailable(carries.tx, TENANT, ENV);
    expect(carries.reads).toEqual(["module"]);

    const log = { ...ENV, WHATSAPP_PROVIDER: "log" };
    const cannot = txWith(true, [{ sender: SENDER }]);
    await isWhatsappChannelAvailable(cannot.tx, TENANT, log);
    expect(cannot.reads).toEqual(["module", "policy"]);

    const disabled = txWith(false, [{ sender: SENDER }]);
    expect(await isWhatsappChannelAvailable(disabled.tx, TENANT, log)).toBe(
      false
    );
    expect(disabled.reads).toEqual(["module"]);
  });

  test("the log provider is available outside production", async () => {
    for (const APP_ENV of ["development", "test", undefined]) {
      expect(
        await isWhatsappChannelAvailable(txWith(true).tx, TENANT, {
          ...ENV,
          APP_ENV,
          WHATSAPP_PROVIDER: "log"
        })
      ).toBe(true);
    }
  });

  test("a leftover COMMERCE_WHATSAPP_ENABLED turns nothing on", async () => {
    expect(
      await isWhatsappChannelAvailable(txWith(true).tx, TENANT, {
        ...ENV,
        WHATSAPP_ENABLED: undefined,
        COMMERCE_WHATSAPP_ENABLED: "true",
        COMMERCE_WHATSAPP_PROVIDER: "fonnte"
      })
    ).toBe(false);
  });
});

describe("WhatsApp sign-in needs the channel and the tenant's own switch", () => {
  const signIn = (tx: Bun.SQL, over: NodeJS.ProcessEnv = {}) =>
    isWhatsappOtpChannelAvailableForTenant(tx, TENANT, { ...ENV, ...over });

  test("both on: available; the switch off, or never chosen: not", async () => {
    expect(await signIn(txWith(true, [], { whatsappSignIn: true }).tx)).toBe(
      true
    );
    expect(await signIn(txWith(true, [], { whatsappSignIn: false }).tx)).toBe(
      false
    );
    expect(await signIn(txWith(true).tx)).toBe(false);
  });

  test("a channel that is off answers first, and no setting is read", async () => {
    const off = txWith(true, [], { whatsappSignIn: true });
    expect(await signIn(off.tx, { WHATSAPP_ENABLED: "false" })).toBe(false);
    expect(off.reads).toEqual([]);

    const disabled = txWith(false, [], { whatsappSignIn: true });
    expect(await signIn(disabled.tx)).toBe(false);
    expect(disabled.reads).toEqual(["module"]);
  });

  test("the switch is not part of the channel's own answer (document delivery)", async () => {
    const { tx, reads } = txWith(true);
    expect(await isWhatsappChannelAvailable(tx, TENANT, ENV)).toBe(true);
    expect(reads).toEqual(["module"]);
  });
});
