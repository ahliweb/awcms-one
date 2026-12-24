/**
 * "Check status" in the order list says what the payment provider answered,
 * next to the order that was asked about (issue #720). By keyboard, in both
 * languages.
 *
 * The answer comes from the test, in place of the server. What the server
 * answers is proven against PostgreSQL in
 * `tests/integration/commerce-money-back-routes.integration.test.ts` and
 * `tests/integration/commerce-payment-unknown-outcomes.integration.test.ts`.
 *
 * Needs `DATABASE_URL` (the migration owner); skipped without it. WRITE wave: it
 * writes orders with a payment session and leaves them behind.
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
const LIST = "/admin/commerce-orders";

/** What the screen says, as each language renders it. */
const WORDS = {
  en: {
    open: "View gateway status",
    check: "Check status",
    paid: "Paid",
    canceled: "Payment canceled",
    reported: (code: string, status: string) =>
      `Order ${code}: the payment provider reports “${status}”.`,
    unknown: (code: string) =>
      `Order ${code}: the payment provider does not know this payment.`,
    noAnswer: (code: string) =>
      `Order ${code}: no answer from the payment provider. Check again later.`,
    refused: "Could not check the payment-gateway status for this order."
  },
  id: {
    open: "Lihat status gateway",
    check: "Cek status",
    paid: "Dibayar",
    canceled: "Pembayaran dibatalkan",
    reported: (code: string, status: string) =>
      `Pesanan ${code}: penyedia pembayaran melaporkan “${status}”.`,
    unknown: (code: string) =>
      `Pesanan ${code}: penyedia pembayaran tidak mengenal pembayaran ini.`,
    noAnswer: (code: string) =>
      `Pesanan ${code}: tidak ada jawaban dari penyedia pembayaran. Cek lagi nanti.`,
    refused:
      "Tidak dapat memeriksa status gerbang pembayaran untuk pesanan ini."
  }
} as const;
type Language = keyof typeof WORDS;
type WaitingOrder = { id: string; code: string };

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

/** An order whose payment page is open. */
async function waitingOrder(): Promise<WaitingOrder> {
  orders += 1;
  const code = `E2E-CS-${stamp.toString(36).toUpperCase()}-${orders}`;
  const phone = `+62813${String(stamp + orders).slice(-9)}`;
  const [order] = await query<{ id: string }>(async (tx) => {
    const [customer] = (await tx`
      INSERT INTO awcms_commerce_customers (tenant_id, name, phone)
      VALUES (${tenantId}, 'Sari', ${phone}) RETURNING id`) as { id: string }[];
    const rows = (await tx`
      INSERT INTO awcms_commerce_orders
        (tenant_id, order_code, customer_id, status, payment_method,
         payment_status, shipping_method, shipping_cost, subtotal, discount,
         voucher_discount, total)
      VALUES (${tenantId}, ${code}, ${customer!.id}, 'pending_payment',
         'gateway', 'unpaid', 'self_pickup', 0, 150000, 0, 0, 150000)
      RETURNING id`) as { id: string }[];
    await tx`
      INSERT INTO awcms_commerce_payment_gateway_sessions
        (tenant_id, order_id, provider, provider_ref, redirect_url, status,
         expires_at)
      VALUES (${tenantId}, ${rows[0]!.id}, 'midtrans', ${`${code}-1`},
        'https://pay.example.test/x', 'pending', now() + interval '1 hour')`;
    return rows;
  });
  return { id: order!.id, code };
}

/** What the server does with the order when the provider reports a payment. */
const settle = (order: WaitingOrder) =>
  query(
    (tx) => tx`
      UPDATE awcms_commerce_orders
      SET status = 'paid', payment_status = 'paid', paid_at = now()
      WHERE tenant_id = ${tenantId} AND id = ${order.id}`
  );

/** The next check of this order is answered with `providerStatus`. */
const providerSays = (
  page: Page,
  order: WaitingOrder,
  providerStatus: string | null
) =>
  page.route(
    `**/api/v1/commerce/orders/${order.id}/payment-gateway/reconcile`,
    async (route) => {
      if (providerStatus === "paid") await settle(order);
      await route.fulfill({
        json: {
          success: true,
          data: { status: providerStatus ?? "pending", providerStatus }
        }
      });
    }
  );

const speak = (context: BrowserContext, language: Language) =>
  context.addCookies([{ name: "awcms_locale", value: language, url: baseUrl }]);

async function press(control: Locator): Promise<void> {
  await control.focus();
  await control.press("Enter");
}

function parts(page: Page, order: WaitingOrder, language: Language) {
  const row = page.locator(`[data-order-row="${order.id}"]`);
  const panel = page.locator(`[data-order-gateway-panel="${order.id}"]`);
  return {
    row,
    panel,
    toggle: row.getByRole("button", { name: WORDS[language].open }),
    check: panel.getByRole("button", { name: WORDS[language].check }),
    answer: panel.getByRole("status")
  };
}

