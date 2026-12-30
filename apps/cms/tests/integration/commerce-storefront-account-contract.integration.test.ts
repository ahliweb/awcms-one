/**
 * Provider-side response conformance of the shopper's account operations (issue
 * #724): the REAL handlers of `/api/v1/commerce/storefront/account`, of the
 * staff entitlement operations and of the staff subject requests answer, and
 * each answer (status and body) is checked against the generated OpenAPI
 * bundle. So is each JSON body that they accept.
 *
 * Shoppers sign in through the real sign-in operation. The rest is seeded with
 * SQL where no handler of these operations creates it: products, orders,
 * entitlements, reviews, commissions, loyalty points and an answer of the shop.
 *
 * It claims nothing about tenant isolation beyond another shopper's `404`.
 *
 * Gated on `DATABASE_URL`.
 */
import { afterAll, beforeAll, describe, expect, test } from "bun:test";
import { generateKeyPairSync } from "node:crypto";
import type { APIRoute } from "astro";

import {
  ensureHandlerDatabaseReady,
  getHandlerAdminSql,
  integrationEnabled,
  invoke,
  resetHandlerDatabase,
  teardownHandlerDatabase
} from "./harness";
import {
  bootstrapOwner,
  headers,
  putSettings,
  stepUp,
  type Principal
} from "./booking-route-fixtures";
import { requestProblem } from "../support/commerce-request-conformance";
import { assertResponseConforms } from "../support/contract-conformance";
import { getDatabaseClient } from "../../src/lib/database/client";
import { withTenantOrThrow } from "../../src/lib/database/tenant-context";
import { resetRateLimitForTests } from "../../src/lib/security/rate-limit";
import { issueOtp } from "../../src/modules/commerce/application/customer-account-store";
import { requestSubjectOtp } from "../../src/modules/commerce/application/customer-subject-otp";
import {
  appendLedgerEntry,
  findOrCreateAccountLocked
} from "../../src/modules/commerce/application/loyalty-ledger";
import { CUSTOMER_PUSH_CONSENT_TEXT_VERSION } from "../../src/modules/commerce/domain/customer-push";
import { PATCH as patchModuleSettings } from "../../src/pages/api/v1/tenant/modules/[moduleKey]/settings";
import * as otpRequest from "../../src/pages/api/v1/commerce/storefront/account/otp/request";
import * as otpVerify from "../../src/pages/api/v1/commerce/storefront/account/otp/verify";
import * as me from "../../src/pages/api/v1/commerce/storefront/account/me";
import * as subscriptions from "../../src/pages/api/v1/commerce/storefront/account/push/subscriptions/index";
import * as preferences from "../../src/pages/api/v1/commerce/storefront/account/push/preferences";
import * as addresses from "../../src/pages/api/v1/commerce/storefront/account/addresses/index";
import * as address from "../../src/pages/api/v1/commerce/storefront/account/addresses/[id]";
import * as addressDefault from "../../src/pages/api/v1/commerce/storefront/account/addresses/[id]/default";
import * as wishlist from "../../src/pages/api/v1/commerce/storefront/account/wishlist/index";
import * as entitlements from "../../src/pages/api/v1/commerce/storefront/account/entitlements/index";
import * as entitlementCheck from "../../src/pages/api/v1/commerce/storefront/account/entitlements/check";
import * as loyalty from "../../src/pages/api/v1/commerce/storefront/account/loyalty/index";
import * as reviews from "../../src/pages/api/v1/commerce/storefront/account/reviews/index";
import * as conversations from "../../src/pages/api/v1/commerce/storefront/account/conversations/index";
import * as conversation from "../../src/pages/api/v1/commerce/storefront/account/conversations/[id]/index";
import * as messages from "../../src/pages/api/v1/commerce/storefront/account/conversations/[id]/messages";
import * as affiliate from "../../src/pages/api/v1/commerce/storefront/account/affiliate/index";
import * as commissions from "../../src/pages/api/v1/commerce/storefront/account/affiliate/commissions";
import * as privacyOtp from "../../src/pages/api/v1/commerce/storefront/account/privacy/otp";
import * as privacyExport from "../../src/pages/api/v1/commerce/storefront/account/privacy/export";
import * as erasure from "../../src/pages/api/v1/commerce/storefront/account/privacy/erasure";
import * as staffEntitlements from "../../src/pages/api/v1/commerce/entitlements/index";
import * as revoke from "../../src/pages/api/v1/commerce/entitlements/[id]/revoke";
import * as subjectRequests from "../../src/pages/api/v1/commerce/customer-subject-requests/index";
import * as decide from "../../src/pages/api/v1/commerce/customer-subject-requests/[id]/decide";

const BASE = "/api/v1/commerce";
const ACCOUNT = "/storefront/account";
const HOST = "toko.example.test";
const ORIGIN = `https://${HOST}`;

