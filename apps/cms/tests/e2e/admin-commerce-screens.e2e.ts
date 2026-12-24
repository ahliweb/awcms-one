/**
 * Every static store screen in a real browser (issue #647, step 4): no critical
 * or serious axe finding in either theme or at phone width, and no sideways
 * scroll. The shared sweeps (`a11y-axe`, `responsive-360`) scan no store screen,
 * or see only the notice of a feature that is switched off.
 *
 * WRITE wave: it turns every commerce feature on and restores them afterwards.
 * It writes no other row, so tables with rows are not covered here.
 */
import AxeBuilder from "@axe-core/playwright";
import { expect, test, type Page } from "@playwright/test";

import { THEME_STORAGE_KEY } from "../../src/lib/security/theme-init-script";
import { ADMIN_PAGES_ROOT, discoverAdminRoutes } from "./support/admin-routes";

const seeded = Boolean(
  process.env.E2E_TENANT_ID &&
  process.env.E2E_LOGIN_IDENTIFIER &&
  process.env.E2E_PASSWORD
);
const baseUrl = process.env.E2E_BASE_URL ?? "http://localhost:4321";
const SETTINGS = "/api/v1/tenant/modules/commerce/settings";
const WCAG_TAGS = ["wcag2a", "wcag2aa", "wcag21a", "wcag21aa", "wcag22aa"];
const PHONE = { width: 360, height: 780 };
const DESKTOP = { width: 1440, height: 900 };

const screens = discoverAdminRoutes(ADMIN_PAGES_ROOT)
  .filter((route) => !route.dynamic && route.url.startsWith("/admin/commerce"))
  .map((route) => route.url);

let featuresBefore: Record<string, boolean> | null = null;

/** Reads the feature switches, or writes them when `features` is given. */
const switches = (
  page: Page,
  features?: Record<string, boolean>
): Promise<{ status: number; features: Record<string, boolean> }> =>
  page.evaluate(
    async ({ url, body }) => {
      const answer = await fetch(url, {
        method: body ? "PATCH" : "GET",
        headers: {
          "content-type": "application/json",
          "idempotency-key": crypto.randomUUID()
        },
        body
      });
      const { data } = await answer.json();
      return { status: answer.status, features: data?.effective?.features };
    },
    { url: SETTINGS, body: features && JSON.stringify({ features }) }
  );

async function open(
  page: Page,
  url: string,
  theme: "light" | "dark",
  size: typeof PHONE
): Promise<void> {
  await page.setViewportSize(size);
  await page.goto(url);
  await page.evaluate(
    ([key, value]) => localStorage.setItem(key!, value!),
    [THEME_STORAGE_KEY, theme]
  );
  expect((await page.reload())?.status()).toBe(200);
}

const pixelsPastTheRightEdge = (page: Page): Promise<number> =>
  page.evaluate(() => document.documentElement.scrollWidth - window.innerWidth);

async function blockingFindings(page: Page): Promise<string[]> {
  const { violations } = await new AxeBuilder({ page })
    .withTags(WCAG_TAGS)
    .analyze();
  return violations
    .filter((v) => v.impact === "critical" || v.impact === "serious")
    .flatMap((v) => v.nodes.map((n) => `${v.id}: ${n.target.join(" ")}`));
}

