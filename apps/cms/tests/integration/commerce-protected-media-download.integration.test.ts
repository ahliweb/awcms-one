/**
 * `GET /api/v1/commerce/storefront/products/{productId}/download` through the
 * REAL route handler (Issue #268): who gets a link to the private file behind a
 * paid product, and which bucket and key pair sign it (upstream ADR-0186).
 *
 * WORLD 2 (see `harness.ts`): the handler calls `getDatabaseClient()` itself, so
 * this file runs against the migrated `DATABASE_URL` database. The tenant comes
 * from the `Origin` header, as in a browser. World 2 runs as the connection's own
 * role, so the isolation shown here is that of the queries, not of RLS.
 *
 * What the route answers after the order stops giving access (ADR-0069) is in
 * `commerce-protected-media-download-route.integration.test.ts`.
 */
import {
  afterAll,
  beforeAll,
  beforeEach,
  describe,
  expect,
  spyOn,
  test
} from "bun:test";

import {
  ensureHandlerDatabaseReady,
  getHandlerAdminSql,
  integrationEnabled,
  invoke,
  resetHandlerDatabase,
  teardownHandlerDatabase
} from "./harness";
import { resetRateLimitForTests } from "../../src/lib/security/rate-limit";
import {
  generateCustomerSessionToken,
  hashCustomerSessionToken
} from "../../src/modules/commerce/domain/customer-session-token";
import { GET as download } from "../../src/pages/api/v1/commerce/storefront/products/[productId]/download";

const SHOP_A = {
  tenantId: "26800000-0268-4000-8000-00000000000a",
  host: "shop-a-268.example.test"
};
const SHOP_B = {
  tenantId: "26800000-0268-4000-8000-00000000000b",
  host: "shop-b-268.example.test"
};
const ACTOR = "26800000-0268-4000-8000-0000000000cc";

const PUBLIC_BUCKET = "public-bucket-268";
const PRIVATE_BUCKET = "private-bucket-268";

// Built at run time: gitleaks reads a high-entropy literal as a leaked key.
const RUN = crypto.randomUUID().replaceAll("-", "");
const MEDIA_ENV: Record<string, string> = {
  NEWS_MEDIA_R2_ENABLED: "true",
  NEWS_MEDIA_R2_ACCOUNT_ID: "acct-268",
  NEWS_MEDIA_R2_BUCKET: PUBLIC_BUCKET,
  NEWS_MEDIA_R2_ACCESS_KEY_ID: `pub${RUN.slice(0, 12)}`,
  NEWS_MEDIA_R2_SECRET_ACCESS_KEY: `pubs${RUN.slice(12)}`,
  NEWS_MEDIA_R2_PUBLIC_BASE_URL: "https://media.example.test",
  NEWS_MEDIA_R2_PRIVATE_BUCKET: PRIVATE_BUCKET,
  NEWS_MEDIA_R2_PRIVATE_ACCESS_KEY_ID: `prv${RUN.slice(0, 12)}`,
  NEWS_MEDIA_R2_PRIVATE_SECRET_ACCESS_KEY: `prvs${RUN.slice(12)}`,
  NEWS_MEDIA_R2_PRESIGNED_DOWNLOAD_TTL_SECONDS: "120"
};

type Envelope = {
  success: boolean;
  data?: { mediaObjectId: string; url: string; expiresAt: string };
  error?: { code: string; message: string };
};

type Shop = typeof SHOP_A;
type Shopper = { token: string; customerId: string };

let sequence = 0;
const next = (): string => String(++sequence).padStart(5, "0");

async function seedShop({ tenantId, host }: Shop): Promise<void> {
  const admin = getHandlerAdminSql();
  await admin`
    INSERT INTO awcms_tenants (id, tenant_code, tenant_name, status)
    VALUES (${tenantId}, ${host}, ${host}, 'active')
  `;
  await admin`
    INSERT INTO awcms_modules (module_key, module_name)
    VALUES ('commerce', 'Commerce') ON CONFLICT (module_key) DO NOTHING
  `;
  await admin`
    INSERT INTO awcms_tenant_modules (tenant_id, module_key, enabled)
    VALUES (${tenantId}, 'commerce', true)
  `;
  await admin`
    INSERT INTO awcms_tenant_domains
      (tenant_id, hostname, normalized_hostname, status, verified_at)
    VALUES (${tenantId}, ${host}, ${host}, 'active', now())
  `;
}