/** The operations under test: operationId -> method, contract route and success status. */
const OPERATIONS = {
  requestCommerceStorefrontAccountOtp: ["post", `${ACCOUNT}/otp/request`, 200],
  verifyCommerceStorefrontAccountOtp: ["post", `${ACCOUNT}/otp/verify`, 200],
  getCommerceStorefrontAccountMe: ["get", `${ACCOUNT}/me`, 200],
  updateCommerceStorefrontAccountMe: ["patch", `${ACCOUNT}/me`, 200],
  getCommerceStorefrontAccountPushState: [
    "get",
    `${ACCOUNT}/push/subscriptions`,
    200
  ],
  registerCommerceStorefrontAccountPushDevice: [
    "post",
    `${ACCOUNT}/push/subscriptions`,
    201
  ],
  getCommerceStorefrontAccountPushPreferences: [
    "get",
    `${ACCOUNT}/push/preferences`,
    200
  ],
  updateCommerceStorefrontAccountPushPreferences: [
    "put",
    `${ACCOUNT}/push/preferences`,
    200
  ],
  listCommerceStorefrontAccountAddresses: ["get", `${ACCOUNT}/addresses`, 200],
  createCommerceStorefrontAccountAddress: ["post", `${ACCOUNT}/addresses`, 201],
  updateCommerceStorefrontAccountAddress: [
    "patch",
    `${ACCOUNT}/addresses/{id}`,
    200
  ],
  setDefaultCommerceStorefrontAccountAddress: [
    "post",
    `${ACCOUNT}/addresses/{id}/default`,
    200
  ],
  listCommerceStorefrontAccountWishlist: ["get", `${ACCOUNT}/wishlist`, 200],
  replaceCommerceStorefrontAccountWishlist: ["put", `${ACCOUNT}/wishlist`, 200],
  listCommerceStorefrontAccountEntitlements: [
    "get",
    `${ACCOUNT}/entitlements`,
    200
  ],
  checkCommerceStorefrontAccountEntitlement: [
    "get",
    `${ACCOUNT}/entitlements/check`,
    200
  ],
  getCommerceStorefrontAccountLoyalty: ["get", `${ACCOUNT}/loyalty`, 200],
  listCommerceStorefrontAccountReviews: ["get", `${ACCOUNT}/reviews`, 200],
  listCommerceStorefrontAccountConversations: [
    "get",
    `${ACCOUNT}/conversations`,
    200
  ],
  createCommerceStorefrontAccountConversation: [
    "post",
    `${ACCOUNT}/conversations`,
    201
  ],
  getCommerceStorefrontAccountConversation: [
    "get",
    `${ACCOUNT}/conversations/{id}`,
    200
  ],
  createCommerceStorefrontAccountConversationMessage: [
    "post",
    `${ACCOUNT}/conversations/{id}/messages`,
    201
  ],
  getCommerceStorefrontAccountAffiliate: ["get", `${ACCOUNT}/affiliate`, 200],
  enrolCommerceStorefrontAccountAffiliate: [
    "post",
    `${ACCOUNT}/affiliate`,
    201
  ],
  listCommerceStorefrontAccountAffiliateCommissions: [
    "get",
    `${ACCOUNT}/affiliate/commissions`,
    200
  ],
  requestCommerceStorefrontAccountPrivacyOtp: [
    "post",
    `${ACCOUNT}/privacy/otp`,
    200
  ],
  exportCommerceStorefrontAccountData: [
    "post",
    `${ACCOUNT}/privacy/export`,
    200
  ],
  eraseCommerceStorefrontAccountData: [
    "post",
    `${ACCOUNT}/privacy/erasure`,
    200
  ],
  listCommerceEntitlements: ["get", "/entitlements", 200],
  revokeCommerceEntitlement: ["post", "/entitlements/{id}/revoke", 200],
  listCommerceCustomerSubjectRequests: [
    "get",
    "/customer-subject-requests",
    200
  ],
  decideCommerceCustomerSubjectRequest: [
    "post",
    "/customer-subject-requests/{id}/decide",
    200
  ]
} as const;

type OperationId = keyof typeof OPERATIONS;

let ready = false;
let owner: Principal;

const answered = new Set<OperationId>();
let mismatches: string[] = [];

type CallOptions = {
  /** A shopper's bearer token; `null` sends none. Staff calls leave it out. */
  token?: string | null;
  params?: Record<string, string>;
  query?: string;
  body?: unknown;
  key?: string;
  status?: number;
};

