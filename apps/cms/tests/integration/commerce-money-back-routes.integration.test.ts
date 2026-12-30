/**
 * A refund notice through the REAL webhook route, and the mark it leaves through
 * the REAL admin routes (Issue #712, ADR-0071). World 2 of `harness.ts`. Proves
 * what only the wiring can:
 *
 *   - the notice of a refund is no repeat of the notice of the payment, although
 *     the provider gives both the same status code: it is on record as an event
 *     of its own and the payment session says `refunded`;
 *   - the mark reaches the order list, the waiting list and the order, and it
 *     leaves the waiting list when somebody closes it;
 *   - closing needs the permission, a reason and a mark of that order;
 *   - "check status" answers the provider's own word, or that none came.
 */
import { createHash } from "node:crypto";

import {
  afterAll,
  beforeAll,
  beforeEach,
  describe,
  expect,
  test
} from "bun:test";

import {
  createCookieJar,
  ensureHandlerDatabaseReady,
  getHandlerAdminSql,
  integrationEnabled,
  invoke,
  resetHandlerDatabase,
  teardownHandlerDatabase
} from "./harness";
import {
  generateSessionToken,
  hashSessionToken
} from "../../src/lib/auth/session-token";
import { resetRateLimitForTests } from "../../src/lib/security/rate-limit";
import { createWebhookEndpoint } from "../../src/modules/commerce/application/webhook-endpoint-directory";
import { POST as authLogin } from "../../src/pages/api/v1/auth/login";
import { GET as readOrder } from "../../src/pages/api/v1/commerce/orders/[id]";
import { POST as reviewNotice } from "../../src/pages/api/v1/commerce/orders/[id]/money-back-notices/[noticeId]/review";
import { POST as checkPayment } from "../../src/pages/api/v1/commerce/orders/[id]/payment-gateway/reconcile";
import { GET as listOrders } from "../../src/pages/api/v1/commerce/orders/index";
import { POST as webhook } from "../../src/pages/api/v1/commerce/webhooks/[provider]/[endpointToken]";
import { POST as setupInitialize } from "../../src/pages/api/v1/setup/initialize";
import { LOCAL_PROVIDER_ENV } from "../support/local-provider-env";

const OWNER_PASSWORD = "integration-test-owner-password";
const SERVER_KEY = "test-server-key";
const GROSS = "50000.00";

type Who = { tenantId: string; token: string };
type Notice = Record<string, unknown> & {
  id: string;
  reviewedAt: string | null;
};
type Envelope<T> = {
  success: boolean;
  data: T;
  error?: { code: string; details?: { field: string }[] };
};

async function bootstrapOwner(): Promise<Who & { tenantUserId: string }> {
  const loginIdentifier = "owner@example.com";
  const setup = await invoke<Envelope<{ tenantId: string }>>(setupInitialize, {
    method: "POST",
    path: "/api/v1/setup/initialize",
    headers: { "content-type": "application/json" },
    body: {
      tenantName: "Acme",
      tenantCode: "acme",
      officeCode: "hq",
      officeName: "HQ",
      ownerLoginIdentifier: loginIdentifier,
      ownerPassword: OWNER_PASSWORD,
      ownerDisplayName: "Owner"
    }
  });
  expect(setup.status).toBe(200);
  const tenantId = setup.body.data.tenantId;
  const login = await invoke<Envelope<{ token: string }>>(authLogin, {
    method: "POST",
    path: "/api/v1/auth/login",
    headers: {
      "content-type": "application/json",
      "x-awcms-tenant-id": tenantId
    },
    body: { loginIdentifier, password: OWNER_PASSWORD },
    cookies: createCookieJar()
  });
  expect(login.status).toBe(200);
  const rows = (await getHandlerAdminSql()`
    SELECT id FROM awcms_tenant_users WHERE tenant_id = ${tenantId}
  `) as { id: string }[];
  return { tenantId, token: login.body.data.token, tenantUserId: rows[0]!.id };
}

