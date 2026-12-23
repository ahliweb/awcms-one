/**
 * The page says why the store refused an order request (issue #695), in a real
 * browser against the stub CMS. Every case moves the order on from outside the
 * page first, as a second tab or the store itself would.
 *
 * Commerce-only: skips on `berita` and `landing`, which build no order pages.
 */
import AxeBuilder from "@axe-core/playwright";
import { expect, test, type Page, type Route } from "@playwright/test";
import { isGroupActive } from "../../src/config/profil";
import { PREVIEW_PORT, STUB_PORT } from "./ports";

test.skip(!isGroupActive("toko"), "Order pages are only built for the toko profile group.");

const PHONE = "081234567890";
const ORDERS = "**/api/v1/commerce/storefront/orders";

async function reviewOrder(page: Page): Promise<void> {
  await page.goto("/product/kopi-arabika-kalteng-250g");
  await page.locator("[data-add-to-cart]").click();
  await expect(page.locator("[data-cart-feedback]")).toBeVisible();
  await page.goto("/checkout");
  await page.locator("#customer-name").fill("Siti Rahma");
  await page.locator("#customer-phone").fill(PHONE);
  await page.locator('[data-step-next="contact"]').click();
  await page.locator('[data-step-next="address"]').click();
  await page.getByLabel(/Ambil di toko/).check();
  await page.locator('[data-step-next="shipping"]').click();
  await page.getByLabel(/QRIS/).check();
  await page.locator('[data-step-next="payment"]').click();
  await expect(page.locator('[data-step="review"]')).toBeVisible();
}

/** On a narrow phone the page, with its message showing, breaks no accessibility rule and does not scroll sideways. */
async function readsWellOnAPhone(page: Page): Promise<void> {
  await page.setViewportSize({ width: 360, height: 740 });
  const { violations } = await new AxeBuilder({ page }).withTags(["wcag2a", "wcag2aa", "wcag21a", "wcag21aa"]).analyze();
  expect(violations.filter(({ impact }) => impact === "serious" || impact === "critical")).toEqual([]);
  expect(await page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth)).toBe(true);
}

/**
 * Answers `method` requests to `url` as a store that was asked too often. These are the headers the CMS sends: the
 * browser hides `Retry-After` without the second one.
 */
async function refuseTooOften(page: Page, method: string, url: string | RegExp): Promise<void> {
  await page.route(url, (route) =>
    route.request().method() === method
      ? route.fulfill({
          status: 429,
          headers: {
            "access-control-allow-origin": new URL(page.url()).origin,
            "access-control-expose-headers": "retry-after",
            "retry-after": "42"
          },
          json: { success: false, error: { code: "RATE_LIMITED", message: "Too many requests. Try again later." } }
        })
      : route.fallback()
  );
}

/** Signs in with a code from the stub and stores the session as the site does. */
async function signIn(page: Page): Promise<void> {
  const ask = async (step: string, body: Record<string, string>) => {
    const response = await fetch(`http://localhost:${STUB_PORT}/api/v1/commerce/storefront/account/otp/${step}`, {
      method: "POST",
      headers: { "content-type": "application/json", origin: `http://localhost:${PREVIEW_PORT}` },
      body: JSON.stringify({ email: "budi@example.test", purpose: "login", ...body })
    });
    expect(response.ok).toBe(true);
    return (await response.json()) as { data: unknown };
  };
  await ask("request", {});
  const { data } = await ask("verify", { code: "123456" });
  await page.addInitScript((session) => window.localStorage.setItem("awcms-one:akun:v1", session), JSON.stringify(data));
}

/** Hands the first POST to `url` to `respond`; every other request goes on to the store. */
async function interceptFirstPost(page: Page, url: string, respond: (route: Route) => Promise<void>): Promise<void> {
  let taken = false;
  await page.route(url, async (route) => {
    if (taken || route.request().method() !== "POST") return route.fallback();
    taken = true;
    await respond(route);
  });
}

/** Places an order, opens its page, and cancels it from another tab. */
async function openOrderCancelledElsewhere(page: Page): Promise<void> {
  let ordersUrl = "";
  page.on("request", (request) => {
    if (request.method() === "POST" && request.url().endsWith("/storefront/orders")) ordersUrl = request.url();
  });
  await reviewOrder(page);
  await page.locator("[data-submit-order]").click();
  await page.waitForURL(/\/pesanan\?kode=/);
  await expect(page.locator("[data-cancel-order]")).toBeVisible();

  const code = new URL(page.url()).searchParams.get("kode")!;
  const other = await page.context().newPage();
  await other.goto("/");
  const status = await other.evaluate(
    async ([url, phone]) =>
      (
        await fetch(url!, {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ phone, reason: null })
        })
      ).status,
    [`${ordersUrl}/${encodeURIComponent(code)}/cancel`, PHONE]
  );
  expect(status).toBe(200);
  await other.close();
}

