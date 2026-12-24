/**
 * Money that went back at the payment provider, from the dashboard to the
 * closed mark, in a real browser (issue #712, ADR-0071).
 *
 * The marks are written straight into the database. How a provider's report
 * becomes one, and that it moves nothing else, is proven against PostgreSQL in
 * `tests/integration/commerce-money-back-*.integration.test.ts`.
 *
 * Needs `DATABASE_URL` (the migration owner); skipped without it. WRITE wave: it
 * writes orders and marks, and closes marks through the screen. It leaves the
 * orders behind with every mark closed.
 */
import AxeBuilder from "@axe-core/playwright";
import {
  expect,
  test,
  type BrowserContext,
  type Locator,
  type Page
} from "@playwright/test";

import { THEME_STORAGE_KEY } from "../../src/lib/security/theme-init-script";
import { provideTenant } from "./support/e2e-auth";
import { seedRestrictedUser } from "./support/e2e-restricted-user";

const tenantId = process.env.E2E_TENANT_ID;
const databaseUrl = process.env.DATABASE_URL;
const seeded = Boolean(
  tenantId &&
  process.env.E2E_LOGIN_IDENTIFIER &&
  process.env.E2E_PASSWORD &&
  databaseUrl
);
const baseUrl = process.env.E2E_BASE_URL ?? "http://localhost:4321";
const WCAG_TAGS = ["wcag2a", "wcag2aa", "wcag21a", "wcag21aa", "wcag22aa"];
const LIST = "/admin/commerce-orders?moneyBack=open";
const DASHBOARD = "/admin/commerce-dashboard";

/** What the screens say, as each language renders it. */
const WORDS = {
  en: {
    dashboard: "Orders with returned money to review",
    statusFilters: "Filter by status",
    filter: "Returned money to review",
    inRow: "Money returned",
    panel: "Money returned at the payment provider",
    open: "Needs review",
    full: "Full refund",
    partial: "Partial refund",
    canceled: "Payment canceled",
    reversal: "For a canceled payment, record a reversal, not a refund.",
    amount: "Amount",
    noAmount: "The provider named no amount",
    recorded: "Recorded here",
    unchanged: "A report changes neither the order nor its recorded payments.",
    close: "Mark as reviewed",
    unconfirmed:
      "No confirmation came back. Reload the page to see whether the report is already marked as reviewed.",
    nothing: "Nothing to review"
  },
  id: {
    dashboard: "Pesanan dengan pengembalian dana yang perlu ditinjau",
    statusFilters: "Filter berdasarkan status",
    filter: "Pengembalian dana perlu ditinjau",
    inRow: "Dana dikembalikan",
    panel: "Uang yang dikembalikan di penyedia pembayaran",
    open: "Perlu ditinjau",
    full: "Pengembalian dana penuh",
    partial: "Pengembalian dana sebagian",
    canceled: "Pembayaran dibatalkan",
    reversal:
      "Untuk pembayaran yang dibatalkan, catat pembalikan, bukan pengembalian.",
    amount: "Jumlah",
    noAmount: "Penyedia tidak menyebut jumlahnya",
    recorded: "Tercatat di sini",
    unchanged: "Laporan tidak mengubah pesanan maupun catatan pembayarannya.",
    close: "Tandai sudah ditinjau",
    unconfirmed:
      "Belum ada konfirmasi. Muat ulang halaman untuk melihat apakah laporan ini sudah ditandai sudah ditinjau.",
    nothing: "Tidak ada yang perlu ditinjau"
  }
} as const;
type Language = keyof typeof WORDS;

const stamp = Date.now();
let orders = 0;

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

type Report = {
  kind: "refund" | "partial_refund" | "chargeback" | "cancellation";
  total: string | null;
};
type SeededOrder = { id: string; code: string };

/** A paid order of 150,000 with one open mark per report. */
async function orderWithReports(reports: Report[]): Promise<SeededOrder> {
  orders += 1;
  const code = `E2E-MB-${stamp.toString(36).toUpperCase()}-${orders}`;
  const phone = `+62812${String(stamp + orders).slice(-9)}`;
  const [order] = await query<{ id: string }>(async (tx) => {
    const [customer] = (await tx`
      INSERT INTO awcms_commerce_customers (tenant_id, name, phone)
      VALUES (${tenantId}, 'Sari', ${phone}) RETURNING id`) as { id: string }[];
    const rows = (await tx`
      INSERT INTO awcms_commerce_orders
        (tenant_id, order_code, customer_id, status, payment_method,
         payment_status, shipping_method, shipping_cost, subtotal, discount,
         voucher_discount, total, paid_at)
      VALUES (${tenantId}, ${code}, ${customer!.id}, 'paid', 'gateway',
         'paid', 'self_pickup', 0, 150000, 0, 0, 150000, now())
      RETURNING id`) as { id: string }[];
    for (const report of reports) {
      await tx`
        INSERT INTO awcms_commerce_money_back_notices
          (tenant_id, order_id, provider, provider_ref, kind, reported_total,
           reported_via)
        VALUES (${tenantId}, ${rows[0]!.id}, 'midtrans', ${`${code}-1`},
          ${report.kind}, ${report.total}, 'webhook')`;
    }
    return rows;
  });
  return { id: order!.id, code };
}