test.describe("store admin screens", () => {
  test.skip(!seeded, "requires a seeded tenant - CI e2e-smoke provides it");
  // The entrance and color transitions would be measured halfway otherwise.
  test.use({ reducedMotion: "reduce" });

  test.beforeEach(async ({ context }) => {
    await context.addCookies([
      { name: "awcms_locale", value: "id", url: baseUrl }
    ]);
  });

  test.beforeAll(async ({ browser }) => {
    const page = await browser.newPage({ baseURL: baseUrl });
    await page.goto("/admin");
    featuresBefore = (await switches(page)).features;
    const all = Object.keys(featuresBefore).map((key) => [key, true]);
    expect((await switches(page, Object.fromEntries(all))).status).toBe(200);
    await page.close();
  });

  test.afterAll(async ({ browser }) => {
    if (!featuresBefore) return;
    const page = await browser.newPage({ baseURL: baseUrl });
    await page.goto("/admin");
    await switches(page, featuresBefore);
    await page.close();
  });

  test("the route walk found the screens", () => {
    expect(screens.length).toBeGreaterThan(25);
  });

  for (const url of screens) {
    test(`${url} has no blocking finding and fits a phone`, async ({
      page
    }) => {
      for (const theme of ["light", "dark"] as const) {
        await open(page, url, theme, DESKTOP);
        expect
          .soft(await blockingFindings(page), `${theme}, 1440px`)
          .toEqual([]);
        expect
          .soft(
            await pixelsPastTheRightEdge(page),
            `past the edge, ${theme}, 1440px`
          )
          .toBeLessThan(2);
      }

      await open(page, url, "light", PHONE);
      expect.soft(await blockingFindings(page), "light, 360px").toEqual([]);
      expect
        .soft(await pixelsPastTheRightEdge(page), "past the edge at 360px")
        .toBeLessThan(2);

      // A list is as wide as the longest name in it, of a product for example.
      await page.evaluate(() => {
        for (const list of document.querySelectorAll("select")) {
          list.add(
            new Option("Kopi arabika Gayo sangrai sedang 1 kg ".repeat(3))
          );
        }
      });
      expect
        .soft(await pixelsPastTheRightEdge(page), "with long names in lists")
        .toBeLessThan(2);
    });
  }

  test("a feature switch reacts wherever it is painted", async ({ page }) => {
    await open(page, "/admin/commerce-settings", "light", DESKTOP);
    const painted = page.locator(".admin-toggle").first();
    const { width, height } = (await painted.boundingBox())!;

    for (const position of [
      { x: width / 2, y: 1 },
      { x: width / 2, y: height - 1 },
      { x: 1, y: height / 2 },
      { x: width - 1, y: height / 2 }
    ]) {
      const wasOn = await painted.getByRole("checkbox").isChecked();
      await painted.click({ position });
      await expect(painted.getByRole("checkbox")).toBeChecked({
        checked: !wasOn
      });
    }
  });

  test("the sales report shows one table at a time, by keyboard", async ({
    page
  }) => {
    await open(page, "/admin/commerce-reports", "light", DESKTOP);
    const products = page.locator("#sales-by-product");
    const categories = page.locator("#sales-by-category");
    await expect(products).toBeVisible();
    await expect(categories).toBeHidden();

    await page.getByRole("radio", { name: "Per produk" }).focus();
    await page.keyboard.press("ArrowRight");

    await expect(
      page.getByRole("radio", { name: "Per kategori" })
    ).toBeFocused();
    await expect(products).toBeHidden();
    await expect(categories).toBeVisible();
    await expect(
      page.locator(".admin-segmented-option", { hasText: "Per kategori" })
    ).toHaveCSS("outline-style", "solid");

    await page.getByText("Per produk", { exact: true }).click();
    await expect(products).toBeVisible();
    await expect(categories).toBeHidden();
  });

  test("commissions can be filtered on a phone", async ({ page }) => {
    await open(page, "/admin/commerce-affiliates", "light", PHONE);
    const filter = page.getByRole("navigation", {
      name: "Filter berdasarkan status"
    });

    await filter.getByRole("link", { name: "Disetujui", exact: true }).click();

    await expect(page).toHaveURL(/commissionStatus=approved/);
    await expect(filter.locator('[aria-current="page"]')).toHaveText(
      "Disetujui"
    );
  });

  test("the keyboard shortcuts of the till fit a phone", async ({ page }) => {
    const narrow = { width: 320, height: 780 };
    await open(page, "/admin/commerce-pos", "light", narrow);
    await page.locator("#pos-shortcuts-open").click();
    const dialog = page.locator("#pos-shortcuts-dialog");
    await expect(dialog).toBeVisible();

    const { sideways, unnamed } = await dialog.evaluate((box) => {
      const names = [...box.querySelectorAll("th")].map((th) =>
        th.textContent!.trim()
      );
      return {
        sideways: box.scrollWidth - box.clientWidth,
        // Without the header row, each cell says which column it is.
        unnamed: [...box.querySelectorAll("tbody tr")].filter((row) =>
          [...row.children]
            .slice(0, 2)
            .some(
              (cell, column) =>
                getComputedStyle(cell, "::before").content !==
                `"${names[column]}"`
            )
        ).length
      };
    });
    expect.soft(sideways).toBeLessThanOrEqual(0);
    expect.soft(unnamed).toBe(0);
    expect(await blockingFindings(page)).toEqual([]);
  });

  // The server refuses two things on these forms: a text that is too long,
  // which the form does not let through, and an image the store cannot show.
  for (const { url, form, texts, image, button, refusal } of [
    {
      url: "/admin/commerce-popup",
      form: "popup",
      texts: { title: 200, body: 1000, linkUrl: 2000, buttonText: 50 },
      image: "mediaObjectId",
      button: "Buat popup",
      refusal:
        "Tidak dapat membuat popup. Pastikan ID objek media adalah gambar aktif yang sudah terverifikasi."
    },
    {
      url: "/admin/commerce-testimonials",
      form: "testimonial",
      texts: { authorName: 200, authorRole: 100, body: 2000 },
      image: "avatarMediaObjectId",
      button: "Buat testimoni",
      refusal:
        "Tidak dapat membuat testimoni. Pastikan ID objek media avatar adalah gambar aktif yang sudah terverifikasi."
    }
  ]) {
    test(`${url} says that the image was refused`, async ({ page }) => {
      await open(page, url, "light", DESKTOP);
      for (const [name, longest] of Object.entries(texts)) {
        const text = page.locator(`#${form}-${name}`);
        await expect(text).toHaveAttribute("maxlength", String(longest));
        await text.fill("Diskon akhir tahun");
      }
      await page.locator(`#${form}-${image}`).fill(crypto.randomUUID());

      await page.getByRole("button", { name: button }).click();

      await expect(page.locator(`#${form}-create-error`)).toHaveText(refusal);
    });
  }
});
