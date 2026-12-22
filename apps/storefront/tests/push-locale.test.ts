/**
 * The language of a push consent grant (issue #634, ADR-0064 D6 and D7): the
 * English wording, which version a page of each language uses against an old
 * and a new server, and the stub's side of the contract.
 */
import { describe, expect, test } from "bun:test";
import { existsSync, readFileSync } from "node:fs";
import { join } from "node:path";
import { CATALOG_ALIAS, localeAliases } from "../integrations/locale.mjs";
import { CONSENT_TEXT_VERSION, createPushStub } from "../scripts/stub-push.mjs";
import { push as en } from "../src/i18n/en";
import { push as id } from "../src/i18n/id";
import { aktifkanPerangkat, type DepsPush, type HasilAktifkan } from "../src/lib/push-alur";
import {
  consentVersionForPage,
  isGrantedUnderPageText,
  parseCapability,
  parsePreferences,
  petakanGalat,
  textLocaleToSend,
  type PushCapability
} from "../src/lib/push-pelanggan";
import { TokoApiError } from "../src/lib/toko-permintaan";

const OLD = { enabled: true, purposes: ["order_updates"], consentTextVersion: "draft-2026-10", maxDevices: 5 };
const VERSIONS = { id: "draft-2026-10", en: "draft-2026-12" };

function capability(extra: Record<string, unknown> = {}): PushCapability {
  return parseCapability({ ...OLD, ...extra })!;
}

describe("the English consent text", () => {
  const text = en.consent.paragraf("Example Store").join("\n");

  test("says what ADR-0048 section 7 requires, keyed by the store name", () => {
    expect(text).toContain("Example Store");
    expect(text).toMatch(/lock screen shows only general text/);
    expect(text).toMatch(/sent encrypted through the notification service of your browser's maker/);
    expect(text).toMatch(/Google, Apple, Mozilla or Microsoft/);
    expect(text).toMatch(/turn off each kind/);
    expect(text).toMatch(/this page cannot withdraw it/);
    expect(text).toMatch(/do not send promotions/);
    expect(text).toMatch(/do not record whether you open/);
    expect(text).toMatch(/about 30 days/);
  });

  test("its lock-screen example is the server's English title", () => {
    const example = /for example "([^"]+)"/.exec(text)?.[1];
    expect(example).toBe("Your order has an update");
    const policy = new URL("../../cms/src/modules/commerce/domain/customer-push-policy.ts", import.meta.url).pathname;
    if (existsSync(policy)) expect(readFileSync(policy, "utf8")).toContain(`title: "${example}"`);
  });
});

describe("which version a page uses", () => {
  test("a server without consentTextVersions serves an id build and not an en one", () => {
    const old = capability();
    expect(old).not.toHaveProperty("consentTextVersions");
    expect(consentVersionForPage(old, "id")).toBe("draft-2026-10");
    expect(consentVersionForPage(old, "en")).toBeNull();
    expect(textLocaleToSend(old, "id")).toBeUndefined();
    expect(textLocaleToSend(old, "en")).toBeUndefined();
  });

  test("a server that publishes versions is asked with the page's language", () => {
    const current = capability({ consentTextVersions: VERSIONS });
    expect(consentVersionForPage(current, "id")).toBe("draft-2026-10");
    expect(consentVersionForPage(current, "en")).toBe("draft-2026-12");
    expect(textLocaleToSend(current, "id")).toBe("id");
    expect(textLocaleToSend(current, "en")).toBe("en");
  });

  test("a malformed consentTextVersions is treated as absent", () => {
    for (const bad of [null, "draft-2026-12", [], {}, { id: "a" }, { en: "b" }, { id: "a", en: "" }, { id: 1, en: "b" }]) {
      expect(capability({ consentTextVersions: bad })).not.toHaveProperty("consentTextVersions");
    }
  });

  test("an already granted purpose counts only under the same version and language", () => {
    const current = capability({ consentTextVersions: VERSIONS });
    const [legacy] = parsePreferences([{ purpose: "order_updates", enabled: true, consentTextVersion: "draft-2026-10" }]);
    const [english] = parsePreferences([
      { purpose: "order_updates", enabled: true, consentTextVersion: "draft-2026-12", consentTextLocale: "en" }
    ]);

    expect(legacy).not.toHaveProperty("consentTextLocale");
    expect(isGrantedUnderPageText(legacy, current, "id")).toBe(true);
    expect(isGrantedUnderPageText(legacy, current, "en")).toBe(false);
    expect(isGrantedUnderPageText(english, current, "en")).toBe(true);
    expect(isGrantedUnderPageText(english, current, "id")).toBe(false);
    expect(isGrantedUnderPageText({ ...english!, enabled: false }, current, "en")).toBe(false);
    expect(isGrantedUnderPageText(undefined, current, "id")).toBe(false);
  });

  test("a refused textLocale reads as a changed consent text", () => {
    const error = new TokoApiError("x", 422, "VALIDATION_ERROR", [{ field: "textLocale", message: "x" }]);
    expect(petakanGalat(error).tindakan).toBe("muat_ulang");
    expect(petakanGalat(error).pesan).toContain("Teks persetujuan");
  });
});