/** Calls one operation and records where its body or its answer leaves the contract. */
async function call(
  id: OperationId,
  handler: APIRoute | undefined,
  options: CallOptions = {}
): Promise<any> {
  const [method, template, success] = OPERATIONS[id];
  const route = `${BASE}${template}`;
  const url = route.replace(
    /\{(\w+)\}/g,
    (_, name: string) => options.params?.[name] ?? `missing-${name}`
  );
  const storefront = template.startsWith(ACCOUNT);
  const key = options.key ?? crypto.randomUUID();
  resetRateLimitForTests();
  const result = await invoke(handler!, {
    method: method.toUpperCase(),
    path: `${url}${options.query ?? ""}`,
    headers: storefront
      ? {
          "content-type": "application/json",
          "idempotency-key": key,
          origin: ORIGIN,
          ...(options.token ? { authorization: `Bearer ${options.token}` } : {})
        }
      : headers(owner, { "idempotency-key": key }),
    params: options.params,
    body: options.body,
    locals: { correlationId: crypto.randomUUID() }
  });
  const { status } = result;
  const body = result.body as any;

  const expected = options.status ?? success;
  if (status !== expected) {
    throw new Error(
      `${id}: expected ${expected}, got ${status} ${JSON.stringify(body)}`
    );
  }
  answered.add(id);
  if (options.body !== undefined) {
    const problem = requestProblem(method, route, options.body);
    if (status < 400 && problem) mismatches.push(problem);
  }
  try {
    assertResponseConforms(method, route, { status, body });
  } catch (error) {
    mismatches.push((error as Error).message);
  }

  return body.data;
}

function expectNoMismatch(): void {
  const found = mismatches;
  mismatches = [];
  expect(found).toEqual([]);
}

function inTenant<T>(work: (tx: Bun.SQL) => Promise<T>): Promise<T> {
  return withTenantOrThrow(getDatabaseClient(), owner.tenantId, work);
}

type Shopper = {
  token: string;
  email: string;
  accountId: string;
  customerId: string;
};

let shopperSeq = 0;

const code = (email: string, purpose: "register" | "login", seq: number) =>
  inTenant((tx) =>
    issueOtp(
      tx,
      owner.tenantId,
      email,
      purpose,
      purpose === "register"
        ? {
            name: "Contoh Pelanggan",
            phone: `+628120000${String(seq).padStart(4, "0")}`
          }
        : null,
      new Date()
    )
  );

/** Registers a shopper through the sign-in operation. */
async function signIn(): Promise<Shopper> {
  shopperSeq += 1;
  const email = `pelanggan${shopperSeq}@example.com`;
  const issued = await code(email, "register", shopperSeq);
  const data = await call(
    "verifyCommerceStorefrontAccountOtp",
    otpVerify.POST,
    { body: { email, code: issued.code, purpose: "register" } }
  );
  const rows = (await getHandlerAdminSql()`
    SELECT id, customer_id FROM awcms_commerce_customer_accounts
    WHERE tenant_id = ${owner.tenantId} AND email_normalized = ${email}
  `) as { id: string; customer_id: string }[];
  return {
    token: data.token,
    email,
    accountId: rows[0]!.id,
    customerId: rows[0]!.customer_id
  };
}

/** The code that confirms an export or an erasure. */
async function subjectCode(
  shopper: Shopper,
  type: "export" | "erasure"
): Promise<string> {
  let sent = "";
  await inTenant((tx) =>
    requestSubjectOtp(tx, owner.tenantId, "Toko", shopper.accountId, type, {
      async sendOtp(_tx, request) {
        sent = request.code;
        return { sent: true };
      }
    })
  );
  return sent;
}

async function setFeatures(on: boolean): Promise<void> {
  const { status } = await invoke(patchModuleSettings, {
    method: "PATCH",
    path: "/api/v1/tenant/modules/commerce/settings",
    headers: headers(owner),
    params: { moduleKey: "commerce" },
    body: { features: { inbox: on, loyalty: on, customerPush: on } }
  });
  expect(status).toBe(200);
}

let productSeq = 0;
async function seedProduct(): Promise<string> {
  productSeq += 1;
  const rows = (await getHandlerAdminSql()`
    INSERT INTO awcms_commerce_products
      (tenant_id, type, sku, name, slug, price, stock, status)
    VALUES (${owner.tenantId}, 'digital', ${`AKUN-${productSeq}`},
            'Panduan Menyeduh Kopi', ${`panduan-kopi-${productSeq}`},
            '125000.00', 10, 'active')
    RETURNING id
  `) as { id: string }[];
  return rows[0]!.id;
}

async function seedOrder(
  customerId: string,
  status: string
): Promise<{ id: string; code: string }> {
  const orderCode = `ORD-${crypto.randomUUID().slice(0, 8)}`;
  const rows = (await getHandlerAdminSql()`
    INSERT INTO awcms_commerce_orders
      (tenant_id, order_code, customer_id, status, payment_method,
       shipping_method, subtotal, total)
    VALUES (${owner.tenantId}, ${orderCode}, ${customerId}, ${status},
            'manual_bank', 'self_pickup', '125000.00', '125000.00')
    RETURNING id
  `) as { id: string }[];
  return { id: rows[0]!.id, code: orderCode };
}