/** Signed in, and holding no permission at all. */
async function seedBareUser(tenantId: string): Promise<Who> {
  const admin = getHandlerAdminSql();
  const [profile] = (await admin`
    INSERT INTO awcms_profiles (tenant_id, profile_type, display_name)
    VALUES (${tenantId}, 'person', 'Bare') RETURNING id
  `) as { id: string }[];
  const [identity] = (await admin`
    INSERT INTO awcms_identities (tenant_id, profile_id, login_identifier, password_hash)
    VALUES (${tenantId}, ${profile!.id}, 'bare@example.test', 'x') RETURNING id
  `) as { id: string }[];
  await admin`
    INSERT INTO awcms_tenant_users (tenant_id, identity_id)
    VALUES (${tenantId}, ${identity!.id})
  `;
  const token = generateSessionToken();
  await admin`
    INSERT INTO awcms_sessions (tenant_id, identity_id, token_hash, expires_at)
    VALUES (${tenantId}, ${identity!.id}, ${hashSessionToken(token)}, ${new Date(Date.now() + 3_600_000)})
  `;
  return { tenantId, token };
}

/** An order the provider already reported as paid. */
async function seedPaidOrder(
  tenantId: string,
  code: string
): Promise<{ id: string; ref: string }> {
  const admin = getHandlerAdminSql();
  const ref = `${code}-1`;
  const [customer] = (await admin`
    INSERT INTO awcms_commerce_customers (tenant_id, name, phone)
    VALUES (${tenantId}, 'Budi', ${`+62812${code.replace(/\D/g, "").padStart(8, "0")}`})
    RETURNING id
  `) as { id: string }[];
  const [order] = (await admin`
    INSERT INTO awcms_commerce_orders
      (tenant_id, order_code, customer_id, status, payment_method, payment_status,
       shipping_method, subtotal, total, paid_at)
    VALUES (${tenantId}, ${code}, ${customer!.id}, 'paid', 'gateway', 'paid',
      'self_pickup', ${GROSS}, ${GROSS}, now())
    RETURNING id
  `) as { id: string }[];
  await admin`
    INSERT INTO awcms_commerce_payment_gateway_sessions
      (tenant_id, order_id, provider, provider_ref, redirect_url, status, expires_at)
    VALUES (${tenantId}, ${order!.id}, 'midtrans', ${ref},
      'https://pay.example.test/x', 'paid', now())
  `;
  await admin`
    INSERT INTO awcms_commerce_payment_allocations
      (tenant_id, order_id, kind, tender_type, amount, status, provider,
       provider_reference, source, source_key, actor_kind, settled_at)
    VALUES (${tenantId}, ${order!.id}, 'payment', 'gateway', ${GROSS}, 'succeeded',
      'midtrans', ${ref}, 'gateway_webhook', ${`gateway:midtrans:${ref}`}, 'system', now())
  `;
  await admin`
    INSERT INTO awcms_commerce_payment_events
      (tenant_id, provider, event_key, provider_ref, order_id, payload, outcome)
    VALUES (${tenantId}, 'midtrans', ${`${ref}:200`}, ${ref}, ${order!.id}, '{}', 'applied')
  `;
  return { id: order!.id, ref };
}

async function notify(
  endpointToken: string,
  ref: string,
  fields: Record<string, unknown>
): Promise<string> {
  const statusCode = String(fields.status_code ?? "200");
  const answer = await invoke<Envelope<{ outcome: string }>>(webhook, {
    method: "POST",
    path: `/api/v1/commerce/webhooks/midtrans/${endpointToken}`,
    params: { provider: "midtrans", endpointToken },
    headers: { "content-type": "application/json" },
    body: {
      order_id: ref,
      status_code: statusCode,
      gross_amount: GROSS,
      signature_key: createHash("sha512")
        .update(`${ref}${statusCode}${GROSS}${SERVER_KEY}`)
        .digest("hex"),
      ...fields
    }
  });
  expect(answer.status).toBe(200);
  return answer.body.data.outcome;
}