/**
 * `push-alur` as a build in `locale` ships it: bundled with that locale's
 * catalog behind the alias. `bun test` itself maps the alias to `id`.
 */
async function enrollmentOf(locale: "id" | "en"): Promise<typeof aktifkanPerangkat> {
  const root = join(import.meta.dir, "..");
  const catalog = join(root, (localeAliases(locale) as Record<string, string>)[CATALOG_ALIAS]!);
  const built = await Bun.build({
    entrypoints: [join(root, "src/lib/push-alur.ts")],
    target: "bun",
    plugins: [
      {
        name: "build-locale-catalog",
        setup(build) {
          build.onResolve({ filter: new RegExp(`^${CATALOG_ALIAS}$`) }, () => ({ path: catalog }));
        }
      }
    ]
  });
  const source = await built.outputs[0]!.text();
  const flow = await import(`data:text/javascript;base64,${Buffer.from(source).toString("base64")}`);
  return (flow as { aktifkanPerangkat: typeof aktifkanPerangkat }).aktifkanPerangkat;
}

describe("what an enrollment sends", () => {
  async function enroll(
    cap: PushCapability,
    flow: typeof aktifkanPerangkat = aktifkanPerangkat
  ): Promise<{ result: HasilAktifkan; consent: unknown; asked: number }> {
    let consent: unknown;
    let asked = 0;
    const deps = {
      browser: {
        izin: () => "default" as const,
        mintaIzin: async () => {
          asked += 1;
          return "granted" as const;
        },
        daftarkanPekerja: async () => {},
        berlangganan: async () => ({ info: { endpoint: "https://fcm.googleapis.com/x", p256dh: "p", auth: "a" }, baru: false })
      },
      server: {
        daftar: async (input: { consent: unknown }) => {
          consent = input.consent;
          return { device: { id: "d", endpointMasked: "m", registeredAt: "t" }, preferences: [] };
        }
      },
      penanda: { tulis: () => {} }
    } as unknown as DepsPush;
    const key = Buffer.concat([Buffer.from([4]), Buffer.alloc(64, 1)]).toString("base64url");
    const result = await flow(deps, {
      capability: { ...cap, applicationServerKey: key },
      purposes: ["order_updates"],
      akunId: "a"
    });
    return { result, consent, asked };
  }

  test("id build, old server: the request is the one a previous build sent", async () => {
    expect((await enroll(capability())).consent).toEqual({ purposes: ["order_updates"], textVersion: "draft-2026-10" });
  });

  test("id build, new server: the language is stated", async () => {
    expect((await enroll(capability({ consentTextVersions: VERSIONS }))).consent).toEqual({
      purposes: ["order_updates"],
      textVersion: "draft-2026-10",
      textLocale: "id"
    });
  });

  test("en build, new server: the English version and its language", async () => {
    const { result, consent } = await enroll(capability({ consentTextVersions: VERSIONS }), await enrollmentOf("en"));
    expect(result.ok).toBe(true);
    expect(consent).toEqual({ purposes: ["order_updates"], textVersion: "draft-2026-12", textLocale: "en" });
  });

  test("en build, old server: no permission prompt, nothing sent, an English message", async () => {
    const { result, consent, asked } = await enroll(capability(), await enrollmentOf("en"));
    expect(result).toMatchObject({
      ok: false,
      galat: { kode: "CONSENT_TEXT_UNKNOWN", pesan: en.flowErrors.consentTextUnknown }
    });
    expect({ consent, asked }).toEqual({ consent: undefined, asked: 0 });
  });
});