const ADDRESS = {
  label: "Rumah",
  recipientName: "Contoh Pelanggan",
  phone: "081234567890",
  provinceCode: "61",
  provinceName: "Kalimantan Barat",
  cityCode: "61.71",
  cityName: "Kota Pontianak",
  districtCode: "61.71.01",
  districtName: "Pontianak Selatan",
  postalCode: "78121",
  street: "Jalan Contoh 1"
};

function makeVapid(): { publicKey: string; privateKey: string } {
  const pair = generateKeyPairSync("ec", { namedCurve: "P-256" });
  const pub = pair.publicKey.export({ format: "jwk" });
  return {
    publicKey: Buffer.concat([
      Buffer.from([4]),
      Buffer.from(pub.x!, "base64url"),
      Buffer.from(pub.y!, "base64url")
    ]).toString("base64url"),
    privateKey: pair.privateKey.export({ format: "jwk" }).d!
  };
}

const VAPID = makeVapid();
const ENV: Record<string, string> = {
  PUSH_ENABLED: "true",
  PUSH_PROVIDER: "web_push",
  PUSH_VAPID_PUBLIC_KEY: VAPID.publicKey,
  PUSH_VAPID_PRIVATE_KEY: VAPID.privateKey,
  PUSH_VAPID_SUBJECT: "mailto:ops@example.test",
  PUSH_AUTH_SECRET_ENCRYPTION_KEYS: `k1:${Buffer.from(
    crypto.getRandomValues(new Uint8Array(32))
  ).toString("base64")}`,
  APP_URL: "https://cms.example.test"
};
const savedEnv = new Map<string, string | undefined>();

const suite = integrationEnabled ? describe : describe.skip;
const TIMEOUT = 240_000;

