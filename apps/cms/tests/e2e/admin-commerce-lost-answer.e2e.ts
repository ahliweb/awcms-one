/**
 * An answer that gets lost on the way to a commerce admin screen, in a real
 * browser against the real routes (issue #699).
 *
 * The first request of a case reaches the server and is saved there. Then its
 * answer is thrown away, as a dropped connection does, and the operator presses
 * the same button again. Every case counts what the database holds afterwards.
 * The screen says that no answer came, not that saving failed (issue #706).
 *
 * Needs `DATABASE_URL` (the migration owner) to add a product and to count rows;
 * skipped without it. WRITE wave: it turns commerce features on and restores
 * them afterwards, and it writes orders, quotations, gift cards and expenses.
 */
import AxeBuilder from "@axe-core/playwright";
import { expect, test, type Page } from "@playwright/test";

const tenantId = process.env.E2E_TENANT_ID;
const databaseUrl = process.env.DATABASE_URL;
const seeded = Boolean(
  tenantId &&
  process.env.E2E_LOGIN_IDENTIFIER &&
  process.env.E2E_PASSWORD &&
  databaseUrl
);
const baseUrl = process.env.E2E_BASE_URL ?? "http://localhost:4321";
const SETTINGS = "/api/v1/tenant/modules/commerce/settings";
const SALES = "/api/v1/commerce/pos/orders";
const EXPENSES = "/api/v1/commerce/expenses";
const WCAG_TAGS = ["wcag2a", "wcag2aa", "wcag21a", "wcag21aa"];

/** The two shared sentences and the question, as each language renders them. */
const WORDS = {
  en: {
    unanswered:
      "The server did not answer, and the change may already be saved. Check the connection and press the button again without changing anything: the same request is carried out only once.",
    notSent:
      "Nothing was sent. Check first whether the earlier request was carried out.",
    question: "Send it again as a new request?",
    cancel: "Cancel"
  },
  id: {
    unanswered:
      "Server tidak menjawab, dan perubahan ini mungkin sudah tersimpan. Periksa koneksi, lalu tekan tombolnya sekali lagi tanpa mengubah isian: permintaan yang sama hanya dijalankan satu kali.",
    notSent:
      "Tidak ada yang dikirim. Periksa dulu apakah permintaan sebelumnya sudah dijalankan.",
    question: "Kirim lagi sebagai permintaan baru?",
    cancel: "Batal"
  }
} as const;

const stamp = Date.now().toString(36);
const productName = `Lost answer coffee ${stamp}`;
let productId = "";
let featuresBefore: Record<string, boolean> | null = null;

/** Authenticated JSON call from the page, so the session cookie is the one the app issued. */
async function api<T = unknown>(
  page: Page,
  method: string,
  url: string,
  body?: unknown
): Promise<{ status: number; json: { data?: T } }> {
  return page.evaluate(
    async ({ method, url, body }) => {
      const response = await fetch(url, {
        method,
        headers: {
          "content-type": "application/json",
          "idempotency-key": crypto.randomUUID()
        },
        body: body === undefined ? undefined : JSON.stringify(body)
      });
      return { status: response.status, json: await response.json() };
    },
    { method, url, body }
  );
}

async function query<T>(run: (tx: Bun.SQL) => Promise<unknown>): Promise<T[]> {
  const sql = new Bun.SQL(databaseUrl!, { max: 1 });
  try {
    return (await sql.begin(async (tx: Bun.SQL) => {
      await tx.unsafe(`SET LOCAL app.current_tenant_id = '${tenantId}'`);
      return run(tx);
    })) as T[];
  } finally {
    await sql.close();
  }
}

/** The order codes of every sale of this file's product, oldest first. */
const sales = async (): Promise<string[]> =>
  (
    await query<{ order_code: string }>(
      (tx) => tx`
        SELECT o.order_code
        FROM awcms_commerce_orders o
        JOIN awcms_commerce_order_items i
          ON i.tenant_id = o.tenant_id AND i.order_id = o.id
        WHERE o.tenant_id = ${tenantId} AND i.product_id = ${productId}
        ORDER BY o.created_at`
    )
  ).map((row) => row.order_code);