describe("the stub's consent language", () => {
  const stub = () =>
    createPushStub({
      envelope: (data: unknown) => Response.json({ success: true, data }),
      envelopeError: (status: number, code: string, message: string, details: unknown) =>
        Response.json({ success: false, error: { code, message, details } }, { status }),
      findAccountByBearer: () => ({ id: "account-1" }),
      sessionTokenOf: () => "session-1"
    });
  const put = (instance: ReturnType<typeof stub>, body: unknown) =>
    instance.handle(new Request("http://stub.test/", { method: "PUT" }), "/push/preferences", body, {}) as Response;
  const stored = async (instance: ReturnType<typeof stub>) => {
    const response = instance.handle(new Request("http://stub.test/"), "/push/preferences", null, {}) as Response;
    const body = (await response.json()) as { data: { preferences: unknown[] } };
    return body.data.preferences[0];
  };

  test("stores the stated language, with id when none is stated", async () => {
    const instance = stub();
    expect(put(instance, { purposes: { order_updates: true }, textVersion: CONSENT_TEXT_VERSION }).status).toBe(200);
    expect(await stored(instance)).toMatchObject({ consentTextLocale: "id" });
    expect(put(instance, { purposes: { order_updates: true }, textVersion: "draft-2026-12", textLocale: "en" }).status).toBe(200);
    expect(await stored(instance)).toMatchObject({ consentTextVersion: "draft-2026-12", consentTextLocale: "en" });
  });

  test("refuses an unknown language or another language's version, and stores nothing", async () => {
    const instance = stub();
    expect(put(instance, { purposes: { order_updates: true }, textVersion: "draft-2026-12", textLocale: "fr" }).status).toBe(422);
    expect(put(instance, { purposes: { order_updates: true }, textVersion: "draft-2026-12" }).status).toBe(422);
    expect(await stored(instance)).toMatchObject({ enabled: false, consentTextVersion: null, consentTextLocale: null });
  });
});

describe("one consent version per language, in the catalog, the stub and the CMS", () => {
  test("the stub publishes the version of each catalog", async () => {
    const instance = createPushStub({
      envelope: (data: unknown) => Response.json({ success: true, data }),
      envelopeError: (status: number, code: string, message: string, details: unknown) =>
        Response.json({ success: false, error: { code, message, details } }, { status }),
      findAccountByBearer: () => ({ id: "account-1" }),
      sessionTokenOf: () => "session-1"
    });
    const response = instance.handle(new Request("http://stub.test/"), "/push/subscriptions", null, {}) as Response;
    const body = (await response.json()) as { data: { capability: Record<string, unknown> } };
    expect(body.data.capability.consentTextVersion).toBe(id.consent.version);
    expect(body.data.capability.consentTextVersions).toEqual({ id: id.consent.version, en: en.consent.version });
  });

  test("the Indonesian consent text's lock-screen example is the server's Indonesian title (ADR-0064 D9)", () => {
    const example = /misalnya "([^"]+)"/.exec(id.consent.paragraf("Toko Contoh").join("\n"))?.[1];
    expect(example).toBe("Pesanan Anda ada pembaruan");
    const policy = new URL("../../cms/src/modules/commerce/domain/customer-push-policy.ts", import.meta.url).pathname;
    if (existsSync(policy)) expect(readFileSync(policy, "utf8")).toContain(`title: "${example}"`);
  });

  test("the CMS's current version of each language is the catalog's", () => {
    const cmsFile = new URL("../../cms/src/modules/commerce/domain/customer-push.ts", import.meta.url).pathname;
    if (!existsSync(cmsFile)) return; // a checkout without apps/cms cannot compare
    const source = readFileSync(cmsFile, "utf8");
    const indonesian = /export const CUSTOMER_PUSH_CONSENT_TEXT_VERSION\s*=\s*"([^"]+)"/.exec(source)?.[1];
    const byLanguage = /export const CUSTOMER_PUSH_CONSENT_TEXT_VERSIONS[^=]*=\s*\{([^}]*)\}/.exec(source)?.[1] ?? "";
    // Indonesian is the one constant both names share; English is spelled out.
    expect(byLanguage).toMatch(/\bid:\s*CUSTOMER_PUSH_CONSENT_TEXT_VERSION\b/);
    expect(indonesian).toBe(id.consent.version);
    expect(/\ben:\s*"([^"]+)"/.exec(byLanguage)?.[1]).toBe(en.consent.version);
  });
});