suite(
  "the shopper's account operations answer what the contract declares",
  () => {
    let shopper: Shopper;
    let other: Shopper;

    beforeAll(async () => {
      for (const [name, value] of Object.entries(ENV)) {
        savedEnv.set(name, process.env[name]);
        process.env[name] = value;
      }
      ready = await ensureHandlerDatabaseReady();
      if (!ready) return;
      await resetHandlerDatabase();
      owner = await bootstrapOwner();
      savedEnv.set(
        "PUBLIC_DEFAULT_TENANT_ID",
        process.env.PUBLIC_DEFAULT_TENANT_ID
      );
      process.env.PUBLIC_DEFAULT_TENANT_ID = owner.tenantId;
      await getHandlerAdminSql()`
        INSERT INTO awcms_tenant_domains
          (tenant_id, hostname, normalized_hostname, status, verified_at)
        VALUES (${owner.tenantId}, ${HOST}, ${HOST}, 'active', now())
      `;
      expect((await putSettings(owner, {})).status).toBe(200);
    }, TIMEOUT);

    afterAll(async () => {
      for (const [name, value] of savedEnv) {
        if (value === undefined) delete process.env[name];
        else process.env[name] = value;
      }
      if (ready) await teardownHandlerDatabase();
    });

    test(
      "sign-in: asking for a code and entering it",
      async () => {
        if (!ready) return;
        const email = "daftar@example.com";
        const ask = {
          email,
          purpose: "register",
          name: "Contoh Pelanggan",
          phone: "081234567890"
        };
        // A new code, then the same request inside the window.
        await call("requestCommerceStorefrontAccountOtp", otpRequest.POST, {
          body: ask
        });
        await Bun.sleep(1100);
        await call("requestCommerceStorefrontAccountOtp", otpRequest.POST, {
          body: ask
        });
        await call("requestCommerceStorefrontAccountOtp", otpRequest.POST, {
          body: { email },
          status: 400
        });

        const issued = await code(email, "register", 9000);
        const wrong = issued.code === "000000" ? "000001" : "000000";
        const verify = { email, purpose: "register" };
        await call("verifyCommerceStorefrontAccountOtp", otpVerify.POST, {
          body: { ...verify, code: wrong },
          status: 401
        });
        const key = crypto.randomUUID();
        const body = { ...verify, code: issued.code };
        // An unknown field is refused before the code is used up (issue #760).
        await call("requestCommerceStorefrontAccountOtp", otpRequest.POST, {
          body: { ...ask, extra: 1 },
          status: 400
        });
        await call("verifyCommerceStorefrontAccountOtp", otpVerify.POST, {
          body: { ...body, extra: 1 },
          status: 400
        });
        await call("verifyCommerceStorefrontAccountOtp", otpVerify.POST, {
          body,
          key
        });
        const again = await call(
          "verifyCommerceStorefrontAccountOtp",
          otpVerify.POST,
          { body, key }
        );
        expect(again.replayed).toBe(true);

        const unknown = await code("belum@example.com", "login", 0);
        await call("verifyCommerceStorefrontAccountOtp", otpVerify.POST, {
          body: {
            email: "belum@example.com",
            code: unknown.code,
            purpose: "login"
          },
          status: 404
        });

        shopper = await signIn();
        other = await signIn();
        const blocked = await signIn();
        await getHandlerAdminSql()`
          UPDATE awcms_commerce_customer_accounts SET status = 'blocked'
          WHERE id = ${blocked.accountId}
        `;
        const login = await code(blocked.email, "login", 0);
        await call("verifyCommerceStorefrontAccountOtp", otpVerify.POST, {
          body: { email: blocked.email, code: login.code, purpose: "login" },
          status: 403
        });
        await call("getCommerceStorefrontAccountMe", me.GET, {
          token: blocked.token,
          status: 403
        });
        await call("listCommerceStorefrontAccountWishlist", wishlist.GET, {
          token: blocked.token,
          status: 403
        });
        expectNoMismatch();
      },
      TIMEOUT
    );

    test(
      "the profile, and a request without a live session",
      async () => {
        if (!ready) return;
        const { token } = shopper;
        await call("getCommerceStorefrontAccountMe", me.GET, { token });
        for (const body of [
          {},
          { name: "Contoh Pelanggan Setia" },
          { marketingConsent: true }
        ]) {
          await call("updateCommerceStorefrontAccountMe", me.PATCH, {
            token,
            body
          });
        }
        await call("updateCommerceStorefrontAccountMe", me.PATCH, {
          token,
          body: { name: 5 },
          status: 400
        });
        await call("updateCommerceStorefrontAccountMe", me.PATCH, {
          token,
          body: { name: "Nama Lain", extra: 1 },
          status: 400
        });
        const kept = await call("getCommerceStorefrontAccountMe", me.GET, {
          token
        });
        expect(JSON.stringify(kept)).toContain("Contoh Pelanggan Setia");
        await call("updateCommerceStorefrontAccountMe", me.PATCH, {
          token,
          body: { name: "a".repeat(2_000_000) },
          status: 413
        });
        await call("getCommerceStorefrontAccountMe", me.GET, {
          token: null,
          status: 401
        });
        await call("getCommerceStorefrontAccountMe", me.GET, {
          token: "cs_contoh",
          status: 401
        });
        expectNoMismatch();
      },
      TIMEOUT
    );

    test(
      "addresses: none, a default one, another shopper's",
      async () => {
        if (!ready) return;
        const { token } = shopper;
        await call("listCommerceStorefrontAccountAddresses", addresses.GET, {
          token
        });
        const key = crypto.randomUUID();
        const first = await call(
          "createCommerceStorefrontAccountAddress",
          addresses.POST,
          { token, key, body: ADDRESS }
        );
        await call("createCommerceStorefrontAccountAddress", addresses.POST, {
          token,
          key,
          body: ADDRESS
        });
        const second = await call(
          "createCommerceStorefrontAccountAddress",
          addresses.POST,
          {
            token,
            body: {
              ...ADDRESS,
              notes: "Pagar hijau",
              latitude: -0.02,
              longitude: 109.33
            }
          }
        );
        await call("createCommerceStorefrontAccountAddress", addresses.POST, {
          token,
          body: { ...ADDRESS, notes: 5 },
          status: 400
        });
        const id = second.address.id;
        await call("updateCommerceStorefrontAccountAddress", address.PATCH, {
          token,
          params: { id },
          body: { ...ADDRESS, label: "Kantor", notes: null }
        });
        await call(
          "setDefaultCommerceStorefrontAccountAddress",
          addressDefault.POST,
          { token, params: { id } }
        );
        await call("listCommerceStorefrontAccountAddresses", addresses.GET, {
          token
        });
        const theirs = { token: other.token, status: 404 };
        await call("updateCommerceStorefrontAccountAddress", address.PATCH, {
          ...theirs,
          params: { id: first.address.id },
          body: ADDRESS
        });
        await call(
          "setDefaultCommerceStorefrontAccountAddress",
          addressDefault.POST,
          { ...theirs, params: { id: first.address.id } }
        );
        expectNoMismatch();
      },
      TIMEOUT
    );

    test(
      "wishlist, entitlements and reviews: empty and filled",
      async () => {
        if (!ready) return;
        const { token, customerId } = shopper;
        const admin = getHandlerAdminSql();
        const productId = await seedProduct();
        const revoked = await seedProduct();

        await call("listCommerceStorefrontAccountWishlist", wishlist.GET, {
          token
        });
        await call("replaceCommerceStorefrontAccountWishlist", wishlist.PUT, {
          token,
          body: { productIds: [productId, "produk-lama"] }
        });
        await call("listCommerceStorefrontAccountWishlist", wishlist.GET, {
          token
        });
        await call("replaceCommerceStorefrontAccountWishlist", wishlist.PUT, {
          token,
          body: {},
          status: 400
        });
        await call("replaceCommerceStorefrontAccountWishlist", wishlist.PUT, {
          token,
          body: { productIds: [], extra: 1 },
          status: 400
        });

        await call(
          "listCommerceStorefrontAccountEntitlements",
          entitlements.GET,
          { token }
        );
        await call("listCommerceEntitlements", staffEntitlements.GET);
        await call(
          "checkCommerceStorefrontAccountEntitlement",
          entitlementCheck.GET,
          { token, query: `?productId=${productId}` }
        );
        const order = await seedOrder(customerId, "completed");
        const granted = (await admin`
          INSERT INTO awcms_commerce_entitlements
            (tenant_id, owner_customer_id, product_id, source_order_id)
          VALUES
            (${owner.tenantId}, ${customerId}, ${productId}, ${order.id}),
            (${owner.tenantId}, ${customerId}, ${revoked}, ${order.id})
          RETURNING id, product_id
        `) as { id: string; product_id: string }[];
        const gone = granted.find((row) => row.product_id === revoked)!.id;
        await call("revokeCommerceEntitlement", revoke.POST, {
          params: { id: gone }
        });
        await call("revokeCommerceEntitlement", revoke.POST, {
          params: { id: gone },
          status: 409
        });
        await call("revokeCommerceEntitlement", revoke.POST, {
          params: { id: crypto.randomUUID() },
          status: 404
        });
        await call(
          "listCommerceStorefrontAccountEntitlements",
          entitlements.GET,
          { token }
        );
        await call(
          "listCommerceStorefrontAccountEntitlements",
          entitlements.GET,
          { token, query: "?cursor=salah", status: 400 }
        );
        await call("listCommerceEntitlements", staffEntitlements.GET);
        await call("listCommerceEntitlements", staffEntitlements.GET, {
          query: "?status=semua",
          status: 400
        });
        await call(
          "checkCommerceStorefrontAccountEntitlement",
          entitlementCheck.GET,
          { token, query: `?productId=${productId}` }
        );
        await call(
          "checkCommerceStorefrontAccountEntitlement",
          entitlementCheck.GET,
          { token, query: "?productId=salah", status: 400 }
        );

        await call("listCommerceStorefrontAccountReviews", reviews.GET, {
          token
        });
        await admin`
          INSERT INTO awcms_commerce_reviews
            (tenant_id, product_id, customer_id, order_id, rating, body)
          VALUES (${owner.tenantId}, ${productId}, ${customerId}, ${order.id},
                  5, 'Panduannya jelas.')
        `;
        await call("listCommerceStorefrontAccountReviews", reviews.GET, {
          token
        });
        expectNoMismatch();
      },
      TIMEOUT
    );

    test(
      "points, messages and push while the features are off",
      async () => {
        if (!ready) return;
        const { token } = shopper;
        await setFeatures(false);
        const off = { token, status: 404 };
        await call("getCommerceStorefrontAccountLoyalty", loyalty.GET, off);
        await call(
          "listCommerceStorefrontAccountConversations",
          conversations.GET,
          off
        );
        await call(
          "createCommerceStorefrontAccountConversation",
          conversations.POST,
          { ...off, body: { subject: "Pesanan saya", body: "Halo" } }
        );
        await call(
          "getCommerceStorefrontAccountPushState",
          subscriptions.GET,
          off
        );
        await call(
          "getCommerceStorefrontAccountPushPreferences",
          preferences.GET,
          off
        );
        await setFeatures(true);
        expectNoMismatch();
      },
      TIMEOUT
    );

    test(
      "points: none and some",
      async () => {
        if (!ready) return;
        const { token, customerId } = shopper;
        await call("getCommerceStorefrontAccountLoyalty", loyalty.GET, {
          token
        });
        await getHandlerAdminSql()`
          INSERT INTO awcms_commerce_loyalty_programs
            (tenant_id, version, name, status, effective_from,
             earn_unit_amount, earn_points_per_unit, min_order_amount,
             created_by_tenant_user_id)
          VALUES (${owner.tenantId}, 1, 'Poin Kopi', 'active',
                  now() - interval '1 day', '10000.00', 1, '0.00',
                  ${owner.tenantUserId})
        `;
        await inTenant(async (tx) => {
          const account = await findOrCreateAccountLocked(
            tx,
            owner.tenantId,
            customerId
          );
          await appendLedgerEntry(tx, owner.tenantId, account, {
            kind: "adjustment",
            points: 12,
            sourceType: "manual",
            idempotencyKey: crypto.randomUUID(),
            actorTenantUserId: owner.tenantUserId,
            reason: "Poin awal"
          });
        });
        await call("getCommerceStorefrontAccountLoyalty", loyalty.GET, {
          token
        });
        await call("getCommerceStorefrontAccountLoyalty", loyalty.GET, {
          token,
          query: "?limit=salah",
          status: 400
        });
        expectNoMismatch();
      },
      TIMEOUT
    );

    test(
      "conversations: without and with an answer of the shop",
      async () => {
        if (!ready) return;
        const { token } = shopper;
        await call(
          "listCommerceStorefrontAccountConversations",
          conversations.GET,
          { token }
        );
        const key = crypto.randomUUID();
        const opening = { subject: "Pesanan saya", body: "Kapan dikirim?" };
        const opened = await call(
          "createCommerceStorefrontAccountConversation",
          conversations.POST,
          { token, key, body: opening }
        );
        await call(
          "createCommerceStorefrontAccountConversation",
          conversations.POST,
          { token, key, body: opening }
        );
        await call(
          "createCommerceStorefrontAccountConversation",
          conversations.POST,
          { token, body: {}, status: 400 }
        );
        const params = { id: opened.conversation.id };
        await call(
          "getCommerceStorefrontAccountConversation",
          conversation.GET,
          { token, params }
        );
        await getHandlerAdminSql()`
          INSERT INTO awcms_commerce_messages
            (tenant_id, conversation_id, sender, sender_tenant_user_id, body)
          VALUES (${owner.tenantId}, ${params.id}, 'store',
                  ${owner.tenantUserId}, 'Dikirim besok.')
        `;
        await call(
          "createCommerceStorefrontAccountConversationMessage",
          messages.POST,
          { token, params, body: { body: "Terima kasih" } }
        );
        await call(
          "getCommerceStorefrontAccountConversation",
          conversation.GET,
          { token, params }
        );
        await call(
          "listCommerceStorefrontAccountConversations",
          conversations.GET,
          { token }
        );
        await call(
          "listCommerceStorefrontAccountConversations",
          conversations.GET,
          { token, query: "?cursor=salah", status: 400 }
        );
        await call(
          "getCommerceStorefrontAccountConversation",
          conversation.GET,
          { token: other.token, params, status: 404 }
        );
        await getHandlerAdminSql()`
          UPDATE awcms_commerce_conversations SET status = 'closed'
          WHERE id = ${params.id}
        `;
        await call(
          "createCommerceStorefrontAccountConversationMessage",
          messages.POST,
          { token, params, body: { body: "Halo" }, status: 409 }
        );
        expectNoMismatch();
      },
      TIMEOUT
    );

    test(
      "push: no device and one",
      async () => {
        if (!ready) return;
        const { token } = shopper;
        await call("getCommerceStorefrontAccountPushState", subscriptions.GET, {
          token
        });
        await call(
          "getCommerceStorefrontAccountPushPreferences",
          preferences.GET,
          { token }
        );
        const body = {
          endpoint: "https://fcm.googleapis.com/fcm/send/contoh:perangkat",
          keys: {
            p256dh: Buffer.concat([
              Buffer.from([4]),
              Buffer.alloc(64, 0x33)
            ]).toString("base64url"),
            auth: Buffer.alloc(16, 0x5a).toString("base64url")
          },
          expirationTime: null,
          consent: {
            purposes: ["order_updates"],
            textVersion: CUSTOMER_PUSH_CONSENT_TEXT_VERSION
          }
        };
        await call(
          "registerCommerceStorefrontAccountPushDevice",
          subscriptions.POST,
          { token, body }
        );
        await call(
          "registerCommerceStorefrontAccountPushDevice",
          subscriptions.POST,
          { token, body, status: 200 }
        );
        await call("getCommerceStorefrontAccountPushState", subscriptions.GET, {
          token
        });
        await call(
          "updateCommerceStorefrontAccountPushPreferences",
          preferences.PUT,
          { token, body: { purposes: { order_updates: false } } }
        );
        await call(
          "getCommerceStorefrontAccountPushPreferences",
          preferences.GET,
          { token }
        );
        expectNoMismatch();
      },
      TIMEOUT
    );

    test(
      "affiliate: program off, not enrolled, and each status",
      async () => {
        if (!ready) return;
        const { token, customerId } = shopper;
        const admin = getHandlerAdminSql();
        await call("getCommerceStorefrontAccountAffiliate", affiliate.GET, {
          token
        });
        await call(
          "listCommerceStorefrontAccountAffiliateCommissions",
          commissions.GET,
          { token }
        );
        await call("enrolCommerceStorefrontAccountAffiliate", affiliate.POST, {
          token,
          status: 409
        });
        await admin`
          UPDATE awcms_commerce_store_settings
          SET affiliate_commission_rate = 5 WHERE tenant_id = ${owner.tenantId}
        `;
        await call("enrolCommerceStorefrontAccountAffiliate", affiliate.POST, {
          token
        });
        const order = await seedOrder(customerId, "completed");
        await admin`
          INSERT INTO awcms_commerce_affiliate_commissions
            (tenant_id, affiliate_id, order_id, base_amount, rate, amount)
          SELECT ${owner.tenantId}, id, ${order.id}, '125000.00', 5, '6250.00'
          FROM awcms_commerce_affiliates
          WHERE tenant_id = ${owner.tenantId} AND customer_id = ${customerId}
        `;
        await call(
          "listCommerceStorefrontAccountAffiliateCommissions",
          commissions.GET,
          { token }
        );
        await call(
          "listCommerceStorefrontAccountAffiliateCommissions",
          commissions.GET,
          { token, query: "?cursor=salah", status: 400 }
        );
        await call("getCommerceStorefrontAccountAffiliate", affiliate.GET, {
          token
        });
        await admin`
          UPDATE awcms_commerce_affiliates SET status = 'suspended'
          WHERE customer_id = ${customerId}
        `;
        await call("getCommerceStorefrontAccountAffiliate", affiliate.GET, {
          token
        });
        expectNoMismatch();
      },
      TIMEOUT
    );

    test(
      "the shopper's own data: a copy, a refused erasure and a done one",
      async () => {
        if (!ready) return;
        const leaving = await signIn();
        const { token } = leaving;
        const exportCode = await subjectCode(leaving, "export");
        const erasureCode = await subjectCode(leaving, "erasure");
        await call(
          "requestCommerceStorefrontAccountPrivacyOtp",
          privacyOtp.POST,
          { token, body: { type: "export" } }
        );
        // An unknown field is refused before a code is used up (issue #760).
        await call(
          "requestCommerceStorefrontAccountPrivacyOtp",
          privacyOtp.POST,
          { token, body: { type: "export", extra: 1 }, status: 400 }
        );
        await call("exportCommerceStorefrontAccountData", privacyExport.POST, {
          token,
          body: { code: exportCode, extra: 1 },
          status: 400
        });
        await call("exportCommerceStorefrontAccountData", privacyExport.POST, {
          token,
          body: { code: exportCode }
        });
        await call("exportCommerceStorefrontAccountData", privacyExport.POST, {
          token,
          body: { code: exportCode },
          status: 400
        });
        const order = await seedOrder(leaving.customerId, "pending_payment");
        const body = { code: erasureCode };
        await call("eraseCommerceStorefrontAccountData", erasure.POST, {
          token,
          body,
          status: 409
        });
        await getHandlerAdminSql()`
          UPDATE awcms_commerce_orders SET status = 'completed'
          WHERE id = ${order.id}
        `;
        await call("eraseCommerceStorefrontAccountData", erasure.POST, {
          token,
          body: { ...body, extra: 1 },
          status: 400
        });
        await call("eraseCommerceStorefrontAccountData", erasure.POST, {
          token,
          body
        });
        await call("getCommerceStorefrontAccountMe", me.GET, {
          token,
          status: 401
        });
        expectNoMismatch();
      },
      TIMEOUT
    );

    test(
      "staff: the subject requests and the decision on one",
      async () => {
        if (!ready) return;
        const admin = getHandlerAdminSql();
        const rows = (await admin`
          INSERT INTO awcms_commerce_customers (tenant_id, name, phone)
          VALUES (${owner.tenantId}, 'Contoh Pelanggan', '+6281200009999')
          RETURNING id
        `) as { id: string }[];
        const customerId = rows[0]!.id;
        const pending = (await admin`
          INSERT INTO awcms_commerce_customer_subject_requests
            (tenant_id, customer_id, request_type, status, channel,
             requested_by_tenant_user_id)
          VALUES (${owner.tenantId}, ${customerId}, 'erasure',
                  'pending_approval', 'admin', gen_random_uuid())
          RETURNING id
        `) as { id: string }[];
        const params = { id: pending[0]!.id };
        await call("listCommerceCustomerSubjectRequests", subjectRequests.GET);
        await call("listCommerceCustomerSubjectRequests", subjectRequests.GET, {
          query: "?status=semua",
          status: 400
        });
        await call("decideCommerceCustomerSubjectRequest", decide.POST, {
          params,
          body: { decision: "approve" },
          status: 403
        });
        await stepUp(owner);
        await call("decideCommerceCustomerSubjectRequest", decide.POST, {
          params,
          body: { decision: "approve" }
        });
        await call("decideCommerceCustomerSubjectRequest", decide.POST, {
          params,
          body: { decision: "reject" },
          status: 409
        });
        await call("decideCommerceCustomerSubjectRequest", decide.POST, {
          params: { id: crypto.randomUUID() },
          body: { decision: "reject" },
          status: 404
        });
        await call("listCommerceCustomerSubjectRequests", subjectRequests.GET);
        expectNoMismatch();
      },
      TIMEOUT
    );

    test(
      "every operation of this slice was answered",
      () => {
        if (!ready) return;
        expect<string[]>([...answered].sort()).toEqual(
          Object.keys(OPERATIONS).sort()
        );
        expect(Object.keys(OPERATIONS)).toHaveLength(32);
      },
      TIMEOUT
    );
  }
);