const FULL = { transaction_status: "refund", refund_amount: GROSS };

function headers(who: Who): Record<string, string> {
  return {
    "content-type": "application/json",
    "x-awcms-tenant-id": who.tenantId,
    authorization: `Bearer ${who.token}`
  };
}

const list = (who: Who, query = "") =>
  invoke<Envelope<{ items: { id: string; openMoneyBackNotices: number }[] }>>(
    listOrders,
    {
      path: `/api/v1/commerce/orders${query}`,
      headers: headers(who)
    }
  );

const detail = (who: Who, orderId: string) =>
  invoke<Envelope<{ moneyBackNotices: Notice[] }>>(readOrder, {
    path: `/api/v1/commerce/orders/${orderId}`,
    params: { id: orderId },
    headers: headers(who)
  });

const review = (
  who: Who,
  orderId: string,
  noticeId: string,
  body: Record<string, unknown> = { note: "Refund recorded as a return." }
) =>
  invoke<Envelope<Notice>>(reviewNotice, {
    method: "POST",
    path: `/api/v1/commerce/orders/${orderId}/money-back-notices/${noticeId}/review`,
    params: { id: orderId, noticeId },
    headers: headers(who),
    body
  });

/** The admin's "check status". */
const check = (who: Who, orderId: string, key: string) =>
  invoke<Envelope<Record<string, unknown>>>(checkPayment, {
    method: "POST",
    path: `/api/v1/commerce/orders/${orderId}/payment-gateway/reconcile`,
    params: { id: orderId },
    headers: { ...headers(who), "idempotency-key": key }
  });

const suite = integrationEnabled ? describe : describe.skip;
let handlerReady = false;

/** What the provider answers when it is asked; `null` is an outage. */
let providerAnswer: Record<string, unknown> | null = null;
let provider: ReturnType<typeof Bun.serve>;

const GATEWAY_ENV = {
  ...LOCAL_PROVIDER_ENV,
  COMMERCE_PAYMENT_GATEWAY: "midtrans",
  COMMERCE_MIDTRANS_SERVER_KEY: SERVER_KEY
};
const envBefore = new Map<string, string | undefined>();