async function seedShopper(
  { tenantId }: Shop,
  status: "active" | "blocked" = "active"
): Promise<Shopper> {
  const admin = getHandlerAdminSql();
  const n = next();
  const [customer] = (await admin`
    INSERT INTO awcms_commerce_customers (tenant_id, name, phone)
    VALUES (${tenantId}, ${`Shopper ${n}`}, ${`+62813000${n}`})
    RETURNING id
  `) as { id: string }[];
  const [account] = (await admin`
    INSERT INTO awcms_commerce_customer_accounts
      (tenant_id, customer_id, email_normalized, status, email_verified_at, history_from)
    VALUES (${tenantId}, ${customer!.id}, ${`shopper${n}@example.test`},
            ${status}, now(), now() - interval '1 day')
    RETURNING id
  `) as { id: string }[];
  const token = generateCustomerSessionToken();
  await admin`
    INSERT INTO awcms_commerce_customer_sessions
      (tenant_id, account_id, token_hash, expires_at)
    VALUES (${tenantId}, ${account!.id}, ${hashCustomerSessionToken(token)},
            now() + interval '1 day')
  `;
  return { token, customerId: customer!.id };
}

async function seedProduct({ tenantId }: Shop): Promise<string> {
  const n = next();
  const [product] = (await getHandlerAdminSql()`
    INSERT INTO awcms_commerce_products
      (tenant_id, type, sku, name, slug, price, stock, status)
    VALUES (${tenantId}, 'digital_ebook', ${`SKU-${n}`}, ${`Guide ${n}`},
            ${`guide-${n}`}, '25000.00', 100, 'active')
    RETURNING id
  `) as { id: string }[];
  return product!.id;
}

type Media = { id: string; objectKey: string };

/** Links a file to the product: private, verified and in the private bucket unless told otherwise. */
async function linkFile(
  { tenantId }: Shop,
  productId: string,
  overrides: {
    visibility?: "public" | "private";
    status?: string;
    bucket?: string;
  } = {}
): Promise<Media> {
  const admin = getHandlerAdminSql();
  const id = crypto.randomUUID();
  const objectKey = `news-media/${tenantId}/2026/12/${id}.pdf`;
  const visibility = overrides.visibility ?? "private";
  await admin`
    INSERT INTO awcms_news_media_objects
      (id, tenant_id, bucket_name, object_key, public_url, visibility,
       mime_type, status, created_by_tenant_user_id)
    VALUES (${id}, ${tenantId}, ${overrides.bucket ?? PRIVATE_BUCKET}, ${objectKey},
            ${visibility === "public" ? `https://media.example.test/${objectKey}` : null},
            ${visibility}, 'application/pdf', ${overrides.status ?? "verified"}, ${ACTOR})
  `;
  await admin`
    INSERT INTO awcms_commerce_protected_media_links
      (tenant_id, product_id, media_object_id)
    VALUES (${tenantId}, ${productId}, ${id})
  `;
  return { id, objectKey };
}

async function entitle(
  { tenantId }: Shop,
  { customerId }: Shopper,
  productId: string
): Promise<void> {
  const admin = getHandlerAdminSql();
  const [order] = (await admin`
    INSERT INTO awcms_commerce_orders
      (tenant_id, order_code, customer_id, status, payment_method,
       payment_status, shipping_method, subtotal, total, paid_at)
    VALUES (${tenantId}, ${`ORD-${next()}`}, ${customerId}, 'paid',
            'manual_qris', 'paid', 'self_pickup', '25000.00', '25000.00', now())
    RETURNING id
  `) as { id: string }[];
  await admin`
    INSERT INTO awcms_commerce_entitlements
      (tenant_id, owner_customer_id, product_id, source_order_id)
    VALUES (${tenantId}, ${customerId}, ${productId}, ${order!.id})
  `;
}

const requestDownload = (
  shop: Shop,
  shopper: Shopper | null,
  productId: string
) =>
  invoke<Envelope>(download, {
    path: `/api/v1/commerce/storefront/products/${productId}/download`,
    params: { productId },
    headers: {
      origin: `https://${shop.host}`,
      ...(shopper ? { authorization: `Bearer ${shopper.token}` } : {})
    }
  });

async function auditOf(mediaObjectId: string): Promise<{
  outcomes: string[];
  text: string;
}> {
  const rows = (await getHandlerAdminSql()`
    SELECT message, attributes FROM awcms_audit_events
    WHERE action = 'media.download' AND resource_id = ${mediaObjectId}
    ORDER BY created_at
  `) as { message: string; attributes: { outcome: string } }[];
  return {
    outcomes: rows.map((row) => row.attributes.outcome),
    text: JSON.stringify(rows)
  };
}

