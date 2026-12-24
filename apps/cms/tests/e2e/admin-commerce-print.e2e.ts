/**
 * What the store prints from a screen, the receipt of the till (issue #758) and
 * the barcode labels (issue #759), is complete and stands alone on the paper.
 *
 * WRITE wave: each test switches a commerce feature on and restores it. One of
 * them sells a product, the other one gives a product a barcode.
 */
import { expect, test, type Locator, type Page } from "@playwright/test";

const seeded = Boolean(
  process.env.E2E_TENANT_ID &&
  process.env.E2E_LOGIN_IDENTIFIER &&
  process.env.E2E_PASSWORD
);
const SETTINGS = "/api/v1/tenant/modules/commerce/settings";
const PRODUCTS = "/api/v1/commerce/products";
const run = Date.now().toString(36);

/** Authenticated JSON call from the page, with the session of the app. */
const api = <Data>(
  page: Page,
  method: string,
  url: string,
  body?: unknown
): Promise<{ status: number; data: Data }> =>
  page.evaluate(
    async ({ method, url, body }) => {
      const answer = await fetch(url, {
        method,
        headers: {
          "content-type": "application/json",
          "idempotency-key": crypto.randomUUID()
        },
        body: body === undefined ? undefined : JSON.stringify(body)
      });
      return { status: answer.status, data: (await answer.json()).data };
    },
    { method, url, body }
  );

/** Runs `work` with these features switched on and restores the old ones. */
async function withFeatures(
  page: Page,
  on: Record<string, boolean>,
  work: () => Promise<void>
): Promise<void> {
  // A step that hangs must end before the test does, or nothing is restored.
  page.setDefaultTimeout(15_000);
  await page.goto("/admin");
  const { features } = (
    await api<{ effective: { features: Record<string, boolean> } }>(
      page,
      "GET",
      SETTINGS
    )
  ).data.effective;
  const switched = await api(page, "PATCH", SETTINGS, {
    features: { ...features, ...on }
  });
  expect(switched.status).toBe(200);
  try {
    await work();
  } finally {
    await page.goto("/admin");
    await api(page, "PATCH", SETTINGS, { features });
  }
}

const mm = (length: number): number => (length / 25.4) * 96;

/** Lays the page out for paper of this size and tells what is on it. */
async function onPaper(
  page: Page,
  element: Locator,
  widthMm: number,
  heightMm: number
) {
  const width = Math.floor(mm(widthMm));
  const height = Math.floor(mm(heightMm));
  await page.setViewportSize({ width, height });
  await page.emulateMedia({ media: "print" });
  const { left, top } = await element.evaluate((node) => {
    const box = node.getBoundingClientRect();
    return { left: box.left + scrollX, top: box.top + scrollY };
  });
  const pdf = await page.pdf({ width: `${width}px`, height: `${height}px` });
  return {
    left: Math.round(left),
    top: Math.round(top),
    // A browser shrinks a page that is wider than the paper.
    tooWide: await page.evaluate(
      () => document.documentElement.scrollWidth - innerWidth
    ),
    pages: pdf.toString("latin1").match(/\/Type \/Page\b/g)?.length
  };
}
const ALONE = { left: 0, top: 0, tooWide: 0, pages: 1 };

