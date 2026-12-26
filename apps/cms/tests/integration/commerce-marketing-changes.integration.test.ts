/**
 * A change of a store's marketing record keeps the rules of its creation: the
 * window still ends after it starts, also when only one end is sent, and a
 * voucher's value still fits its type. Real handlers, real PostgreSQL.
 *
 * Gated on `DATABASE_URL`.
 */
import { afterAll, beforeAll, describe, expect, test } from "bun:test";
import { randomBytes } from "node:crypto";

import {
  createCookieJar,
  ensureHandlerDatabaseReady,
  getHandlerAdminSql,
  integrationEnabled,
  invoke,
  resetHandlerDatabase,
  teardownHandlerDatabase
} from "./harness";
import { POST as setupInitialize } from "../../src/pages/api/v1/setup/initialize";
import { POST as authLogin } from "../../src/pages/api/v1/auth/login";
import { PATCH as changeFlashSale } from "../../src/pages/api/v1/commerce/flash-sales/[id]";
import { PATCH as changePopup } from "../../src/pages/api/v1/commerce/popups/[id]";
import { PATCH as changeSlider } from "../../src/pages/api/v1/commerce/sliders/[id]";
import { PATCH as changeVoucher } from "../../src/pages/api/v1/commerce/vouchers/[id]";

const suite = integrationEnabled ? describe : describe.skip;
const TIMEOUT = 240_000;

// Built at runtime: GitGuardian scans every committed literal.
const OWNER_PASSWORD = randomBytes(12).toString("hex") + "-Aa1!";

const DAY = 24 * 60 * 60 * 1000;
const day = (offset: number): Date => new Date(Date.now() + offset * DAY);

let ready = false;
let tenantId = "";
let token = "";
let imageId = "";

type Answer = {
  status: number;
  code: string | undefined;
  fields: string[];
  data: Record<string, unknown> | undefined;
};

const HANDLERS = {
  "flash-sales": changeFlashSale,
  popups: changePopup,
  sliders: changeSlider,
  vouchers: changeVoucher
};

type Resource = keyof typeof HANDLERS;

async function change(
  resource: Resource,
  id: string,
  body: Record<string, unknown>
): Promise<Answer> {
  const result = await invoke<{
    data?: Record<string, unknown>;
    error?: { code: string; details?: { field: string }[] };
  }>(HANDLERS[resource], {
    method: "PATCH",
    path: `/api/v1/commerce/${resource}/${id}`,
    headers: {
      "content-type": "application/json",
      "x-awcms-tenant-id": tenantId,
      authorization: `Bearer ${token}`
    },
    params: { id },
    body,
    locals: { correlationId: crypto.randomUUID() }
  });
  return {
    status: result.status,
    code: result.body.error?.code,
    fields: (result.body.error?.details ?? []).map((entry) => entry.field),
    data: result.body.data
  };
}

const REFUSED = { status: 400, code: "VALIDATION_ERROR" };

type Window = { startsAt: Date | null; endsAt: Date | null };

async function addFlashSale(window: Window, status: string): Promise<string> {
  const id = crypto.randomUUID();
  await getHandlerAdminSql()`
    INSERT INTO awcms_commerce_flash_sales
      (id, tenant_id, name, slug, starts_at, ends_at, status)
    VALUES (${id}, ${tenantId}, 'Sale Malam', ${`sale-${id}`},
            ${window.startsAt}, ${window.endsAt}, ${status})`;
  return id;
}

async function addVoucher(
  values: { type: string; value: string; maxDiscount?: string },
  window: Window = { startsAt: day(-1), endsAt: day(1) }
): Promise<string> {
  const id = crypto.randomUUID();
  await getHandlerAdminSql()`
    INSERT INTO awcms_commerce_vouchers
      (id, tenant_id, code, name, type, value, max_discount, starts_at, ends_at)
    VALUES (${id}, ${tenantId}, ${id.slice(0, 8).toUpperCase()}, 'Hemat',
            ${values.type}, ${values.value}, ${values.maxDiscount ?? null},
            ${window.startsAt}, ${window.endsAt})`;
  return id;
}