/** The next POST to `path` is saved by the server; the page never gets its answer. */
async function loseNextAnswer(page: Page, path: string): Promise<void> {
  let lost = false;
  await page.route(`**${path}`, async (route) => {
    if (lost || route.request().method() !== "POST") return route.fallback();
    lost = true;
    expect((await route.fetch()).ok()).toBe(true);
    await route.abort("connectionreset");
  });
}

/** One cup in the cart, paid with a note that is large enough. */
async function ringUp(page: Page): Promise<void> {
  await page.locator("#pos-search-input").fill(productName);
  await page.locator(".pos-result-btn", { hasText: productName }).click();
  await page
    .locator('#pos-tenders [data-field="amount"]')
    .first()
    .fill("100000");
}

const ACCOUNTS = "/api/v1/commerce/stored-value/accounts";
const cards = () =>
  query<{ code_last4: string }>(
    (tx) => tx`
      SELECT code_last4 FROM awcms_commerce_stored_value_accounts
      WHERE tenant_id = ${tenantId} AND kind = 'gift_card'
      ORDER BY created_at`
  );

async function expectAxeClean(page: Page): Promise<void> {
  const { violations } = await new AxeBuilder({ page })
    .withTags(WCAG_TAGS)
    .analyze();
  expect(
    violations
      .filter((v) => v.impact === "critical" || v.impact === "serious")
      .map((v) => `${v.id}: ${v.nodes.map((n) => n.target.join(" "))}`)
  ).toEqual([]);
}

const expenses = (description: string) =>
  query(
    (tx) => tx`
      SELECT id FROM awcms_commerce_expenses
      WHERE tenant_id = ${tenantId} AND description = ${description}`
  );

/** Saves an expense draft, whose answer gets lost. */
async function loseExpenseDraft(
  page: Page,
  description: string
): Promise<void> {
  await page.goto("/admin/commerce-expenses");
  await page.locator("#expense-create-amount").fill("12500");
  await page.locator("#expense-create-description").fill(description);
  await loseNextAnswer(page, EXPENSES);
  await page.locator("#expense-create-submit").click();
}

/** Issues a gift card of `amount`, whose answer gets lost. */
async function loseGiftCard(page: Page, amount: string): Promise<void> {
  await page.goto("/admin/commerce-stored-value");
  await page.locator("#sv-issue-kind").selectOption("gift_card");
  await page.locator("#sv-issue-amount").fill(amount);
  await loseNextAnswer(page, ACCOUNTS);
  await page.locator("#sv-issue-submit").click();
  await expect(page.locator("#sv-issue-error")).toHaveText(WORDS.en.unanswered);
}

const receipt = (page: Page) =>
  page.locator('#pos-receipt-wrapper [data-receipt="orderCode"]');