function expectRefusal(
  result: { status: number; body: Envelope },
  status: number,
  code: string
): void {
  expect({ status: result.status, code: result.body.error?.code }).toEqual({
    status,
    code
  });
  expect(JSON.stringify(result.body)).not.toContain("X-Amz-Signature");
}

const suite = integrationEnabled ? describe : describe.skip;
let handlerReady = false;

function skipUnlessHandlerReady(): boolean {
  if (handlerReady) return false;
  console.warn(
    "[skip] handler database is not migrated - run 'bun run db:migrate' against DATABASE_URL."
  );
  return true;
}

suite("the customer's download of a paid product's file (Issue #268)", () => {
  const savedEnv = new Map<string, string | undefined>();

  function setEnv(values: Record<string, string | undefined>): void {
    for (const [name, value] of Object.entries(values)) {
      if (!savedEnv.has(name)) savedEnv.set(name, process.env[name]);
      if (value === undefined) delete process.env[name];
      else process.env[name] = value;
    }
  }

  beforeAll(async () => {
    handlerReady = await ensureHandlerDatabaseReady();
  });
  afterAll(async () => {
    setEnv(Object.fromEntries(savedEnv));
    await teardownHandlerDatabase();
  });
  beforeEach(async () => {
    resetRateLimitForTests();
    setEnv({ ...MEDIA_ENV, PUBLIC_DEFAULT_TENANT_ID: undefined });
    if (!handlerReady) return;
    await resetHandlerDatabase();
    await seedShop(SHOP_A);
  });

  test("an entitled customer gets a short link that the private bucket's own key signed", async () => {
    if (skipUnlessHandlerReady()) return;
    const shopper = await seedShopper(SHOP_A);
    const productId = await seedProduct(SHOP_A);
    const file = await linkFile(SHOP_A, productId);
    await entitle(SHOP_A, shopper, productId);

    const before = Date.now();
    const result = await requestDownload(SHOP_A, shopper, productId);

    expect(result.status).toBe(200);
    expect(result.body.data?.mediaObjectId).toBe(file.id);
    // A link that opens the file for anyone who holds it stays out of caches.
    expect(result.response.headers.get("cache-control")).toBe("no-store");

    const url = new URL(result.body.data!.url);
    expect(url.pathname).toBe(`/${PRIVATE_BUCKET}/${file.objectKey}`);
    expect(url.searchParams.get("X-Amz-Credential")).toStartWith(
      `${MEDIA_ENV.NEWS_MEDIA_R2_PRIVATE_ACCESS_KEY_ID}/`
    );
    expect(url.searchParams.get("X-Amz-Expires")).toBe("120");
    expect(url.searchParams.get("response-content-disposition")).toBe(
      "attachment"
    );

    const expiresAt = Date.parse(result.body.data!.expiresAt);
    expect(expiresAt).toBeGreaterThanOrEqual(before + 120_000);
    expect(expiresAt).toBeLessThanOrEqual(Date.now() + 120_000);
  });

  test("the audit trail names the object and the outcome, never the link or the file's key", async () => {
    if (skipUnlessHandlerReady()) return;
    const buyer = await seedShopper(SHOP_A);
    const visitor = await seedShopper(SHOP_A);
    const productId = await seedProduct(SHOP_A);
    const file = await linkFile(SHOP_A, productId);
    await entitle(SHOP_A, buyer, productId);

    await requestDownload(SHOP_A, visitor, productId);
    await requestDownload(SHOP_A, buyer, productId);

    const audit = await auditOf(file.id);
    expect(audit.outcomes).toEqual(["denied_entitlement_required", "issued"]);
    expect(audit.text).not.toContain(file.objectKey);
    expect(audit.text).not.toContain("X-Amz");
  });

  test("without an entitlement for this very product there is no link", async () => {
    if (skipUnlessHandlerReady()) return;
    const shopper = await seedShopper(SHOP_A);
    const wanted = await seedProduct(SHOP_A);
    const bought = await seedProduct(SHOP_A);
    await linkFile(SHOP_A, wanted);
    await entitle(SHOP_A, shopper, bought);

    expectRefusal(
      await requestDownload(SHOP_A, shopper, wanted),
      403,
      "ENTITLEMENT_REQUIRED"
    );
  });

  test("a revoked entitlement stops the next link at once", async () => {
    if (skipUnlessHandlerReady()) return;
    const shopper = await seedShopper(SHOP_A);
    const productId = await seedProduct(SHOP_A);
    await linkFile(SHOP_A, productId);
    await entitle(SHOP_A, shopper, productId);
    expect((await requestDownload(SHOP_A, shopper, productId)).status).toBe(
      200
    );

    await getHandlerAdminSql()`
      UPDATE awcms_commerce_entitlements SET status = 'revoked', revoked_at = now()
    `;

    expectRefusal(
      await requestDownload(SHOP_A, shopper, productId),
      403,
      "ENTITLEMENT_REQUIRED"
    );
  });

  test("a file still in the old bucket is refused, and the log says which one", async () => {
    if (skipUnlessHandlerReady()) return;
    const shopper = await seedShopper(SHOP_A);
    const productId = await seedProduct(SHOP_A);
    const file = await linkFile(SHOP_A, productId, { bucket: PUBLIC_BUCKET });
    await entitle(SHOP_A, shopper, productId);

    const output = spyOn(console, "log").mockImplementation(() => {});
    let lines: string[];
    try {
      expectRefusal(
        await requestDownload(SHOP_A, shopper, productId),
        409,
        "RESOURCE_MISCONFIGURED"
      );
      lines = output.mock.calls.map(([line]) => String(line));
    } finally {
      output.mockRestore();
    }

    const warnings = lines.filter((line) =>
      line.includes("commerce.protected_media.unavailable")
    );
    expect(warnings).toHaveLength(1);
    expect(JSON.parse(warnings[0]!)).toMatchObject({
      level: "warning",
      tenantId: SHOP_A.tenantId,
      objectId: file.id
    });
    expect((await auditOf(file.id)).outcomes).toEqual([]);
  });

  test("a public file and an unfinished upload are refused the same way", async () => {
    if (skipUnlessHandlerReady()) return;
    const shopper = await seedShopper(SHOP_A);
    const withPublicFile = await seedProduct(SHOP_A);
    const withUnfinishedFile = await seedProduct(SHOP_A);
    await linkFile(SHOP_A, withPublicFile, {
      visibility: "public",
      bucket: PUBLIC_BUCKET
    });
    await linkFile(SHOP_A, withUnfinishedFile, { status: "uploaded" });

    for (const productId of [withPublicFile, withUnfinishedFile]) {
      await entitle(SHOP_A, shopper, productId);
      expectRefusal(
        await requestDownload(SHOP_A, shopper, productId),
        409,
        "RESOURCE_MISCONFIGURED"
      );
    }
  });

  test("without private storage only an entitled customer learns that it is missing", async () => {
    if (skipUnlessHandlerReady()) return;
    const buyer = await seedShopper(SHOP_A);
    const visitor = await seedShopper(SHOP_A);
    const productId = await seedProduct(SHOP_A);
    const file = await linkFile(SHOP_A, productId);
    await entitle(SHOP_A, buyer, productId);

    for (const incomplete of [
      { NEWS_MEDIA_R2_PRIVATE_BUCKET: undefined },
      { NEWS_MEDIA_R2_PRIVATE_BUCKET: PUBLIC_BUCKET }
    ]) {
      setEnv({ ...MEDIA_ENV, ...incomplete });
      expectRefusal(
        await requestDownload(SHOP_A, buyer, productId),
        502,
        "PROVIDER_ERROR"
      );
      expectRefusal(
        await requestDownload(SHOP_A, visitor, productId),
        403,
        "ENTITLEMENT_REQUIRED"
      );
    }
    expect((await auditOf(file.id)).outcomes).not.toContain("issued");
  });

  test("a product without a file, and another shop's product, are not found", async () => {
    if (skipUnlessHandlerReady()) return;
    await seedShop(SHOP_B);
    const shopper = await seedShopper(SHOP_A);
    const withoutFile = await seedProduct(SHOP_A);
    const foreign = await seedProduct(SHOP_B);
    await linkFile(SHOP_B, foreign);

    for (const productId of [withoutFile, foreign]) {
      expectRefusal(
        await requestDownload(SHOP_A, shopper, productId),
        404,
        "RESOURCE_NOT_FOUND"
      );
    }
  });

  test("a visitor without a session and a blocked account get no link", async () => {
    if (skipUnlessHandlerReady()) return;
    const blocked = await seedShopper(SHOP_A, "blocked");
    const productId = await seedProduct(SHOP_A);
    await linkFile(SHOP_A, productId);
    await entitle(SHOP_A, blocked, productId);

    expectRefusal(
      await requestDownload(SHOP_A, null, productId),
      401,
      "UNAUTHENTICATED"
    );
    expectRefusal(
      await requestDownload(SHOP_A, blocked, productId),
      403,
      "ACCOUNT_BLOCKED"
    );
  });
});
