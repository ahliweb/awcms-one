/**
 * Saving a row of the store changes only what the person changed: a running
 * flash sale stays running and keeps its times, and a product keeps a category
 * that its list does not show. A value that a voucher cannot have is refused
 * with a reason. In a real browser, in a time zone that is not UTC, against the
 * real routes.
 *
 * Needs `DATABASE_URL` (the migration owner) to add the rows; skipped without
 * it. WRITE wave: the rows stay.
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
const run = Date.now().toString(36);

test.use({ timezoneId: "Asia/Jakarta" });

/**
 * Runs one statement as the tenant. Returns its rows as a plain array, because
 * `toEqual` of Playwright also compares the class of a list.
 */
async function query<Row>(
  statement: (tx: Bun.SQL) => Promise<unknown>
): Promise<Row[]> {
  const sql = new Bun.SQL(databaseUrl!, { max: 1 });
  try {
    const rows = await sql.begin(async (tx: Bun.SQL) => {
      await tx.unsafe(`SET LOCAL app.current_tenant_id = '${tenantId}'`);
      return statement(tx);
    });
    return [...(rows as Row[])];
  } finally {
    await sql.close();
  }
}

/** Adds one row (`INSERT … RETURNING id`) and returns its id. */
async function add(
  statement: (tx: Bun.SQL) => Promise<unknown>
): Promise<string> {
  const [row] = await query<{ id: string }>(statement);
  return row!.id;
}

/** A save that worked loads the page again. */
async function save(page: Page, selector: string): Promise<void> {
  const loadedAgain = page.waitForEvent("load");
  await page.locator(selector).click();
  await loadedAgain;
}

test("a saved flash sale keeps its times and goes on running", async ({
  page
}) => {
  test.skip(!seeded, "requires a seeded tenant and its database");
  const slug = `e2e-sale-${run}`;
  // 10:00:30 and 17:30:45 in Jakarta: the field shows minutes, the row has seconds.
  const startsAt = "2026-01-05T03:00:30.000Z";
  const endsAt = "2099-01-05T10:30:45.000Z";
  const id = await add(
    (tx) => tx`
      INSERT INTO awcms_commerce_flash_sales
        (tenant_id, name, slug, starts_at, ends_at, status)
      VALUES (${tenantId}, 'Sale Malam', ${slug}, ${startsAt}, ${endsAt},
              'active')
      RETURNING id`
  );
  const saved = async () => {
    const [row] = await query<{
      name: string;
      status: string;
      starts_at: Date;
      ends_at: Date;
    }>(
      (tx) => tx`
        SELECT name, status, starts_at, ends_at
        FROM awcms_commerce_flash_sales WHERE id = ${id}`
    );
    return {
      name: row!.name,
      status: row!.status,
      startsAt: row!.starts_at.toISOString(),
      endsAt: row!.ends_at.toISOString()
    };
  };
  const saveButton = `.flash-sale-save-btn[data-flash-sale-id="${id}"]`;

  await page.goto("/admin/commerce-flash-sales");
  await expect(page.locator(`[data-flash-sale-starts="${id}"]`)).toHaveValue(
    "2026-01-05T10:00"
  );
  await expect(page.locator(`[data-flash-sale-ends="${id}"]`)).toHaveValue(
    "2099-01-05T17:30"
  );
  await expect(page.locator(`[data-flash-sale-status="${id}"]`)).toHaveValue(
    "active"
  );

  await page.locator(`[data-flash-sale-name="${id}"]`).fill("Sale Subuh");
  await save(page, saveButton);
  expect(await saved()).toEqual({
    name: "Sale Subuh",
    status: "active",
    startsAt,
    endsAt
  });

  await page.locator(`[data-flash-sale-ends="${id}"]`).fill("2099-01-06T08:15");
  await save(page, saveButton);
  expect(await saved()).toEqual({
    name: "Sale Subuh",
    status: "active",
    startsAt,
    endsAt: "2099-01-06T01:15:00.000Z"
  });

  await page.locator(`[data-flash-sale-status="${id}"]`).selectOption("draft");
  await save(page, saveButton);
  expect((await saved()).status).toBe("draft");
});

test("a saved product keeps a category that the list does not show", async ({
  page
}) => {
  test.skip(!seeded, "requires a seeded tenant and its database");
  const sku = `E2E-CATEGORY-${run}`.toUpperCase();
  // The screen lists the newest categories only; this one is older than all.
  const categoryId = await add(
    (tx) => tx`
      INSERT INTO awcms_commerce_categories (tenant_id, name, slug, created_at)
      VALUES (${tenantId}, 'Kopi Lama', ${`e2e-old-${run}`}, '2020-01-01')
      RETURNING id`
  );
  await query(
    (tx) => tx`
      INSERT INTO awcms_commerce_categories (tenant_id, name, slug)
      SELECT ${tenantId}, 'Kategori ' || n, ${`e2e-${run}-`} || n
      FROM generate_series(1, 100) AS n`
  );
  await query(
    (tx) => tx`
      INSERT INTO awcms_commerce_products
        (tenant_id, name, slug, sku, price, status, category_id)
      VALUES (${tenantId}, 'Gayo', ${sku.toLowerCase()}, ${sku}, 85000,
              'active', ${categoryId})`
  );

  await page.goto(`/admin/commerce?q=${sku}`);
  await page.locator("details:has(.product-edit-form) > summary").click();
  const form = page.locator(".product-edit-form");
  await expect(form.locator('[name="categoryId"] option:checked')).toHaveText(
    "Kopi Lama"
  );

  await form.locator('[name="name"]').fill("Gayo, washed");
  await save(page, '.product-edit-form [type="submit"]');
  expect(
    await query(
      (tx) => tx`
        SELECT name, category_id FROM awcms_commerce_products
        WHERE tenant_id = ${tenantId} AND sku = ${sku}`
    )
  ).toEqual([{ name: "Gayo, washed", category_id: categoryId }]);
});

test("a voucher above 100 percent is refused with the reason and stays as it was", async ({
  page
}) => {
  test.skip(!seeded, "requires a seeded tenant and its database");
  const id = await add(
    (tx) => tx`
      INSERT INTO awcms_commerce_vouchers
        (tenant_id, code, name, type, value, starts_at, ends_at)
      VALUES (${tenantId}, ${`E2E${run}`.toUpperCase()}, 'Gajian',
              'percentage', 10, '2026-01-01', '2099-01-01')
      RETURNING id`
  );
  const saved = () =>
    query(
      (tx) => tx`
        SELECT value::text AS value, status
        FROM awcms_commerce_vouchers WHERE id = ${id}`
    );
  const saveButton = `.voucher-save-btn[data-voucher-id="${id}"]`;

  await page.goto("/admin/commerce-vouchers");
  await page.locator(`[data-voucher-value="${id}"]`).fill("1000");
  await page.locator(saveButton).click();
  await expect(page.locator("#voucher-action-error")).toContainText("100");
  expect(await saved()).toEqual([{ value: "10.00", status: "active" }]);

  await page.goto("/admin/commerce-vouchers");
  await page.locator(`[data-voucher-status="${id}"]`).selectOption("inactive");
  await save(page, saveButton);
  expect(await saved()).toEqual([{ value: "10.00", status: "inactive" }]);
});