test.describe("an answer that gets lost", () => {
  test.skip(
    !seeded,
    "requires a seeded tenant and DATABASE_URL - CI e2e-smoke provides both"
  );
  test.describe.configure({ mode: "serial" });

  test.beforeEach(async ({ context }) => {
    await context.addCookies([
      { name: "awcms_locale", value: "en", url: baseUrl }
    ]);
  });

  test.beforeAll(async ({ browser }) => {
    const page = await browser.newPage({ baseURL: baseUrl });
    await page.goto("/admin");
    const settings = await api<{
      effective: { features: Record<string, boolean> };
    }>(page, "GET", SETTINGS);
    featuresBefore = settings.json.data!.effective.features;
    const patched = await api(page, "PATCH", SETTINGS, {
      features: {
        ...featuresBefore,
        pos: true,
        register: false,
        documents: true,
        returns: true,
        storedValue: true,
        expenses: true
      }
    });
    expect(patched.status).toBe(200);
    const category = await api(
      page,
      "POST",
      "/api/v1/commerce/expense-categories",
      { code: `LOST-${stamp}`, name: `Lost answer ${stamp}` }
    );
    expect(category.status).toBe(201);
    for (const kind of ["gift_card", "store_credit"]) {
      const program = await api(
        page,
        "PUT",
        `/api/v1/commerce/stored-value/programs/${kind}`,
        { enabled: true, allowRefundToAccount: true }
      );
      expect(program.status).toBe(200);
    }
    const [product] = await query<{ id: string }>(
      (tx) => tx`
        INSERT INTO awcms_commerce_products
          (tenant_id, type, sku, name, slug, price, stock, status)
        VALUES (${tenantId}, 'physical', ${`LOST-${stamp}`}, ${productName},
                ${`lost-answer-${stamp}`}, '20000.00', 50, 'active')
        RETURNING id`
    );
    productId = product!.id;
    await page.close();
  });

  test.afterAll(async ({ browser }) => {
    if (!featuresBefore) return;
    const page = await browser.newPage({ baseURL: baseUrl });
    await page.goto("/admin");
    await api(page, "PATCH", SETTINGS, { features: featuresBefore });
    await page.close();
  });

  test("a sale is saved once, and the second press shows its receipt", async ({
    page
  }) => {
    await page.goto("/admin/commerce-pos");
    await ringUp(page);
    await loseNextAnswer(page, SALES);

    await page.locator("#pos-submit").click();
    await expect(page.locator("#pos-sale-error")).toHaveText(
      "The server did not answer, and the sale may already be saved. Check the connection and press the button again: this cart is saved only once. Do not ring the items up in a new cart."
    );
    await page.locator("#pos-submit").click();

    await expect(receipt(page)).toBeVisible();
    expect(await sales()).toEqual([(await receipt(page).textContent())!]);
  });

  test("two equal sales in a row are two sales", async ({ page }) => {
    const before = await sales();
    await page.goto("/admin/commerce-pos");
    const codes: string[] = [];
    for (let sale = 0; sale < 2; sale += 1) {
      await ringUp(page);
      const answer = page.waitForResponse(`**${SALES}`);
      await page.locator("#pos-submit").click();
      expect((await answer).status()).toBe(201);
      await expect(page.locator("#pos-cart-empty-row")).toBeVisible();
      codes.push((await receipt(page).textContent())!);
    }

    expect(await sales()).toEqual([...before, ...codes]);
    expect(codes[1]).not.toBe(codes[0]);
  });

  test("a cart changed after a lost answer is not sold a second time; a new cart is", async ({
    page
  }) => {
    const before = await sales();
    await page.goto("/admin/commerce-pos");
    await ringUp(page);
    await loseNextAnswer(page, SALES);
    await page.locator("#pos-submit").click();
    await expect(page.locator("#pos-sale-error")).toBeVisible();

    await page.locator(".pos-qty-input").fill("2");
    await page.locator("#pos-submit").click();
    await expect(page.locator("#pos-sale-error")).toHaveText(
      "This cart was already saved as a sale before you changed it. Check the order list, then clear the cart to start a new sale."
    );
    expect(await sales()).toHaveLength(before.length + 1);

    await page.locator("#pos-clear").click();
    await ringUp(page);
    await page.locator("#pos-submit").click();
    await expect(receipt(page)).toBeVisible();
    expect(await sales()).toHaveLength(before.length + 2);
  });

  test("a parked cart comes back after a lost answer, and is a sale of its own", async ({
    page
  }) => {
    const before = await sales();
    await page.goto("/admin");
    const held = await api<{ id: string }>(
      page,
      "POST",
      "/api/v1/commerce/held-sales",
      { lines: [{ productId, variantId: null, quantity: 3 }] }
    );
    expect(held.status).toBe(201);
    await page.goto("/admin/commerce-pos");
    await ringUp(page);
    await loseNextAnswer(page, SALES);
    await page.locator("#pos-submit").click();
    await expect(page.locator("#pos-sale-error")).toBeVisible();

    await page.locator("#pos-held-select").selectOption(held.json.data!.id);
    await loseNextAnswer(page, "/resume");
    await page.locator("#pos-resume").click();
    await expect(page.locator("#pos-sale-error")).toHaveText(
      WORDS.en.unanswered
    );
    await page.locator("#pos-resume").click();
    await expect(page.locator(".pos-qty-input")).toHaveValue("3");

    await page.locator("#pos-submit").click();
    await expect(receipt(page)).toBeVisible();
    expect(await sales()).toHaveLength(before.length + 2);
  });

  test("a sale is parked once, and the screen says that no answer came", async ({
    page
  }) => {
    const parked = () =>
      query(
        (tx) => tx`
          SELECT id FROM awcms_commerce_held_sales
          WHERE tenant_id = ${tenantId}`
      );
    const before = await parked();
    await page.goto("/admin/commerce-pos");
    await ringUp(page);
    await loseNextAnswer(page, "/api/v1/commerce/held-sales");

    await page.locator("#pos-hold").click();
    await expect(page.locator("#pos-sale-error")).toHaveText(
      WORDS.en.unanswered
    );
    await Promise.all([
      page.waitForEvent("load"),
      page.locator("#pos-hold").click()
    ]);

    expect(await parked()).toHaveLength(before.length + 1);
  });

  test("a sale goes through at a plain-http address, where the browser has no crypto.randomUUID", async ({
    page
  }) => {
    // Browsers offer it on secure addresses only; the test server's address counts as one.
    await page.addInitScript(() => {
      Object.defineProperty(Crypto.prototype, "randomUUID", {
        value: undefined
      });
    });
    const before = await sales();
    await page.goto("/admin/commerce-pos");
    await ringUp(page);
    await page.locator("#pos-submit").click();

    await expect(receipt(page)).toBeVisible();
    expect(await sales()).toHaveLength(before.length + 1);
  });

  test("a quotation is saved once, although its validity date follows the clock", async ({
    page
  }) => {
    const customer = `Quotation customer ${stamp}`;
    await page.goto("/admin/commerce-documents?tab=quotations");
    await page.locator("#quotation-customer-name").fill(customer);
    await page.locator("#quotation-customer-phone").fill("081322223333");
    await page.locator(".quotation-line-product").selectOption(productId);
    await loseNextAnswer(page, "/api/v1/commerce/quotations");

    await page.locator("#quotation-submit").click();
    await expect(page.locator("#documents-q-error")).toBeVisible();
    await Promise.all([
      page.waitForEvent("load"),
      page.locator("#quotation-submit").click()
    ]);

    const rows = await query(
      (tx) => tx`
        SELECT q.id FROM awcms_commerce_quotations q
        JOIN awcms_commerce_customers c
          ON c.tenant_id = q.tenant_id AND c.id = q.customer_id
        WHERE q.tenant_id = ${tenantId} AND c.name = ${customer}`
    );
    expect(rows).toHaveLength(1);
  });

  test("a gift card is issued once, and the screen says that its code is gone", async ({
    page
  }) => {
    const before = await cards();
    await loseGiftCard(page, "75000");
    const answer = page.waitForResponse(`**${ACCOUNTS}`);
    await page.locator("#sv-issue-submit").click();
    await answer;

    const issued = (await cards()).slice(before.length);
    expect(issued).toHaveLength(1);
    await expect(page.locator("#sv-issue-error")).toContainText(
      `${issued[0]!.code_last4} was issued, but the answer with its code was lost and the code cannot be shown again.`
    );
    await expect(page.locator("#sv-receipt")).toBeHidden();
  });

  for (const language of ["en", "id"] as const) {
    const words = WORDS[language];

    test(`an expense draft with a lost answer is saved once, and the screen says that no answer came (${language})`, async ({
      page,
      context
    }) => {
      await context.addCookies([
        { name: "awcms_locale", value: language, url: baseUrl }
      ]);
      const description = `Lost draft ${language} ${stamp}`;
      await loseExpenseDraft(page, description);

      await expect(page.locator("#expenses-create-error")).toHaveText(
        words.unanswered
      );
      await expectAxeClean(page);
      expect(await expenses(description)).toHaveLength(1);

      await Promise.all([
        page.waitForEvent("load"),
        page.locator("#expense-create-submit").click()
      ]);
      await expect(page.getByRole("cell", { name: description })).toBeVisible();
      expect(await expenses(description)).toHaveLength(1);
    });

    test(`a late question answered with Cancel leaves the screen saying that nothing was sent (${language})`, async ({
      page,
      context
    }) => {
      await context.addCookies([
        { name: "awcms_locale", value: language, url: baseUrl }
      ]);
      const description = `Late draft ${language} ${stamp}`;
      await loseExpenseDraft(page, description);
      await expect(page.locator("#expenses-create-error")).toHaveText(
        words.unanswered
      );
      await page.clock.setFixedTime(Date.now() + 10 * 60_000);
      await page.locator("#expense-create-submit").click();
      const question = page.getByRole("alertdialog", { name: words.question });
      await question.getByRole("button", { name: words.cancel }).click();
      await expect(question).toBeHidden();

      await expect(page.locator("#expenses-create-error")).toHaveText(
        words.notSent
      );
      await expectAxeClean(page);
      expect(await expenses(description)).toHaveLength(1);
    });
  }

  test("ten minutes after a lost answer an equal gift card is a second one only if the operator says so", async ({
    page
  }) => {
    const before = await cards();
    await loseGiftCard(page, "60000");
    await page.clock.setFixedTime(Date.now() + 10 * 60_000);
    const question = page.getByRole("alertdialog", {
      name: "Send it again as a new request?"
    });

    await page.locator("#sv-issue-submit").click();
    await question.getByRole("button", { name: "Cancel" }).click();
    await expect(question).toBeHidden();
    await expect(page.locator("#sv-issue-error")).toHaveText(WORDS.en.notSent);
    await expect(page.locator("#sv-issue-submit")).toBeFocused();
    expect(await cards()).toHaveLength(before.length + 1);

    await page.locator("#sv-issue-submit").click();
    await question.getByRole("button", { name: "Send as new" }).click();
    await expect(page.locator("#sv-receipt")).toBeVisible();
    expect(await cards()).toHaveLength(before.length + 2);
  });

  test("a barcode scanned while the question is open answers Cancel and leaves the cart alone", async ({
    page
  }) => {
    await page.goto("/admin/commerce-pos");
    await ringUp(page);
    await page.route(
      "**/api/v1/commerce/held-sales",
      (route) => route.abort("connectionreset"),
      { times: 1 }
    );
    await page.locator("#pos-hold").click();
    await expect(page.locator("#pos-sale-error")).toBeVisible();
    await page.clock.setFixedTime(Date.now() + 10 * 60_000);
    await page.locator("#pos-hold").click();
    const question = page.locator("#commerce-confirm-dialog[open]");
    await expect(question).toBeVisible();

    await page.keyboard.type(`LOST-${stamp}`);
    await page.keyboard.press("Enter");
    await expect(question).toHaveCount(0);
    await expect(page.locator(".pos-qty-input")).toHaveValue("1");
  });

  test("a return is recorded once, although its form was closed and opened again", async ({
    page
  }) => {
    await page.goto("/admin");
    // Two sold and one returned, so that a second return would not be refused.
    const sale = await api<{ id: string }>(page, "POST", SALES, {
      customer: { name: `Return customer ${stamp}`, phone: "081322224444" },
      lines: [{ productId, variantId: null, quantity: 2 }],
      tenders: [{ tenderType: "cash", amount: "40000.00" }]
    });
    expect(sale.status).toBe(201);
    const orderId = sale.json.data!.id;
    const returned = () =>
      query(
        (tx) => tx`
          SELECT id FROM awcms_commerce_returns
          WHERE tenant_id = ${tenantId} AND order_id = ${orderId}`
      );
    await page.goto(`/admin/commerce-orders/${orderId}`);
    const wizard = page.locator("#order-return-wizard");
    const next = wizard.locator("[data-returns-next]");
    const record = async () => {
      await page.locator("[data-returns-open]").click();
      await wizard.locator("[data-returns-qty]").fill("1");
      await wizard.locator("[data-returns-reason]").selectOption("defective");
      await wizard
        .locator("[data-returns-disposition]")
        .selectOption("restock");
      await next.click();
      await wizard.locator('[value="store_credit"]').check();
      await next.click();
      await wizard.locator("[data-returns-confirm]").check();
      await wizard.locator("[data-returns-submit]").click();
    };

    await loseNextAnswer(page, "/returns");
    await record();
    const problem = page.locator("#order-return-wizard-error");
    await expect(problem).toHaveText(WORDS.en.unanswered);
    await wizard.locator("[data-returns-cancel]").click();
    await record();

    await expect(problem).toHaveText(
      "The return is recorded and store credit was issued, but the answer with its code was lost and the code cannot be shown again. Disable that credit under Gift cards and store credit, then issue a new one."
    );
    expect(await returned()).toHaveLength(1);
    await Promise.all([
      page.waitForEvent("load"),
      wizard.locator("[data-returns-cancel]").click()
    ]);
    await expect(page.locator("#order-returns article")).toHaveCount(1);
  });
});