async function addSlider(window: Window): Promise<string> {
  const id = crypto.randomUUID();
  await getHandlerAdminSql()`
    INSERT INTO awcms_commerce_sliders
      (id, tenant_id, title, media_object_id, starts_at, ends_at)
    VALUES (${id}, ${tenantId}, 'Promo', ${imageId},
            ${window.startsAt}, ${window.endsAt})`;
  return id;
}

async function addPopup(window: Window): Promise<string> {
  const id = crypto.randomUUID();
  await getHandlerAdminSql()`
    INSERT INTO awcms_commerce_popups
      (id, tenant_id, title, is_active, starts_at, ends_at)
    VALUES (${id}, ${tenantId}, 'Selamat datang', false,
            ${window.startsAt}, ${window.endsAt})`;
  return id;
}

async function bootstrap(): Promise<void> {
  const loginIdentifier = "marketing-changes@example.com";
  const setup = await invoke<{ data: { tenantId: string } }>(setupInitialize, {
    method: "POST",
    path: "/api/v1/setup/initialize",
    headers: { "content-type": "application/json" },
    body: {
      tenantName: "Toko Contoh",
      tenantCode: "toko-contoh",
      officeCode: "hq",
      officeName: "HQ",
      ownerLoginIdentifier: loginIdentifier,
      ownerPassword: OWNER_PASSWORD,
      ownerDisplayName: "Owner"
    }
  });
  expect(setup.status).toBe(200);
  tenantId = setup.body.data.tenantId;

  const login = await invoke<{ data: { token: string } }>(authLogin, {
    method: "POST",
    path: "/api/v1/auth/login",
    headers: {
      "content-type": "application/json",
      "x-awcms-tenant-id": tenantId
    },
    body: { loginIdentifier, password: OWNER_PASSWORD },
    cookies: createCookieJar()
  });
  expect(login.status).toBe(200);
  token = login.body.data.token;

  imageId = crypto.randomUUID();
  const objectKey = `news-media/${tenantId}/2026/01/${imageId}.jpg`;
  await getHandlerAdminSql()`
    INSERT INTO awcms_news_media_objects
      (id, tenant_id, bucket_name, object_key, public_url, visibility,
       mime_type, size_bytes, checksum_sha256, status, created_by_tenant_user_id)
    VALUES
      (${imageId}, ${tenantId}, 'test-bucket', ${objectKey},
       ${`https://media.example.com/${objectKey}`}, 'public', 'image/jpeg', 10,
       ${"a".repeat(64)}, 'verified', ${crypto.randomUUID()})`;
}

suite("a change of a marketing record keeps the rules of its creation", () => {
  beforeAll(async () => {
    ready = await ensureHandlerDatabaseReady();
    if (!ready) return;
    await resetHandlerDatabase();
    await bootstrap();
  }, TIMEOUT);

  afterAll(async () => {
    if (ready) await teardownHandlerDatabase();
  });

  const WINDOWS: [Resource, (window: Window) => Promise<string>][] = [
    ["flash-sales", (window) => addFlashSale(window, "scheduled")],
    [
      "vouchers",
      (window) => addVoucher({ type: "nominal", value: "5000.00" }, window)
    ],
    ["sliders", addSlider],
    ["popups", addPopup]
  ];

  for (const [resource, add] of WINDOWS) {
    test(
      `${resource}: one end of the window is compared with the stored other end`,
      async () => {
        if (!ready) return;
        const id = await add({ startsAt: day(1), endsAt: day(3) });

        expect(
          await change(resource, id, { endsAt: day(0).toISOString() })
        ).toMatchObject({ ...REFUSED, fields: ["endsAt"] });
        expect(
          await change(resource, id, { startsAt: day(4).toISOString() })
        ).toMatchObject({ ...REFUSED, fields: ["endsAt"] });

        const later = day(5).toISOString();
        expect(await change(resource, id, { endsAt: later })).toMatchObject({
          status: 200,
          data: { endsAt: later }
        });
      },
      TIMEOUT
    );
  }

  test(
    "sliders and popups: a window with an open end takes any other end",
    async () => {
      if (!ready) return;
      for (const [resource, add] of [
        ["sliders", addSlider],
        ["popups", addPopup]
      ] as const) {
        const open = await add({ startsAt: null, endsAt: null });
        expect(
          await change(resource, open, { endsAt: day(-5).toISOString() })
        ).toMatchObject({ status: 200 });
        // Opening the stored end makes room for a later start.
        expect(
          await change(resource, open, {
            endsAt: null,
            startsAt: day(1).toISOString()
          })
        ).toMatchObject({ status: 200 });
      }
    },
    TIMEOUT
  );

  test(
    "vouchers: a percentage above 100 is refused, whichever field makes it one",
    async () => {
      if (!ready) return;
      const tenPercent = await addVoucher({
        type: "percentage",
        value: "10.00"
      });
      expect(
        await change("vouchers", tenPercent, { value: "1000.00" })
      ).toMatchObject({ ...REFUSED, fields: ["value"] });

      const fiveThousand = await addVoucher({
        type: "nominal",
        value: "5000.00"
      });
      expect(
        await change("vouchers", fiveThousand, { type: "percentage" })
      ).toMatchObject({ ...REFUSED, fields: ["value"] });
      expect(
        await change("vouchers", fiveThousand, {
          type: "percentage",
          value: "25.00"
        })
      ).toMatchObject({
        status: 200,
        data: { type: "percentage", value: "25.00" }
      });
    },
    TIMEOUT
  );

  test(
    "vouchers: a new type drops the figures that it does not use",
    async () => {
      if (!ready) return;
      const id = await addVoucher({
        type: "percentage",
        value: "10.00",
        maxDiscount: "15000.00"
      });
      expect(
        await change("vouchers", id, { type: "nominal", value: "5000.00" })
      ).toMatchObject({
        status: 200,
        data: { type: "nominal", value: "5000.00", maxDiscount: null }
      });
      expect(
        await change("vouchers", id, { type: "free_shipping" })
      ).toMatchObject({
        status: 200,
        data: { type: "free_shipping", value: "0.00", maxDiscount: null }
      });
    },
    TIMEOUT
  );

  test(
    "vouchers: one that already breaks the rule can still be switched off",
    async () => {
      if (!ready) return;
      const id = await addVoucher({ type: "percentage", value: "5000.00" });
      expect(
        await change("vouchers", id, { status: "inactive" })
      ).toMatchObject({ status: 200, data: { status: "inactive" } });
    },
    TIMEOUT
  );

  test(
    "flash-sales: an ended one that gets a new end waits for its start again",
    async () => {
      if (!ready) return;
      const past = { startsAt: day(-3), endsAt: day(-1) };
      const ended = await addFlashSale(past, "ended");
      expect(
        await change("flash-sales", ended, { name: "Nama Baru" })
      ).toMatchObject({ status: 200, data: { status: "ended" } });
      expect(
        await change("flash-sales", ended, {
          endsAt: day(-0.5).toISOString()
        })
      ).toMatchObject({ status: 200, data: { status: "ended" } });
      expect(
        await change("flash-sales", ended, { endsAt: day(2).toISOString() })
      ).toMatchObject({ status: 200, data: { status: "scheduled" } });

      const running = await addFlashSale(
        { startsAt: day(-1), endsAt: day(1) },
        "active"
      );
      expect(
        await change("flash-sales", running, { endsAt: day(4).toISOString() })
      ).toMatchObject({ status: 200, data: { status: "active" } });
    },
    TIMEOUT
  );
});
