/**
 * The report of a catalog import is readable: each problem of a row stands on a
 * line of its own, and a row that has one is tinted (issue #758). A script adds
 * the rows, and a scoped style of Astro does not reach those by itself.
 *
 * WRITE wave: it only validates a file, but the route is a `POST`.
 */
import { expect, test } from "@playwright/test";

const seeded = Boolean(
  process.env.E2E_TENANT_ID &&
  process.env.E2E_LOGIN_IDENTIFIER &&
  process.env.E2E_PASSWORD
);
const run = Date.now().toString(36);

test.describe("the report of a catalog import", () => {
  test.skip(!seeded, "requires a seeded tenant - CI e2e-smoke provides it");

  test("every problem of a row stands on a line of its own", async ({
    page
  }) => {
    // Wide enough for both problems on one line.
    await page.setViewportSize({ width: 1920, height: 900 });
    await page.goto("/admin/commerce-catalog-import");
    await page.locator("#catalog-import-file").setInputFiles({
      name: "catalog.csv",
      mimeType: "text/csv",
      buffer: Buffer.from(
        [
          "sku,name,slug,price,stock",
          `E2E-GOOD-${run},Kopi,e2e-good-${run},1000.00,1`,
          `E2E-BAD-${run},Kopi,e2e-bad-${run},murah,banyak`
        ].join("\n")
      )
    });
    await page.locator("#catalog-import-validate").click();

    const rows = page.locator("#catalog-import-report tbody tr");
    await expect(rows).toHaveCount(2);
    const starts = await rows
      .last()
      .locator("td")
      .last()
      .evaluate((cell) => {
        const text = cell.firstChild as Text;
        return ["price:", "stock:"].map((column) => {
          const at = text.data.indexOf(column);
          const words = document.createRange();
          words.setStart(text, at);
          words.setEnd(text, at + column.length);
          const { left, top } = words.getBoundingClientRect();
          return { left: Math.round(left), top: Math.round(top) };
        });
      });
    expect(starts[1]!.left).toBe(starts[0]!.left);
    expect(starts[1]!.top).toBeGreaterThan(starts[0]!.top);

    const tint = (row: number) =>
      rows.nth(row).evaluate((node) => getComputedStyle(node).backgroundColor);
    expect(await tint(1)).not.toBe(await tint(0));
  });
});