/** Opens the panel of the order and presses "Check status", by keyboard. */
async function checkStatus(
  page: Page,
  order: WaitingOrder,
  language: Language
): Promise<void> {
  const { toggle, check } = parts(page, order, language);
  await expect(toggle).toHaveAttribute("aria-expanded", "false");
  await press(toggle);
  await expect(toggle).toHaveAttribute("aria-expanded", "true");
  await press(check);
}

test.describe("check status of an order's payment", () => {
  test.skip(
    !seeded,
    "requires a seeded tenant and DATABASE_URL - CI e2e-smoke provides both"
  );
  // The entrance and color transitions would be measured halfway otherwise.
  test.use({ reducedMotion: "reduce" });

  for (const language of ["en", "id"] as const) {
    const words = WORDS[language];
    for (const [providerStatus, sentence] of [
      ["paid", (code: string) => words.reported(code, words.paid)],
      ["canceled", (code: string) => words.reported(code, words.canceled)],
      ["unknown_reference", words.unknown],
      [null, words.noAnswer]
    ] as const) {
      test(`the answer stands next to the order: ${providerStatus} (${language})`, async ({
        page,
        context
      }) => {
        const order = await waitingOrder();
        const { row, panel, toggle, check, answer } = parts(
          page,
          order,
          language
        );
        await speak(context, language);
        await providerSays(page, order, providerStatus);
        await page.goto(LIST);

        await checkStatus(page, order, language);

        await expect(answer).toHaveText(sentence(order.code));
        await expect(answer).toBeFocused();
        await expect(toggle).toHaveAttribute("aria-expanded", "true");
        await expect(check).toBeVisible();
        if (providerStatus === "paid") {
          // The list was read again, so it shows what the answer changed.
          await expect(row.locator("[data-payment-status]")).toHaveText(
            words.paid
          );
        }

        await page.reload();
        await expect(panel).toBeHidden();
        await expect(page.getByText(sentence(order.code))).toHaveCount(0);
      });
    }

    test(`an order that left the filtered list still gets its answer (${language})`, async ({
      page,
      context
    }) => {
      const order = await waitingOrder();
      await speak(context, language);
      await providerSays(page, order, "paid");
      await page.goto(`${LIST}?status=pending_payment`);

      await checkStatus(page, order, language);

      const answer = page
        .getByRole("status")
        .filter({ hasText: words.reported(order.code, words.paid) });
      await expect(answer).toBeFocused();
      await expect(parts(page, order, language).row).toHaveCount(0);
      await expect(page).toHaveURL(/\?status=pending_payment$/);
    });
  }

  test("a refused check says so, and leaves the panel open", async ({
    page,
    context
  }) => {
    const order = await waitingOrder();
    await speak(context, "en");
    await page.route(
      `**/api/v1/commerce/orders/${order.id}/payment-gateway/reconcile`,
      (route) =>
        route.fulfill({
          status: 503,
          json: {
            success: false,
            error: { code: "GATEWAY_UNAVAILABLE", message: "No provider." }
          }
        })
    );
    await page.goto(LIST);

    await checkStatus(page, order, "en");

    await expect(page.getByRole("alert")).toHaveText(WORDS.en.refused);
    const { check, answer } = parts(page, order, "en");
    await expect(check).toBeEnabled();
    await expect(answer).toHaveCount(0);
  });

  test("the answer has no blocking finding and fits a phone", async ({
    page,
    context
  }) => {
    test.setTimeout(120_000);
    const order = await waitingOrder();
    await speak(context, "id");
    await providerSays(page, order, null);
    await page.goto(LIST);

    for (const [theme, width] of [
      ["light", 1440],
      ["dark", 1440],
      ["light", 360],
      ["dark", 360]
    ] as const) {
      await page.setViewportSize({ width, height: 900 });
      await page.evaluate(
        ([key, value]) => localStorage.setItem(key!, value!),
        [THEME_STORAGE_KEY, theme]
      );
      await page.reload();
      await checkStatus(page, order, "id");
      await expect(parts(page, order, "id").answer).toBeVisible();

      const label = `${theme}, ${width}px`;
      const { violations } = await new AxeBuilder({ page })
        .withTags(WCAG_TAGS)
        .analyze();
      expect
        .soft(
          violations
            .filter((v) => v.impact === "critical" || v.impact === "serious")
            .flatMap((v) => v.nodes.map((n) => `${v.id}: ${n.target}`)),
          label
        )
        .toEqual([]);
      const past = await page.evaluate(
        () => document.documentElement.scrollWidth - window.innerWidth
      );
      expect.soft(past, `pixels past the right edge: ${label}`).toBeLessThan(2);
    }

    for (const width of [320, 375, 768, 1024]) {
      await page.setViewportSize({ width, height: 900 });
      const past = await page.evaluate(
        () => document.documentElement.scrollWidth - window.innerWidth
      );
      expect
        .soft(past, `pixels past the right edge: ${width}px`)
        .toBeLessThan(2);
    }
  });
});