/** Somebody else closes every mark of the order, or of all orders. */
const closeInDatabase = (orderId: string | null = null) =>
  query(
    (tx) => tx`
      UPDATE awcms_commerce_money_back_notices
      SET reviewed_at = now(), review_note = 'Closed by a colleague',
          reviewed_by_tenant_user_id = gen_random_uuid()
      WHERE tenant_id = ${tenantId} AND reviewed_at IS NULL
        AND (${orderId}::uuid IS NULL OR order_id = ${orderId}::uuid)`
  );

const speak = (context: BrowserContext, language: Language) =>
  context.addCookies([{ name: "awcms_locale", value: language, url: baseUrl }]);

const panelOf = (page: Page, language: Language) =>
  page.getByRole("region", { name: WORDS[language].panel });

async function press(control: Locator): Promise<void> {
  await control.focus();
  await control.press("Enter");
}

async function blockingFindings(page: Page): Promise<string[]> {
  const { violations } = await new AxeBuilder({ page })
    .withTags(WCAG_TAGS)
    .analyze();
  return violations
    .filter((v) => v.impact === "critical" || v.impact === "serious")
    .flatMap((v) => v.nodes.map((n) => `${v.id}: ${n.target.join(" ")}`));
}

test.describe("money returned at the payment provider", () => {
  test.skip(
    !seeded,
    "requires a seeded tenant and DATABASE_URL - CI e2e-smoke provides both"
  );
  // The dashboard and the list count the open marks of the whole tenant.
  test.describe.configure({ mode: "serial" });
  // The entrance and color transitions would be measured halfway otherwise.
  test.use({ reducedMotion: "reduce" });
  // A repeated test, or a run that stopped halfway, left its open marks behind.
  test.beforeEach(() => closeInDatabase());

  for (const language of ["en", "id"] as const) {
    test(`from the dashboard to the closed mark, by keyboard (${language})`, async ({
      page,
      context
    }) => {
      const words = WORDS[language];
      const reason = `Refunded by the owner, order canceled (${language})`;
      const order = await orderWithReports([
        { kind: "refund", total: "150000.00" }
      ]);
      await speak(context, language);

      await page.goto(DASHBOARD);
      await press(page.getByRole("link", { name: words.dashboard }));

      await expect(page).toHaveURL(/\/commerce-orders\?moneyBack=open$/);
      await expect(
        page
          .getByRole("navigation", { name: words.statusFilters })
          .locator('[aria-current="page"]')
      ).toHaveText(`${words.filter} (1)`);
      const row = page.locator("tbody tr[data-order-row]");
      await expect(row).toHaveCount(1);
      await expect(row).toContainText(words.inRow);
      await press(row.getByRole("link", { name: order.code }));

      const panel = panelOf(page, language);
      await expect(panel).toContainText(words.open);
      await expect(panel).toContainText(words.full);
      await expect(panel).toContainText("150000.00");
      await expect(panel).toContainText(`${order.code}-1`);
      await press(panel.getByRole("button", { name: words.close }));

      const dialog = page.getByRole("dialog");
      await expect(dialog.getByRole("textbox")).toBeFocused();
      await page.keyboard.type(reason);
      await page.keyboard.press("Tab");
      await page.keyboard.press("Tab");
      await expect(
        dialog.getByRole("button", { name: words.close })
      ).toBeFocused();
      await page.keyboard.press("Enter");

      await expect(panel).toContainText(reason);
      await expect(panel).not.toContainText(words.open);
      await expect(panel.getByRole("button")).toHaveCount(0);

      await page.goto(LIST);
      await expect(page.getByText(words.nothing)).toBeVisible();
      await page.goto(DASHBOARD);
      await expect(
        page.getByRole("link", { name: words.dashboard })
      ).toHaveCount(0);
    });

    test(`the screens have no blocking finding and fit a phone (${language})`, async ({
      page,
      context
    }) => {
      test.setTimeout(120_000);
      const order = await orderWithReports([
        { kind: "partial_refund", total: "40000.00" },
        { kind: "partial_refund", total: null }
      ]);
      await speak(context, language);

      for (const url of [
        DASHBOARD,
        LIST,
        `/admin/commerce-orders/${order.id}`
      ]) {
        for (const [theme, width] of [
          ["light", 1440],
          ["dark", 1440],
          ["light", 360],
          ["dark", 360]
        ] as const) {
          await page.setViewportSize({ width, height: 900 });
          await page.goto(url);
          await page.evaluate(
            ([key, value]) => localStorage.setItem(key!, value!),
            [THEME_STORAGE_KEY, theme]
          );
          await page.reload();
          const label = `${url}, ${theme}, ${width}px`;
          expect.soft(await blockingFindings(page), label).toEqual([]);
          const past = await page.evaluate(
            () => document.documentElement.scrollWidth - window.innerWidth
          );
          expect
            .soft(past, `pixels past the right edge: ${label}`)
            .toBeLessThan(2);
        }
        for (const width of [320, 375, 768, 1024]) {
          await page.setViewportSize({ width, height: 900 });
          const past = await page.evaluate(
            () => document.documentElement.scrollWidth - window.innerWidth
          );
          expect
            .soft(past, `pixels past the right edge: ${url}, ${width}px`)
            .toBeLessThan(2);
        }
      }

      // Two reports on one order: the button and the dialog name the one they close.
      const words = WORDS[language];
      const panel = panelOf(page, language);
      await expect(panel).toContainText(words.unchanged);
      for (const amount of ["40000.00", words.noAmount]) {
        const name = `${words.close}: ${words.partial} (${amount})`;
        await press(panel.getByRole("button", { name, exact: true }));
        const dialog = page.getByRole("dialog", { name, exact: true });
        await expect(dialog).toBeVisible();
        await page.keyboard.press("Escape");
        await expect(dialog).toBeHidden();
      }
    });
  }

  test("a mark that a colleague closed meanwhile is not reported as closed by me", async ({
    page,
    context
  }) => {
    const order = await orderWithReports([
      { kind: "refund", total: "150000.00" }
    ]);
    await speak(context, "en");
    await page.goto(`/admin/commerce-orders/${order.id}`);
    const panel = panelOf(page, "en");
    await panel.getByRole("button", { name: WORDS.en.close }).click();
    const dialog = page.getByRole("dialog");
    await dialog.getByRole("textbox").fill("My own reason");
    await closeInDatabase(order.id);

    await dialog.getByRole("button", { name: WORDS.en.close }).click();

    await expect(dialog.getByRole("alert")).toHaveText(WORDS.en.unconfirmed);
    await expect(dialog.getByRole("textbox")).toHaveValue("My own reason");
    await page.reload();
    await expect(panel).toContainText("Closed by a colleague");
    await expect(panel).not.toContainText("My own reason");
  });

  test("a chargeback does not show what was recorded here, because no refund covers it", async ({
    page,
    context
  }) => {
    await speak(context, "en");
    const refunded = await orderWithReports([
      { kind: "refund", total: "150000.00" }
    ]);
    await page.goto(`/admin/commerce-orders/${refunded.id}`);
    await expect(panelOf(page, "en")).toContainText(WORDS.en.recorded);

    const disputed = await orderWithReports([
      { kind: "chargeback", total: "150000.00" }
    ]);
    await page.goto(`/admin/commerce-orders/${disputed.id}`);
    await expect(panelOf(page, "en")).toContainText("150000.00");
    await expect(panelOf(page, "en")).not.toContainText(WORDS.en.recorded);
  });

  for (const language of ["en", "id"] as const) {
    test(`a canceled payment shows its own amount and what was recorded here (${language})`, async ({
      page,
      context
    }) => {
      const words = WORDS[language];
      const order = await orderWithReports([
        { kind: "cancellation", total: "150000.00" }
      ]);
      await speak(context, language);
      await page.goto(`/admin/commerce-orders/${order.id}`);

      const panel = panelOf(page, language);
      await expect(
        panel.getByRole("heading", { name: words.canceled })
      ).toBeVisible();
      const valueOf = (name: string) =>
        panel.locator("dt").getByText(name, { exact: true }).locator("+ dd");
      await expect(valueOf(words.amount)).toHaveText("150000.00");
      await expect(valueOf(words.recorded)).toHaveText("0.00");
      await expect(panel).toContainText(words.reversal);
    });
  }

  test("staff without the permission to change orders see the mark, not the button", async ({
    browser
  }) => {
    const order = await orderWithReports([
      { kind: "refund", total: "150000.00" }
    ]);
    const reader = await seedRestrictedUser(databaseUrl!, tenantId!, "read");
    const context = await browser.newContext({
      baseURL: baseUrl,
      storageState: { cookies: [], origins: [] }
    });
    await speak(context, "en");
    const page = await context.newPage();
    await page.goto("/login");
    await provideTenant(page, tenantId!);
    await page.locator("#login-identifier").fill(reader.loginIdentifier);
    await page.locator("#password").fill(reader.password);
    await page.locator("#login-submit").click();
    await page.waitForURL("**/admin");

    await page.goto(`/admin/commerce-orders/${order.id}`);

    const panel = panelOf(page, "en");
    await expect(panel).toContainText(WORDS.en.open);
    await expect(panel).toContainText(WORDS.en.unchanged);
    // No button, and no instruction to press one.
    await expect(panel.getByRole("button")).toHaveCount(0);
    await expect(panel).not.toContainText("mark the report as reviewed");
    await context.close();
  });
});