test.describe("what the store prints", () => {
  test.skip(!seeded, "requires a seeded tenant - CI e2e-smoke provides it");

  test("the receipt lists the products and the payments and fits the paper", async ({
    page
  }) => {
    // One word that is wider than the paper.
    const name = `Penyeimbangteganganlistrikotomatis ${run}`;
    await withFeatures(page, { pos: true, register: false }, async () => {
      const created = await api<{ id: string }>(page, "POST", PRODUCTS, {
        sku: `E2E-RECEIPT-${run}`,
        name,
        slug: `e2e-receipt-${run}`,
        price: "1250000.00",
        stock: 5
      });
      expect(created.status).toBe(201);
      // A new product is a draft, and the till sells active ones only.
      const url = `${PRODUCTS}/${created.data.id}`;
      const active = await api(page, "PATCH", url, { status: "active" });
      expect(active.status).toBe(200);

      await page.goto("/admin/commerce-pos");
      await page.locator("#pos-search-input").fill(name);
      await page.locator(".pos-result-btn", { hasText: name }).click();
      await page.locator(".pos-qty-input").fill("2");
      const amounts = page.locator('#pos-tenders [data-field="amount"]');
      await amounts.first().fill("1000000.00");
      await page.locator("#pos-add-tender").click();
      await amounts.nth(1).fill("1500000.00");
      await page.locator("#pos-submit").click();

      const receipt = page.locator("#pos-receipt");
      const line = receipt.locator('[data-receipt="lines"] td');
      const payment = receipt.locator('[data-receipt="payments"] dd');
      await expect(line).toHaveText([name, "2", "2500000.00"]);
      // The cash comes last: what it covers, then what was handed over.
      await expect(payment).toHaveText([
        "1500000.00",
        "1000000.00",
        "1000000.00"
      ]);

      const check = async (where: string) => {
        for (const cell of [...(await line.all()), ...(await payment.all())]) {
          await expect.soft(cell, where).toBeVisible();
        }
        const found = await receipt.evaluate((box) => {
          const words = (node: Element) => {
            const range = document.createRange();
            range.selectNodeContents(node);
            return range;
          };
          const right = (node: Element) =>
            words(node).getBoundingClientRect().right;
          const texts = (nodes: Iterable<Element>) =>
            [...nodes].map((node) => node.textContent);
          const table = box.querySelector("table")!.getBoundingClientRect();
          return {
            // How far the words of each amount end from the edge of the lines.
            amountEnds: [
              ...box.querySelectorAll(
                'tbody td:last-child, [data-receipt="payments"] dd'
              )
            ].map((node) => Math.round(table.right - right(node))),
            outside: texts(
              [...box.querySelectorAll("*")].filter(
                (node) => right(node) > box.getBoundingClientRect().right
              )
            ),
            brokenLabels: texts(
              [
                ...box.querySelectorAll(
                  ".pos-receipt-meta > :first-child, thead th"
                )
              ].filter((node) => words(node).getClientRects().length > 1)
            )
          };
        });
        expect.soft(found, where).toEqual({
          amountEnds: [0, 0, 0, 0],
          outside: [],
          brokenLabels: []
        });
      };

      // A printer for paper of 58 mm reaches 48 mm of it.
      for (const width of [58, 48]) {
        const paper = await onPaper(page, receipt, width, 200);
        expect.soft(paper, `${width} mm of paper`).toEqual(ALONE);
        await check(`${width} mm of paper`);
      }
      await page.emulateMedia({ media: "screen" });
      await page.setViewportSize({ width: 320, height: 700 });
      await check("a phone");
      expect(
        await page.evaluate(
          () => document.documentElement.scrollWidth - innerWidth
        )
      ).toBeLessThanOrEqual(0);
    });
  });

  test("the labels have their bars and the size that was asked for", async ({
    page
  }) => {
    await withFeatures(page, { barcode: true }, async () => {
      const created = await api<{ id: string }>(page, "POST", PRODUCTS, {
        sku: `E2E-LABEL-${run}`,
        name: `Kopi ${run}`,
        slug: `e2e-label-${run}`,
        price: "12500.00"
      });
      expect(created.status).toBe(201);
      const productId = created.data.id;
      const barcode = await api(page, "PUT", "/api/v1/commerce/barcodes", {
        productId,
        variantId: null,
        barcode: `E2E-${run}`
      });
      expect(barcode.status).toBe(200);

      await page.goto("/admin/commerce-labels");
      await page.locator(`input[name="ids"][value="${productId}"]`).check();
      for (const [field, value] of [
        ["columns", "2"],
        ["copies", "3"],
        ["widthMm", "50"],
        ["heightMm", "25"]
      ] as const) {
        await page.locator(`input[name="${field}"]`).fill(value);
      }
      await page.locator("#labels-preview").click();

      const sheet = page.locator("#label-sheet");
      const labels = sheet.locator(".label-cell");
      const bars = sheet.locator("svg");
      await expect(labels).toHaveCount(3);
      const check = async (where: string) => {
        for (const code of await bars.all()) {
          await expect.soft(code, where).toBeVisible();
          // Bars that a scanner can read have some height.
          const { height } = (await code.boundingBox())!;
          expect.soft(height, where).toBeGreaterThan(mm(8));
        }
        const [first, second, third] = await Promise.all(
          (await labels.all()).map((label) => label.boundingBox())
        );
        expect.soft(first!.width, where).toBeCloseTo(mm(50), 0);
        expect.soft(first!.height, where).toBeCloseTo(mm(25), 0);
        // Two columns: the second label beside the first, the third below it.
        expect.soft(second!.x, where).toBeGreaterThan(first!.x);
        expect.soft(second!.y, where).toBe(first!.y);
        expect.soft(third!.x, where).toBe(first!.x);
        expect.soft(third!.y, where).toBeGreaterThan(first!.y);
      };
      await check("the preview");

      const a4 = await onPaper(page, sheet, 210, 297);
      expect.soft(a4, "A4").toEqual(ALONE);
      await check("A4");
    });
  });

  test("a preview without labels prints the screen, not an empty sheet", async ({
    page
  }) => {
    await withFeatures(page, { barcode: true }, async () => {
      const unknown = crypto.randomUUID();
      await page.goto(`/admin/commerce-labels?ids=${unknown}&preview=1`);
      const message = page.locator('#label-preview [role="status"]');
      await expect(message).toBeVisible();
      await page.emulateMedia({ media: "print" });
      await expect(message).toBeVisible();
    });
  });
});
