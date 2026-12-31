/**
 * Saving a row of the store changes only what the person changed: a running
 * flash sale stays running and keeps its times, and a product keeps a category
 * that its list does not show and what somebody else changed meanwhile. A value
 * that a voucher cannot have is refused with a reason. In a real browser, in a time zone that is not UTC, against the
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

test("a saved product keeps what changed while its form was open", async ({
  page
}) => {
  test.skip(!seeded, "requires a seeded tenant and its database");
  const sku = `E2E-MEANWHILE-${run}`.toUpperCase();
  const id = await add(
    (tx) => tx`
      INSERT INTO awcms_commerce_products
        (tenant_id, name, slug, sku, price, stock, description, status)
      VALUES (${tenantId}, 'Gayo', ${sku.toLowerCase()}, ${sku}, 85000, 12,
              'Natural', 'active')
      RETURNING id`
  );
  const saved = async () => {
    const [row] = await query<Record<string, unknown>>(
      (tx) => tx`
        SELECT name, price::text AS price, stock, description, is_featured,
               min_purchase, promo_banner_title AS banner, kind
        FROM awcms_commerce_products WHERE id = ${id}`
    );
    return { ...row };
  };
  const form = page.locator(".product-edit-form");
  const open = page.locator("details:has(.product-edit-form) > summary");
  const saveButton = '.product-edit-form [type="submit"]';

  await page.goto(`/admin/commerce?q=${sku}`);
  await open.click();
  await expect(form.locator('[name="description"]')).toHaveValue("Natural");

  // Three are sold and a colleague edits the product.
  await query(
    (tx) => tx`
      UPDATE awcms_commerce_products
      SET stock = 9, price = 90000, description = 'Washed', is_featured = true,
          min_purchase = 2, promo_banner_title = 'New'
      WHERE id = ${id} RETURNING id`
  );
  await form.locator('[name="name"]').fill("Gayo Wine");
  await save(page, saveButton);
  const afterTheName = {
    name: "Gayo Wine",
    price: "90000.00",
    stock: 9,
    description: "Washed",
    is_featured: true,
    min_purchase: 2,
    banner: "New",
    kind: "standard"
  };
  expect(await saved()).toEqual(afterTheName);

  await open.click();
  await page.locator(saveButton).click();
  await expect(form.locator('[role="alert"]')).toBeVisible();

  await form.locator('[name="stock"]').fill("20");
  await form.locator('[name="description"]').fill("");
  await form.locator('[name="isFeatured"]').uncheck();
  const advanced = form.locator('[name="advancedFields"]');
  await advanced.fill(
    (await advanced.inputValue()).replace(
      '"promoBannerTitle": "New"',
      '"promoBannerTitle": "Last"'
    )
  );
  await save(page, saveButton);
  expect(await saved()).toEqual({
    ...afterTheName,
    stock: 20,
    description: null,
    is_featured: false,
    banner: "Last"
  });
});

test("a saved bundle keeps its contents until they are edited", async ({
  page
}) => {
  test.skip(!seeded, "requires a seeded tenant and its database");
  const sku = `E2E-BUNDLE-${run}`.toUpperCase();
  const partSku = `E2E-PART-${run}`.toUpperCase();
  const product = (values: { sku: string; kind: string; discount?: number }) =>
    add(
      (tx) => tx`
        INSERT INTO awcms_commerce_products
          (tenant_id, name, slug, sku, price, status, kind, bundle_pricing,
           bundle_discount_percent)
        VALUES (${tenantId}, 'Paket', ${values.sku.toLowerCase()},
                ${values.sku}, 85000, 'active', ${values.kind},
                ${values.discount === undefined ? "fixed" : "derived"},
                ${values.discount ?? null})
        RETURNING id`
    );
  const part = await product({ sku: partSku, kind: "standard" });
  const bundle = await product({ sku, kind: "bundle", discount: 10 });
  const line = await add(
    (tx) => tx`
      INSERT INTO awcms_commerce_bundle_components
        (tenant_id, bundle_product_id, position, component_product_id, quantity)
      VALUES (${tenantId}, ${bundle}, 1, ${part}, 2)
      RETURNING id`
  );
  const contents = () =>
    query<{ id: string; quantity: number; discount: string }>(
      (tx) => tx`
        SELECT c.id, c.quantity, p.bundle_discount_percent::text AS discount
        FROM awcms_commerce_bundle_components c
        JOIN awcms_commerce_products p ON p.id = c.bundle_product_id
        WHERE p.id = ${bundle} AND c.deleted_at IS NULL`
    );
  const form = page.locator(".product-edit-form");
  const open = page.locator("details:has(.product-edit-form) > summary");
  const saveButton = '.product-edit-form [type="submit"]';

  await page.goto(`/admin/commerce?q=${sku}`);
  await open.click();
  await form.locator('[name="name"]').fill("Paket Hemat");
  await save(page, saveButton);
  expect(await contents()).toEqual([
    { id: line, quantity: 2, discount: "10.00" }
  ]);

  await open.click();
  await form.locator('[name="bundleComponents"]').fill(`${partSku} x 3`);
  await save(page, saveButton);
  expect(await contents()).toEqual([
    { id: expect.any(String), quantity: 3, discount: "10.00" }
  ]);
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
  const value = page.locator("#voucher-value");

  await page.goto(`/admin/commerce-vouchers?id=${id}`);
  await expect(value).toHaveValue("10");
  await value.fill("1000");
  await page.locator("#voucher-submit").click();
  await expect(page.locator("#voucher-form-error")).toContainText("100");
  await expect(value).toBeFocused();
  expect(await saved()).toEqual([{ value: "10.00", status: "active" }]);

  await page.goto(`/admin/commerce-vouchers?id=${id}`);
  await page.locator("#voucher-status").selectOption("inactive");
  await save(page, "#voucher-submit");
  await expect(page.locator("#vouchers-notice")).toBeVisible();
  expect(await saved()).toEqual([{ value: "10.00", status: "inactive" }]);
});

test("a voucher is made in its own view, found in the list, changed and deleted", async ({
  page
}) => {
  test.skip(!seeded, "requires a seeded tenant and its database");
  const code = `E2E-NEW-${run}`.toUpperCase();
  const saved = () =>
    query(
      (tx) => tx`
        SELECT name, type, value::text AS value, min_order::text AS minimum,
               max_discount::text AS highest, quota, is_public AS public,
               starts_at = '2026-01-05T03:00:00Z' AS "startsAsTyped"
        FROM awcms_commerce_vouchers
        WHERE tenant_id = ${tenantId} AND code = ${code}
          AND deleted_at IS NULL`
    );
  const created = {
    name: "Gajian",
    type: "nominal",
    value: "15000.00",
    minimum: "0.00",
    highest: null,
    quota: 0,
    public: true,
    startsAsTyped: true
  };

  // The list stays narrowed on the way to a form and back.
  await page.goto(`/admin/commerce-vouchers?q=${code}`);
  await expect(page.locator('[data-empty="filtered"]')).toBeVisible();
  await page.locator("#voucher-new-link").click();
  await expect(page.locator("#commerce-vouchers-table")).toHaveCount(0);

  await page.locator("#voucher-code").fill(code.toLowerCase());
  await page.locator("#voucher-name").fill("Gajian");
  await expect(page.locator("#voucher-maxDiscount")).toBeVisible();
  await page.locator("#voucher-type").selectOption("free_shipping");
  await expect(page.locator("#voucher-value")).toBeHidden();
  await page.locator("#voucher-type").selectOption("nominal");
  await expect(page.locator("#voucher-maxDiscount")).toBeHidden();
  await page.locator("#voucher-value").fill("15000");
  await page.locator("#voucher-startsAt").fill("2026-01-05T10:00");
  await page.locator("#voucher-endsAt").fill("2026-01-04T10:00");
  await page.locator("#voucher-isPublic").check();

  // The window ends before it starts: the field is named, nothing is stored.
  await page.locator("#voucher-submit").click();
  await expect(page.locator("#voucher-endsAt")).toBeFocused();
  await expect(page.locator("#voucher-form-error")).toBeVisible();
  expect(await saved()).toEqual([]);

  await page.locator("#voucher-endsAt").fill("2099-01-05T10:00");
  await save(page, "#voucher-submit");
  const row = page.locator("[data-voucher-row]");
  await expect(row).toHaveCount(1);
  await expect(row.locator('[data-state="active"]')).toBeVisible();
  await expect(row.locator("input, select")).toHaveCount(0);
  expect(await saved()).toEqual([created]);

  await row.locator(".voucher-edit-link").click();
  await page.locator("#voucher-name").fill("Gajian Januari");
  await save(page, "#voucher-submit");
  expect(await saved()).toEqual([{ ...created, name: "Gajian Januari" }]);

  await row.locator(".voucher-delete-btn").click();
  await save(page, "#commerce-confirm-dialog-confirm");
  await expect(page.locator("#vouchers-notice")).toBeVisible();
  await expect(row).toHaveCount(0);
  expect(await saved()).toEqual([]);
});

test("a page that is opened again shows what is stored, not what was typed", async ({
  page
}) => {
  test.skip(!seeded, "requires a seeded tenant and its database");
  const name = `E2E-AGAIN-${run}`.toUpperCase();
  await add(
    (tx) => tx`
      INSERT INTO awcms_commerce_products
        (tenant_id, name, slug, sku, price, stock, status)
      VALUES (${tenantId}, 'Gayo', ${name.toLowerCase()}, ${name}, 85000, 12,
              'active')
      RETURNING id`
  );
  const voucher = await add(
    (tx) => tx`
      INSERT INTO awcms_commerce_vouchers
        (tenant_id, code, name, type, value, starts_at, ends_at)
      VALUES (${tenantId}, ${name}, 'Gajian', 'percentage', 10, '2026-01-01',
              '2099-01-01')
      RETURNING id`
  );
  const sale = await add(
    (tx) => tx`
      INSERT INTO awcms_commerce_flash_sales
        (tenant_id, name, slug, status, starts_at, ends_at)
      VALUES (${tenantId}, 'Sale Pagi', ${name.toLowerCase()}, 'scheduled',
              '2099-01-05T03:00:00Z', '2099-01-05T10:30:00Z')
      RETURNING id`
  );
  const form = page.locator(".product-edit-form");
  const stock = form.locator('[name="stock"]');
  const featured = form.locator('[name="isFeatured"]');
  const value = page.locator("#voucher-value");
  const saleName = page.locator(`[data-flash-sale-name="${sale}"]`);
  const saleEnd = page.locator(`[data-flash-sale-ends="${sale}"]`);

  await page.goto(`/admin/commerce?q=${name}`);
  await page.locator("details:has(.product-edit-form) > summary").click();
  await stock.fill("20");
  await featured.check();
  await page.goto(`/admin/commerce-vouchers?id=${voucher}`);
  await value.fill("30");
  await page.goto("/admin/commerce-flash-sales");
  await saleName.fill("Sale Sore");
  await saleEnd.fill("2099-01-06T08:15");
  await page.goto("/admin/commerce-vouchers");

  await page.goBack();
  await expect.soft(saleName).toHaveValue("Sale Pagi");
  await expect.soft(saleEnd).toHaveValue("2099-01-05T17:30");
  await page.goBack();
  await expect.soft(value).toHaveValue("10");
  await page.goBack();
  await expect.soft(stock).toHaveValue("12");
  await expect.soft(featured).not.toBeChecked();
});