suite("money back notices through the routes (Issue #712)", () => {
  let owner: Awaited<ReturnType<typeof bootstrapOwner>>;
  let endpointToken: string;

  beforeAll(async () => {
    provider = Bun.serve({
      port: 0,
      hostname: "127.0.0.1",
      fetch: () =>
        providerAnswer
          ? Response.json(providerAnswer)
          : new Response(null, { status: 500 })
    });
    for (const [name, value] of Object.entries({
      ...GATEWAY_ENV,
      COMMERCE_MIDTRANS_STATUS_BASE_URL: `http://127.0.0.1:${provider.port}`
    })) {
      envBefore.set(name, process.env[name]);
      process.env[name] = value;
    }
    handlerReady = await ensureHandlerDatabaseReady();
  });
  afterAll(async () => {
    for (const [name, value] of envBefore) {
      if (value === undefined) delete process.env[name];
      else process.env[name] = value;
    }
    provider.stop(true);
    await teardownHandlerDatabase();
  });
  beforeEach(async () => {
    resetRateLimitForTests();
    if (!handlerReady) return;
    await resetHandlerDatabase();
    owner = await bootstrapOwner();
    endpointToken = (
      await createWebhookEndpoint(
        getHandlerAdminSql(),
        owner.tenantId,
        owner.tenantUserId,
        "midtrans",
        null
      )
    ).token;
  });

  test("the notice of a refund is an event of its own, and the session says refunded", async () => {
    if (!handlerReady) return;
    const order = await seedPaidOrder(owner.tenantId, "MB-0001");

    expect(await notify(endpointToken, order.ref, FULL)).toBe("applied");
    expect(await notify(endpointToken, order.ref, FULL)).toBe("replay");

    const admin = getHandlerAdminSql();
    const events = (await admin`
      SELECT payload->>'transaction_status' AS status
      FROM awcms_commerce_payment_events
      WHERE order_id = ${order.id} AND event_key <> ${`${order.ref}:200`}
    `) as { status: string }[];
    expect(events).toEqual([{ status: "refund" }]);
    const sessions = (await admin`
      SELECT status FROM awcms_commerce_payment_gateway_sessions
      WHERE order_id = ${order.id}
    `) as { status: string }[];
    expect(sessions).toEqual([{ status: "refunded" }]);
  });

  test("the mark is in the list, in the waiting list and on the order, until somebody closes it", async () => {
    if (!handlerReady) return;
    const order = await seedPaidOrder(owner.tenantId, "MB-0001");
    const quiet = await seedPaidOrder(owner.tenantId, "MB-0002");
    await notify(endpointToken, order.ref, FULL);

    const marks = async (query?: string) =>
      Object.fromEntries(
        (await list(owner, query)).body.data.items.map((item) => [
          item.id,
          item.openMoneyBackNotices
        ])
      );
    expect(await marks()).toEqual({ [order.id]: 1, [quiet.id]: 0 });
    expect(await marks("?moneyBack=open")).toEqual({ [order.id]: 1 });
    for (const value of ["closed", ""]) {
      expect((await list(owner, `?moneyBack=${value}`)).status).toBe(400);
    }

    const [notice] = (await detail(owner, order.id)).body.data.moneyBackNotices;
    expect(notice).toEqual({
      id: expect.any(String),
      provider: "midtrans",
      providerRef: order.ref,
      kind: "refund",
      reportedTotal: GROSS,
      recordedHere: "0.00",
      reportedVia: "webhook",
      reportedAt: expect.any(String),
      reviewedAt: null,
      reviewNote: null
    });
    expect((await detail(owner, quiet.id)).body.data.moneyBackNotices).toEqual(
      []
    );

    const closed = await review(owner, order.id, notice!.id);
    expect(closed.status).toBe(200);
    expect(closed.body.data).toEqual({
      ...notice!,
      reviewedAt: expect.any(String),
      reviewNote: "Refund recorded as a return."
    });
    expect((await detail(owner, order.id)).body.data.moneyBackNotices).toEqual([
      closed.body.data
    ]);
    expect(await marks()).toEqual({ [order.id]: 0, [quiet.id]: 0 });
    expect(await marks("?moneyBack=open")).toEqual({});

    const again = await review(owner, order.id, notice!.id);
    expect(again.status).toBe(409);
    expect(again.body.error!.code).toBe("ALREADY_REVIEWED");
  });

  test("a payment canceled after it was recorded leaves a mark with both amounts", async () => {
    if (!handlerReady) return;
    const order = await seedPaidOrder(owner.tenantId, "MB-0001");

    const outcome = await notify(endpointToken, order.ref, {
      transaction_status: "cancel",
      status_code: "202",
      transaction_id: "t-1"
    });

    expect(outcome).toBe("applied");
    const { moneyBackNotices } = (await detail(owner, order.id)).body.data;
    expect(moneyBackNotices).toHaveLength(1);
    expect(moneyBackNotices[0]).toMatchObject({
      kind: "cancellation",
      reportedTotal: GROSS,
      recordedHere: "0.00",
      reviewedAt: null
    });
  });

  test("closing needs the permission, a reason and a mark of that order", async () => {
    if (!handlerReady) return;
    const order = await seedPaidOrder(owner.tenantId, "MB-0001");
    const other = await seedPaidOrder(owner.tenantId, "MB-0002");
    await notify(endpointToken, order.ref, FULL);
    const noticeId = (await detail(owner, order.id)).body.data
      .moneyBackNotices[0]!.id;

    const bare = await seedBareUser(owner.tenantId);
    expect((await review(bare, order.id, noticeId)).status).toBe(403);

    const refusedFields = async (body: Record<string, unknown>) => {
      const refused = await review(owner, order.id, noticeId, body);
      expect(refused.status).toBe(400);
      return refused.body.error!.details!.map((error) => error.field);
    };
    expect(await refusedFields({ note: "  " })).toEqual(["note"]);
    expect(await refusedFields({ note: "Done.", status: "canceled" })).toEqual([
      "status"
    ]);

    expect((await review(owner, other.id, noticeId)).status).toBe(404);
    expect((await review(owner, order.id, other.id)).status).toBe(404);
    expect((await review(owner, order.id, "not-an-id")).status).toBe(404);
    expect((await review(owner, "not-an-id", noticeId)).status).toBe(404);

    expect(
      (await detail(owner, order.id)).body.data.moneyBackNotices[0]!.reviewedAt
    ).toBeNull();
  });

  test("a notice is kept field by field, and a character that PostgreSQL refuses does not stop it (Issue #721)", async () => {
    if (!handlerReady) return;
    const order = await seedPaidOrder(owner.tenantId, "MB-0001");
    const notice = { ...FULL, custom_field1: "a\u0000b \ud83d" };

    expect(await notify(endpointToken, order.ref, notice)).toBe("applied");

    const kept = { said: "refund", note: "a\ufffdb \ufffd" };
    const admin = getHandlerAdminSql();
    const events = (await admin`
      SELECT payload->>'transaction_status' AS said, payload->>'custom_field1' AS note
      FROM awcms_commerce_payment_events
      WHERE order_id = ${order.id} AND event_key <> ${`${order.ref}:200`}
    `) as unknown[];
    expect(events).toEqual([kept]);
    const sessions = (await admin`
      SELECT raw_status->>'transaction_status' AS said, raw_status->>'custom_field1' AS note
      FROM awcms_commerce_payment_gateway_sessions
      WHERE order_id = ${order.id}
    `) as unknown[];
    expect(sessions).toEqual([kept]);

    // Rows from before hold the object as one JSON string. This way of reading,
    // from docs/skema-basis-data.md, finds the field in both forms.
    await admin`
      UPDATE awcms_commerce_payment_events
      SET payload = to_jsonb(${JSON.stringify({ transaction_status: "settlement" })}::text)
      WHERE order_id = ${order.id} AND event_key = ${`${order.ref}:200`}
    `;
    const both = (await admin`
      SELECT jsonb_typeof(payload) AS form,
             (payload #>> '{}')::jsonb->>'transaction_status' AS said
      FROM awcms_commerce_payment_events
      WHERE order_id = ${order.id}
      ORDER BY received_at
    `) as unknown[];
    expect(both).toEqual([
      { form: "string", said: "settlement" },
      { form: "object", said: "refund" }
    ]);
  });

  test("check status answers what the provider said, and says so when it said nothing", async () => {
    if (!handlerReady) return;
    const order = await seedPaidOrder(owner.tenantId, "MB-0001");
    providerAnswer = {
      ...FULL,
      order_id: order.ref,
      status_code: "200",
      gross_amount: GROSS
    };

    const asked = await check(owner, order.id, "attempt-0123456789abcdef");
    expect(asked.status).toBe(200);
    expect(asked.body.data).toEqual({
      status: "refunded",
      providerStatus: "refunded"
    });
    expect(
      (await detail(owner, order.id)).body.data.moneyBackNotices
    ).toHaveLength(1);
    const sessions = (await getHandlerAdminSql()`
      SELECT raw_status->>'refund_amount' AS refunded
      FROM awcms_commerce_payment_gateway_sessions
      WHERE order_id = ${order.id}
    `) as unknown[];
    expect(sessions).toEqual([{ refunded: GROSS }]);

    providerAnswer = null;
    const repeated = await check(owner, order.id, "attempt-0123456789abcdef");
    expect(repeated.body.data).toEqual(asked.body.data);
    const unanswered = await check(
      owner,
      order.id,
      "attempt-0123456789abcdef-B"
    );
    expect(unanswered.status).toBe(200);
    expect(unanswered.body.data).toEqual({
      status: "refunded",
      providerStatus: null
    });
  });
});
