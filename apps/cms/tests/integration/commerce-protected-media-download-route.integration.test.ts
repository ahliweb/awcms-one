/**
 * `GET /api/v1/commerce/storefront/products/{productId}/download` through its
 * REAL handler: what a shopper gets while the order gives access, and after it
 * was canceled or refunded in full (ADR-0069). When access opens and closes is
 * covered case by case in `commerce-entitlement-directory.integration.test.ts`,
 * and which files the route serves in
 * `commerce-protected-media-download.integration.test.ts`.
 */
import {
  afterAll,
  beforeAll,
  beforeEach,
  describe,
  expect,
  test
} from "bun:test";

import { withTenantOrThrow } from "../../src/lib/database/tenant-context";
import { grantEntitlementsForPaidOrder } from "../../src/modules/commerce/application/commerce-entitlement-directory";
import { updateOrderStatusByAdmin } from "../../src/modules/commerce/application/order-directory";
import {
  recordOwnerPayment,
  recordOwnerReversal
} from "../../src/modules/commerce/application/payment-recording";
import { setProtectedMediaLinkForProduct } from "../../src/modules/commerce/application/protected-media-directory";
import {
  generateCustomerSessionToken,
  hashCustomerSessionToken
} from "../../src/modules/commerce/domain/customer-session-token";
import { GET as downloadGet } from "../../src/pages/api/v1/commerce/storefront/products/[productId]/download";
import {
  ensureHandlerDatabaseReady,
  getHandlerAdminSql,
  getHandlerDatabaseClient,
  integrationEnabled,
  invoke,
  resetHandlerDatabase,
  teardownHandlerDatabase
} from "./harness";

const suite = integrationEnabled ? describe : describe.skip;

const TENANT = "69000000-0069-4000-8000-00000000000a";
const ACTOR = "69000000-0069-4000-8000-00000000000b";
const SHOP_HOST = "shop.download.example.test";
const OBJECT_KEY = `news-media/${TENANT}/2026/12/69000000-0069-4000-8000-00000000000c.pdf`;

const PRIVATE_BUCKET = "private-bucket-69";

/** Signing a link is a local calculation, so no storage has to answer. */
const STORAGE_ENV: Record<string, string> = {
  NEWS_MEDIA_R2_ENABLED: "true",
  NEWS_MEDIA_R2_ACCOUNT_ID: "test-account-69",
  NEWS_MEDIA_R2_ACCESS_KEY_ID: "test-key-69",
  NEWS_MEDIA_R2_SECRET_ACCESS_KEY: "test-secret-69",
  NEWS_MEDIA_R2_BUCKET: "test-bucket-69",
  NEWS_MEDIA_R2_PUBLIC_BASE_URL: "https://media.example.test",
  NEWS_MEDIA_R2_PRIVATE_BUCKET: PRIVATE_BUCKET,
  NEWS_MEDIA_R2_PRIVATE_ACCESS_KEY_ID: "test-private-key-69",
  NEWS_MEDIA_R2_PRIVATE_SECRET_ACCESS_KEY: "test-private-secret-69"
};

type Purchase = {
  token: string;
  productId: string;
  orderId: string;
  paymentId: string;
};

type Answer = {
  data?: { url: string };
  error?: { code: string };
};

function inTenant<T>(fn: (tx: Bun.TransactionSQL) => Promise<T>): Promise<T> {
  return withTenantOrThrow(getHandlerDatabaseClient(), TENANT, fn);
}

async function seedShop(): Promise<void> {
  const admin = getHandlerAdminSql();
  await admin`
    INSERT INTO awcms_tenants (id, tenant_code, tenant_name, status)
    VALUES (${TENANT}, 'download-route', 'Download route', 'active')
  `;
  await admin`
    INSERT INTO awcms_modules (module_key, module_name)
    VALUES ('commerce', 'Commerce') ON CONFLICT (module_key) DO NOTHING
  `;
  await admin`
    INSERT INTO awcms_tenant_modules (tenant_id, module_key, enabled)
    VALUES (${TENANT}, 'commerce', true)
  `;
  await admin`
    INSERT INTO awcms_tenant_domains
      (tenant_id, hostname, normalized_hostname, status, verified_at)
    VALUES (${TENANT}, ${SHOP_HOST}, ${SHOP_HOST}, 'active', now())
  `;
}

