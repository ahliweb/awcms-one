/**
 * Pictures are shown in the size that the styles ask for (issue #753).
 *
 * The addresses of the stub's pictures cannot be loaded, so in every other spec a picture is a broken one and its size
 * says nothing. Here each of them is answered with a real picture. It is wider than any place for it and has a shape
 * (3:1) that no style asks for, so a box that follows the file, or its `height` attribute, differs from the styles.
 */
import { expect, test, type Page } from "@playwright/test";
import { ACTIVE_PROFILE, KEY_PAGES } from "./profil-halaman";

/** Answers every picture of another site with one of this size. */
async function answerPictures(page: Page, width: number, height: number): Promise<void> {
  const body = `<svg xmlns="http://www.w3.org/2000/svg" width="${width}" height="${height}"><rect width="${width}" height="${height}" fill="#7c9a5e"/></svg>`;
  await page.route(/^https:\/\/[a-z-]+\.example\.test\//, (route) =>
    route.request().resourceType() === "image"
      ? route.fulfill({ contentType: "image/svg+xml", body })
      : route.fallback()
  );
}

/**
 * The visible pictures that have no place yet, or not the shape that their styles name. Without the promo popup: the
 * CMS does not tell the size of its picture, so it has no place until it is loaded. It has a test of its own.
 */
function wrongSizes(page: Page): Promise<string[]> {
  return page.evaluate(() =>
    [...document.images]
      .filter((image) => image.checkVisibility() && !image.closest("dialog"))
      .flatMap((image) => {
        const { width, height } = image.getBoundingClientRect();
        const { aspectRatio } = getComputedStyle(image);
        const [across, down] = aspectRatio.split("/").map(Number);
        const wrong = !(width > 0 && height > 0) || (across && down && Math.abs(width / height - across / down) > 0.05);
        return wrong ? [`.${image.className || image.parentElement!.className}: ${width} x ${height}, asked ${aspectRatio}`] : [];
      })
  );
}

for (const keyPage of KEY_PAGES) {
  test(`${ACTIVE_PROFILE}/${keyPage.name} (${keyPage.path}) shows every picture in its shape`, async ({ page }) => {
    await answerPictures(page, 1800, 600);
    for (const width of [360, 1280]) {
      await page.setViewportSize({ width, height: 800 });
      // Pictures further down are not loaded yet at this point; their place has to be there already.
      await page.goto(keyPage.path);
      expect(await wrongSizes(page), `at ${width}px`).toEqual([]);
    }
  });
}

for (const [shape, across, down] of [["wide", 1800, 600], ["tall", 1080, 1920]] as const) {
  for (const width of [360, 1280]) {
    test(`the promo popup shows a whole ${shape} picture, its title and its button at ${width}px`, async ({ page }) => {
      test.skip(ACTIVE_PROFILE !== "toko", "Only the shop has a promo popup.");
      await answerPictures(page, across, down);
      await page.setViewportSize({ width, height: 800 });
      await page.goto("/");

      const popup = page.locator("dialog[data-promo-popup][open]");
      const picture = popup.locator("img");
      await expect.poll(() => picture.evaluate((image: HTMLImageElement) => image.naturalWidth)).toBe(across);

      // In the popup's own scroll box a cut-off picture shows as content that is wider than the popup.
      expect(await popup.evaluate((dialog) => dialog.scrollWidth - dialog.clientWidth)).toBe(0);
      await expect(picture).toBeInViewport({ ratio: 1 });
      await expect(popup.getByRole("heading")).toBeInViewport({ ratio: 1 });
      await expect(popup.getByRole("link", { name: "Lihat Promo" })).toBeInViewport({ ratio: 1 });
    });
  }
}
