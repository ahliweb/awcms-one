/**
 * Saving a product keeps the sales made since its form was opened: the form
 * sends the stock only when the person changed it (ADR-0072). In a real browser
 * against the real route.
 *
 * Needs `DATABASE_URL` (the migration owner) to add the product and to sell from
 * it while the form is open; skipped without it. WRITE wave: the product stays.
 */
import { expect, test, type Page } from "@playwright/test";

const tenantId = process.env.E2E_TENANT_ID;
const databaseUrl = process.env.DATABASE_URL;
const seeded = Boolean(
  tenantId &&
  process.env.E2E_LOGIN_IDENTIFIER &&
  process.env.E2E_PASSWORD &&
  databaseUrl
);
const sku = `E2E-STOCK-${Date.now().toString(36)}`.toUpperCase();

type Saved = { name: string; stock: number };

/**
 * Runs one statement about the product. Returns its rows as a plain array,
 * because `toEqual` of Playwright also compares the class of a list.
 */
async function query(run: (tx: Bun.SQL) => Promise<unknown>): Promise<Saved[]> {
  const sql = new Bun.SQL(databaseUrl!, { max: 1 });
  try {
    const rows = await sql.begin(async (tx: Bun.SQL) => {
      await tx.unsafe(`SET LOCAL app.current_tenant_id = '${tenantId}'`);
      return run(tx);
    });
    return [...(rows as Saved[])];
  } finally {
    await sql.close();
  }
}

const saved = () =>
  query(
    (tx) => tx`
      SELECT name, stock FROM awcms_commerce_products
      WHERE tenant_id = ${tenantId} AND sku = ${sku}`
  );

async function openForm(page: Page) {
  await page.goto(`/admin/commerce?q=${sku}`);
  await page.locator("details:has(.product-edit-form) > summary").click();
  return page.locator(".product-edit-form");
}

/** A save that worked loads the page again. */
async function save(page: Page): Promise<void> {
  const loadedAgain = page.waitForEvent("load");
  await page.locator('.product-edit-form [type="submit"]').click();
  await loadedAgain;
}

test("a product form saves the stock only when it was changed", async ({
  page
}) => {
  test.skip(!seeded, "requires a seeded tenant and its database");
  await query(
    (tx) => tx`
      INSERT INTO awcms_commerce_products
        (tenant_id, name, slug, sku, price, status, stock)
      VALUES (${tenantId}, 'Gayo', ${sku.toLowerCase()}, ${sku},
              85000, 'active', 7)`
  );

  let form = await openForm(page);
  await query(
    (tx) => tx`
      UPDATE awcms_commerce_products SET stock = stock - 2
      WHERE tenant_id = ${tenantId} AND sku = ${sku}`
  );
  await form.locator('[name="name"]').fill("Gayo, washed");
  await save(page);
  expect(await saved()).toEqual([{ name: "Gayo, washed", stock: 5 }]);

  form = await openForm(page);
  await form.locator('[name="stock"]').fill("9");
  await save(page);
  expect(await saved()).toEqual([{ name: "Gayo, washed", stock: 9 }]);
});