/** A signed-in customer who has paid for one private file. */
async function buyFile(): Promise<Purchase> {
  const admin = getHandlerAdminSql();
  const [customer] = (await admin`
    INSERT INTO awcms_commerce_customers (tenant_id, name, phone)
    VALUES (${TENANT}, 'Siti', '+628110000069')
    RETURNING id
  `) as { id: string }[];
  const [account] = (await admin`
    INSERT INTO awcms_commerce_customer_accounts
      (tenant_id, customer_id, email_normalized, status, email_verified_at,
       history_from)
    VALUES (${TENANT}, ${customer!.id}, 'siti@example.test', 'active', now(),
            now())
    RETURNING id
  `) as { id: string }[];
  const token = generateCustomerSessionToken();
  await admin`
    INSERT INTO awcms_commerce_customer_sessions
      (tenant_id, account_id, token_hash, expires_at)
    VALUES (${TENANT}, ${account!.id}, ${hashCustomerSessionToken(token)},
            now() + interval '1 day')
  `;

  const [product] = (await admin`
    INSERT INTO awcms_commerce_products
      (tenant_id, type, sku, name, slug, price, stock, status, min_purchase,
       weight_grams)
    VALUES (${TENANT}, 'digital_ebook', 'COURSE', 'Course', 'course', '25000.00',
            100, 'active', 1, 0)
    RETURNING id
  `) as { id: string }[];
  const [file] = (await admin`
    INSERT INTO awcms_news_media_objects
      (tenant_id, bucket_name, object_key, public_url, visibility, mime_type,
       status, created_by_tenant_user_id)
    VALUES (${TENANT}, ${PRIVATE_BUCKET}, ${OBJECT_KEY}, NULL,
            'private', 'application/pdf', 'verified', ${ACTOR})
    RETURNING id
  `) as { id: string }[];
  await inTenant((tx) =>
    setProtectedMediaLinkForProduct(tx, TENANT, ACTOR, product!.id, file!.id)
  );

  const [order] = (await admin`
    INSERT INTO awcms_commerce_orders
      (tenant_id, order_code, customer_id, status, payment_method, payment_status,
       shipping_method, subtotal, total)
    VALUES (${TENANT}, 'ORD-ROUTE', ${customer!.id}, 'pending_payment',
            'manual_bank', 'unpaid', 'self_pickup', '25000.00', '25000.00')
    RETURNING id
  `) as { id: string }[];
  await admin`
    INSERT INTO awcms_commerce_order_items
      (tenant_id, order_id, product_id, name, unit_price, quantity, line_total)
    VALUES (${TENANT}, ${order!.id}, ${product!.id}, 'Course', '25000.00', 1,
            '25000.00')
  `;
  const payment = await inTenant((tx) =>
    recordOwnerPayment(tx, TENANT, ACTOR, order!.id, {
      idempotencyKey: crypto.randomUUID(),
      tenderType: "manual_bank_transfer",
      amount: "25000.00",
      reference: null,
      note: null
    })
  );
  if (payment.kind !== "created") throw new Error(payment.kind);
  await inTenant((tx) => grantEntitlementsForPaidOrder(tx, TENANT, order!.id));

  return {
    token,
    productId: product!.id,
    orderId: order!.id,
    paymentId: payment.body.payment.id
  };
}

const download = ({ token, productId }: Purchase) =>
  invoke<Answer>(downloadGet, {
    path: `/api/v1/commerce/storefront/products/${productId}/download`,
    headers: {
      origin: `https://${SHOP_HOST}`,
      authorization: `Bearer ${token}`
    },
    params: { productId }
  });

const ENDINGS: Record<string, (purchase: Purchase) => Promise<unknown>> = {
  "the order is canceled": ({ orderId }) =>
    inTenant((tx) =>
      updateOrderStatusByAdmin(tx, TENANT, ACTOR, orderId, "cancelled", null)
    ),
  "all the money goes back": ({ orderId, paymentId }) =>
    inTenant((tx) =>
      recordOwnerReversal(tx, TENANT, ACTOR, orderId, paymentId, {
        idempotencyKey: crypto.randomUUID(),
        amount: null,
        note: "Refund"
      })
    )
};

suite("the download route follows the order's money (ADR-0069)", () => {
  let ready = false;
  const savedEnv: Record<string, string | undefined> = {};

  beforeAll(async () => {
    ready = await ensureHandlerDatabaseReady();
    for (const [key, value] of Object.entries(STORAGE_ENV)) {
      savedEnv[key] = process.env[key];
      process.env[key] = value;
    }
  });

  afterAll(async () => {
    for (const [key, value] of Object.entries(savedEnv)) {
      if (value === undefined) delete process.env[key];
      else process.env[key] = value;
    }
    await teardownHandlerDatabase();
  });

  beforeEach(async () => {
    if (!ready) return;
    await resetHandlerDatabase();
    await seedShop();
  });

  for (const [happens, end] of Object.entries(ENDINGS)) {
    test(`the link is given until ${happens}, then the answer is 403 without one`, async () => {
      if (!ready) return;
      const purchase = await buyFile();

      const before = await download(purchase);
      expect(before.status).toBe(200);
      expect(new URL(before.body.data!.url).pathname).toEndWith(OBJECT_KEY);

      await end(purchase);
      const after = await download(purchase);
      expect(after.status).toBe(403);
      expect(after.body.error?.code).toBe("ENTITLEMENT_REQUIRED");
      expect(JSON.stringify(after.body)).not.toContain(OBJECT_KEY);

      const audited = (await getHandlerAdminSql()`
        SELECT attributes->>'outcome' AS outcome FROM awcms_audit_events
        WHERE tenant_id = ${TENANT} AND action = 'media.download'
        ORDER BY created_at
      `) as { outcome: string }[];
      expect(audited.map(({ outcome }) => outcome)).toEqual([
        "issued",
        "denied_entitlement_required"
      ]);
    });
  }
});
