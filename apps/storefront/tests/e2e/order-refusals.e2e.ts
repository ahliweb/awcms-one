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
  await page.setViewportSize({ width: 360, height: 740 });
  const { violations } = await new AxeBuilder({ page }).withTags(["wcag2a", "wcag2aa", "wcag21a", "wcag21aa"]).analyze();
  expect(violations.filter(({ impact }) => impact === "serious" || impact === "critical")).toEqual([]);
  expect(await page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth)).toBe(true);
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
  // The headers the CMS sends with this answer: the browser hides `Retry-After` without the second one.
  await page.route("**/api/v1/commerce/storefront/cart/quote", (route) =>
    route.request().method() === "POST"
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

  await page.goto("/keranjang");

  await expect(page.getByRole("alert")).toContainText("Terlalu banyak percobaan. Coba lagi dalam 42 detik.");
});