test("a refused cancellation says why", async ({ page }) => {
  await openOrderCancelledElsewhere(page);
  page.on("dialog", (dialog) => void dialog.accept());

  await page.locator("[data-cancel-order]").click();

  await expect(page.locator("[data-cancel-error]")).toContainText("tidak dapat dibatalkan lagi");
  // A screen reader hears it, and on a narrow phone it neither breaks a rule nor the layout.
  await expect(page.locator('[aria-live="polite"] [data-cancel-error]')).toBeVisible();
  await readsWellOnAPhone(page);
});

test("a cancellation that got no answer says that too, and can be repeated", async ({ page }) => {
  await reviewOrder(page);
  await page.locator("[data-submit-order]").click();
  await page.waitForURL(/\/pesanan\?kode=/);
  page.on("dialog", (dialog) => void dialog.accept());
  await interceptFirstPost(page, `${ORDERS}/*/cancel`, (route) => route.abort("failed"));

  await page.locator("[data-cancel-order]").click();
  await expect(page.locator("[data-cancel-error]")).toContainText("belum dibatalkan");

  await page.locator("[data-cancel-order]").click();
  await expect(page.locator("[data-order-status]")).toHaveText("Dibatalkan");
  await expect(page.locator("[data-cancel-error]")).toBeEmpty();
});

test("a refused payment report says why", async ({ page }) => {
  await openOrderCancelledElsewhere(page);

  await page.locator("#confirm-amount").fill("55000.00");
  await page.locator("#confirm-transferred-at").fill("2026-12-23T10:00");
  await page.locator("[data-confirm-payment-form] button[type=submit]").click();

  await expect(page.locator("[data-confirm-error]")).toContainText("tidak lagi menunggu pembayaran");
});

test("a cart that is already ordered is not ordered again in other words", async ({ page }) => {
  await reviewOrder(page);
  // The store takes the order, the answer gets lost on the way back.
  await interceptFirstPost(page, ORDERS, async (route) => {
    await route.fetch();
    await route.abort("failed");
  });
  await page.locator("[data-submit-order]").click();
  await expect(page.locator("[data-submit-error]")).toBeVisible();

  await page.locator('[name="notes"]').evaluate((field: HTMLTextAreaElement) => {
    field.value = "Tolong dibungkus";
  });
  await page.locator("[data-submit-order]").click();

  await expect(page.locator("[data-submit-error-message]")).toContainText("sudah pernah dipesan");
});

test("a shop that is asked too often says how long to wait", async ({ page }) => {
  await page.goto("/product/kopi-arabika-kalteng-250g");
  await page.locator("[data-add-to-cart]").click();
  await expect(page.locator("[data-cart-feedback]")).toBeVisible();
  await refuseTooOften(page, "POST", "**/api/v1/commerce/storefront/cart/quote");

  await page.goto("/keranjang");

  await expect(page.getByRole("alert")).toContainText("Terlalu banyak percobaan. Coba lagi dalam 42 detik.");
  await readsWellOnAPhone(page);
});

const LOOKUPS = [
  {
    what: "the order a guest looks up",
    account: false,
    request: /\/storefront\/orders\/[^/]+$/,
    message: "[data-order-error]",
    notFound: "Pesanan tidak ditemukan. Periksa kembali kode dan nomor WhatsApp Anda.",
    ask: async (page: Page) => {
      await page.goto("/pesanan?kode=BJM-20261223-000000");
      await page.locator("#pesanan-phone").fill(PHONE);
      await page.locator("[data-phone-form] button[type=submit]").click();
    }
  },
  {
    what: "an order of the account",
    account: true,
    request: /\/storefront\/account\/orders\/[^/]+$/,
    message: "[data-order-error]",
    notFound: "Pesanan tidak ditemukan, atau bukan milik akun Anda.",
    ask: (page: Page) => page.goto("/akun/pesanan?kode=BJM-20261223-000000")
  },
  {
    what: "a conversation of the account",
    account: true,
    request: /\/storefront\/account\/conversations\/[^/]+$/,
    message: "[data-conversation-error]",
    notFound: "Percakapan tidak ditemukan, atau bukan milik akun Anda.",
    ask: (page: Page) => page.goto("/akun/pesan?id=00000000-0000-4000-8000-000000000000")
  }
];

for (const { what, account, request, message, notFound, ask } of LOOKUPS) {
  test(`${what}: a store that is busy or out of reach does not read as "not found"`, async ({ page }) => {
    if (account) await signIn(page);
    const text = page.locator(message);

    await refuseTooOften(page, "GET", request);
    await ask(page);
    await expect(text).toBeVisible();
    await expect(text).toHaveText("Terlalu banyak percobaan. Coba lagi dalam 42 detik.");
    await readsWellOnAPhone(page);
    await page.unroute(request);

    await page.route(request, (route) => route.abort("failed"));
    await ask(page);
    await expect(text).toBeVisible();
    await expect(text).toHaveText("Tidak bisa terhubung ke toko. Periksa koneksi internet Anda, lalu coba lagi.");
    await page.unroute(request);

    await ask(page);
    await expect(text).toBeVisible();
    await expect(text).toHaveText(notFound);
  });
}
