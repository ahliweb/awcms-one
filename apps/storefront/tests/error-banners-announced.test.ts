/**
 * A refused form or a failed lookup shows a red banner that was hidden until
 * then. A screen reader says it only when the banner is a live region
 * (WCAG 2.1, 4.1.3 Status Messages).
 */
import { expect, test } from "bun:test";
import { Glob } from "bun";

const ROOT = new URL("../", import.meta.url).pathname;

test("every error banner that appears later is announced to a screen reader", async () => {
  let banners = 0;
  const silent: string[] = [];
  for (const file of new Glob("src/**/*.astro").scanSync(ROOT)) {
    const page = new HTMLRewriter().on(".toko-banner--danger[hidden]", {
      element(banner) {
        banners += 1;
        if (banner.getAttribute("role") !== "alert") silent.push(file);
      }
    });
    page.transform(await Bun.file(`${ROOT}${file}`).text());
  }

  expect(silent.sort()).toEqual([]);
  expect(banners).toBeGreaterThan(15);
});
