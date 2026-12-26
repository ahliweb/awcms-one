/**
 * What the Enter key does in a form (issue #754).
 *
 * The browser sends a form on Enter even when its submit button stands in a step that is still hidden. A form with
 * steps has to answer with its visible step. A form whose script has not arrived yet must not send itself at all: it
 * has no address of its own, so the browser would load the same page with every field in the address, and an e-mail
 * address or a phone number would stand in the address bar, the history and the server's log.
 */
import { expect, test } from "@playwright/test";
import { isGroupActive } from "../../src/config/profil";

test.describe("before the page's script has run", () => {
  const FORMS = [
    { path: "/masuk", field: "#masuk-email", group: "toko" },
    { path: "/daftar", field: "#daftar-email", group: "toko" },
    { path: "/checkout", field: "#customer-phone", group: "toko" },
    { path: "/berita", field: "[data-buletin-email]", group: "berita" }
  ] as const;

  for (const { path, field, group } of FORMS) {
    test(`${path} keeps what was typed and stays where it is`, async ({ page }) => {
      test.skip(!isGroupActive(group), `Only built for the ${group} profile group.`);
      await page.route(/\/_astro\/.*\.js$/, (route) => route.abort());
      await page.goto(path);

      const input = page.locator(field).first();
      await input.fill("081234567890");
      const sentTo = page
        .waitForRequest((request) => request.isNavigationRequest(), { timeout: 2_000 })
        .then((request) => request.url(), () => "nowhere");
      await input.press("Enter");

      expect(await sentTo).toBe("nowhere");
      await expect(input).toHaveValue("081234567890");
    });
  }
});

test.describe("in a form with steps", () => {
  test.skip(!isGroupActive("toko"), "Only built for the toko profile group.");

  test("sign-in asks for the code", async ({ page }) => {
    await page.goto("/masuk");
    await page.locator("#masuk-email").fill("enter@example.test");
    await page.locator("#masuk-email").press("Enter");
    await expect(page.locator("#masuk-code")).toBeFocused();
  });

  test("registration asks for the code", async ({ page }) => {
    await page.goto("/daftar");
    await page.locator("#daftar-name").fill("Enter Test");
    await page.locator("#daftar-phone").fill("081234567890");
    await page.locator("#daftar-email").fill("enter-new@example.test");
    await page.locator("#daftar-email").press("Enter");
    await expect(page.locator("#daftar-code")).toBeFocused();
  });

  test.describe("checkout", () => {
    test.beforeEach(async ({ page }) => {
      await page.goto("/product/kopi-arabika-kalteng-250g");
      await page.locator("[data-add-to-cart]").click();
      await expect(page.locator("[data-cart-feedback]")).toBeVisible();
      await page.goto("/checkout");
      await page.locator("#customer-name").fill("Siti Rahma");
      await page.locator("#customer-phone").fill("081234567890");
    });

    test("goes from the contact to the address", async ({ page }) => {
      await page.locator("#customer-phone").press("Enter");
      await expect(page.locator('[data-step="address"]')).toBeVisible();
    });

    test("shows the summary after a voucher code and does not order yet", async ({ page }) => {
      const orders: string[] = [];
      page.on("request", (request) => {
        if (request.method() === "POST" && new URL(request.url()).pathname.endsWith("/orders")) orders.push(request.url());
      });
      await page.locator('[data-step-next="contact"]').click();
      await page.locator('[data-step-next="address"]').click();
      await page.getByLabel(/Ambil di toko/).check();
      await page.locator('[data-step-next="shipping"]').click();
      await page.getByLabel(/QRIS/).check();
      await page.locator("#voucher-code").fill("HEMAT10");
      await page.locator("#voucher-code").press("Enter");

      await expect(page.locator('[data-step="review"]')).toBeVisible();
      await expect(page.locator("[data-review-summary]")).toContainText("Rp");
      expect(orders).toEqual([]);
    });
  });
});
