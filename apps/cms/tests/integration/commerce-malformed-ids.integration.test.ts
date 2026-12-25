/**
 * An id that is no UUID is a mistake of the request, not a failure of the server (Issue #755). In the address it gets the answer of an id
 * that nobody has; in the query or in the body the answer names its field.
 *
 * PostgreSQL cannot read such a value as a `uuid` (`22P02`), so a route that hands it on throws: the caller gets the answer of a failure
 * on the server, and the operator an error in the log. Every operation of the store with an id is called here through its real handler,
 * once for each of its ids; the other ids of the request are well-formed and belong to nothing.
 * `tests/commerce-ids.test.ts` covers in the source of the routes what another refusal hides here (a provider that is not configured, a
 * file that does not exist), and names a field that the contract does not declare as an id.
 *
 * The list of operations and the bodies come from the contract (`tests/support/commerce-ids.ts`).
 */
import { afterAll, beforeAll, describe, expect, test } from "bun:test";

import { resetRateLimitForTests } from "../../src/lib/security/rate-limit";
import { DEFAULT_COMMERCE_FEATURES } from "../../src/modules/commerce/domain/commerce-features";
import {
  generateCustomerSessionToken,
  hashCustomerSessionToken
} from "../../src/modules/commerce/domain/customer-session-token";
import { PATCH as patchModuleSettings } from "../../src/pages/api/v1/tenant/modules/[moduleKey]/settings";
import {
  listStoreOperations,
  readRequestFixtures,
  routeFilePath,
  withIdInBody,
  type StoreOperation
} from "../support/commerce-ids";
import {
  UNKNOWN_ID,
  bootstrapOwner,
  headers,
  stepUp,
  type Principal
} from "./booking-route-fixtures";
import {
  ensureHandlerDatabaseReady,
  getHandlerAdminSql,
  integrationEnabled,
  invoke,
  resetHandlerDatabase,
  teardownHandlerDatabase
} from "./harness";

const MALFORMED = "not-a-uuid";
const SHOP_HOST = "shop.example.test";

/** The values of the parameters that are no ids. */
const OTHER_PARAMS: Record<string, string> = {
  action: "accept",
  orderCode: "ORDER-1"
};

/**
 * The generated body of these operations is refused before anybody looks at the id (an amount of "example", two dates in the wrong order),
 * so they get a small one that passes.
 */
const BODIES: Record<string, unknown> = {
  "PATCH affiliates/{id}": { status: "active" },
  "POST booking/reservations/{id}/cancel": { reasonCode: "guest_request" },
  "POST booking/reservations/{id}/reschedule": {
    startsAt: "2030-01-01T09:00:00Z",
    reasonCode: "guest_request"
  },
  "PATCH expenses/{id}": { description: "Contoh" },
  "PATCH flash-sales/{id}": { name: "Contoh" },
  "PATCH flash-sales/{id}/products/{productRowId}": { quota: 1 },
  "POST flash-sales/{id}/products": {
    productId: UNKNOWN_ID,
    salePrice: "1000.00",
    quota: 1
  },
  "PATCH loyalty/programs/{id}": { name: "Contoh" },
  "POST orders/{id}/payments": { tenderType: "cash", amount: "1000.00" },
  "POST orders/{id}/payments/{paymentId}/reversals": {
    amount: "1000.00",
    note: "Contoh"
  },
  "POST orders/{id}/returns": {
    kind: "return",
    lines: [
      {
        orderItemId: UNKNOWN_ID,
        quantity: 1,
        reason: "defective",
        disposition: "restock"
      }
    ]
  },
  "PATCH popups/{id}": { title: "Contoh" },
  "POST pos/booking/reservations/{id}/balance-payments": {
    registerId: UNKNOWN_ID,
    tenders: [{ tenderType: "cash", amount: "1000.00" }]
  },
  "POST pos/orders": {
    lines: [{ productId: UNKNOWN_ID, variantId: null, quantity: 1 }],
    payment: { method: "cash", amountTendered: "1000.00" }
  },
  "PATCH products/{id}": { name: "Contoh" },
  "PUT products/{id}/deposit-policy": { kind: "full" },
  "PATCH products/{id}/variants/{variantId}": { name: "Contoh" },
  "POST products/{id}/variants": { name: "Warna", value: "Hitam" },
  "POST quotations/{id}/versions": {
    lines: [{ productId: UNKNOWN_ID, quantity: 1 }]
  },
  "POST register-sessions/{id}/close": { counted: { cash: "0.00" } },
  "POST register-sessions/{id}/corrections": {
    reason: "Contoh",
    adjustments: [{ tenderType: "cash", adjustment: "1000.00" }]
  },
  "POST register-sessions/{id}/movements": {
    movementType: "cash_in",
    amount: "1000.00",
    note: "Contoh"
  },
  "POST returns/{id}/refunds": { refund: { destination: "original_tender" } },
  "PATCH segments/{id}": { baseVersion: 1, name: "Contoh" },
  "PATCH sliders/{id}": { title: "Contoh" },
  "POST stored-value/accounts/{id}/adjust": {
    amount: "1000.00",
    reason: "Contoh"
  },
  "POST stored-value/accounts/{id}/load": {
    amount: "1000.00",
    reason: "Contoh"
  },
  "PATCH storefront/account/addresses/{id}": {
    label: "Rumah",
    recipientName: "Pembeli",
    phone: "+6281300000001",
    provinceCode: "62",
    provinceName: "Kalimantan Tengah",
    cityCode: "62.01",
    cityName: "Kotawaringin Barat",
    districtCode: "62.01.02",
    districtName: "Arut Selatan",
    postalCode: "74111",
    street: "Jalan Contoh 1"
  },
  "POST storefront/orders": {
    idempotencyKey: crypto.randomUUID(),
    customer: { name: "Pembeli", phone: "+6281300000001" },
    lines: [{ productId: UNKNOWN_ID, variantId: null, quantity: 1 }],
    shipping: { method: "self_pickup" },
    payment: { method: "manual_qris" }
  },
  "PATCH vouchers/{id}": { name: "Contoh" }
};

/** A filter that counts only together with another one. */
const QUERIES: Record<string, string> = {
  "GET document-deliveries": "targetType=document&"
};

/** The one operation that names no field: it keeps what it can and leaves out what is no product, malformed or not. */
const WISHLIST_MERGE = "PUT /api/v1/commerce/storefront/account/wishlist";

const operations = listStoreOperations();
const requests = readRequestFixtures();
const isShopper = (operation: StoreOperation) =>
  operation.file.startsWith("storefront/");

type Refusal = {
  error?: { code?: string; message?: string; details?: unknown };
};

let owner: Principal;
let shopperToken: string;

/** The one id of the request that is no UUID. */
type Malformed = { path?: string; query?: string; body?: string };

/** What the operation answers; the ids that are not named in `malformed` are well-formed and belong to nothing. */
async function answer(
  operation: StoreOperation,
  malformed: Malformed = {}
): Promise<string> {
  const route = (await import(routeFilePath(operation.file))) as Record<
    string,
    Parameters<typeof invoke>[0]
  >;
  const params = Object.fromEntries(
    operation.params.map((name) => [
      name,
      name === malformed.path ? MALFORMED : (OTHER_PARAMS[name] ?? UNKNOWN_ID)
    ])
  );
  resetRateLimitForTests();
  if (!isShopper(operation)) await stepUp(owner);
  const caller = isShopper(operation)
    ? {
        "content-type": "application/json",
        origin: `https://${SHOP_HOST}`,
        authorization: `Bearer ${shopperToken}`
      }
    : headers(owner);
  const address = operation.name
    .split(" ")[1]!
    .replace(/\{(\w+)\}/g, (_, name: string) => params[name]!);
  const shortName = operation.name.replace("/api/v1/commerce/", "");
  const body = BODIES[shortName] ?? requests.get(operation.name);
  try {
    const result = await invoke<Refusal>(route[operation.method]!, {
      method: operation.method,
      path: malformed.query
        ? `${address}?${QUERIES[shortName] ?? ""}${malformed.query}=${MALFORMED}`
        : address,
      params,
      headers: { ...caller, "idempotency-key": crypto.randomUUID() },
      body: malformed.body
        ? withIdInBody(body, malformed.body, MALFORMED)
        : body,
      locals: { correlationId: crypto.randomUUID() }
    });
    const error = result.body?.error;
    return `${result.status} ${error?.code} ${error?.message ?? ""} ${JSON.stringify(error?.details ?? "")}`;
  } catch (error) {
    return `server error: ${(error as Error).message}`;
  }
}

/** `404`; or `400` with the id as the reason; or whatever an id that nobody has gets, such as the `204` of a repeated removal. */
async function isRefusalOfTheId(
  given: string,
  operation: StoreOperation
): Promise<boolean> {
  if (given.startsWith("404 ")) return true;
  if (given.startsWith("server error")) return false;
  return (
    /^400 VALIDATION_ERROR .*must be a valid uuid/i.test(given) ||
    given === (await answer(operation))
  );
}

async function findProblemsInAddresses(
  list: StoreOperation[]
): Promise<string[]> {
  const problems: string[] = [];
  for (const operation of list) {
    for (const id of operation.ids) {
      const given = await answer(operation, { path: id });
      if (!(await isRefusalOfTheId(given, operation))) {
        problems.push(`${operation.name} (${id}): ${given}`);
      }
    }
  }
  return problems;
}

/** Every id in a query or in a body has to be named by the refusal. */
async function findProblemsInFields(list: StoreOperation[]): Promise<string[]> {
  const problems: string[] = [];
  for (const operation of list) {
    const places: [string, Malformed][] = [
      ...operation.queryIds.map((query): [string, Malformed] => [
        query,
        { query }
      ]),
      ...operation.bodyIds.map((body): [string, Malformed] => [body, { body }])
    ];
    for (const [place, malformed] of places) {
      const given = await answer(operation, malformed);
      const field = place.split(".").at(-1)!.replace("[]", "");
      if (!given.startsWith("400 ") || !given.includes(field)) {
        problems.push(`${operation.name} (${place}): ${given}`);
      }
    }
  }
  return problems;
}

describe.skipIf(!integrationEnabled)("an id that is no UUID", () => {
  beforeAll(async () => {
    if (!(await ensureHandlerDatabaseReady())) {
      throw new Error("the handler database is not ready");
    }
    await resetHandlerDatabase();
    owner = await bootstrapOwner();
    const features = await invoke(patchModuleSettings, {
      method: "PATCH",
      path: "/api/v1/tenant/modules/commerce/settings",
      headers: headers(owner),
      params: { moduleKey: "commerce" },
      body: {
        features: Object.fromEntries(
          Object.keys(DEFAULT_COMMERCE_FEATURES).map((key) => [key, true])
        )
      }
    });
    expect(features.status).toBe(200);

    const admin = getHandlerAdminSql();
    await admin`
      INSERT INTO awcms_tenant_domains
        (tenant_id, hostname, normalized_hostname, status, verified_at)
      VALUES (${owner.tenantId}, ${SHOP_HOST}, ${SHOP_HOST}, 'active', now())
    `;
    const customer = (await admin`
      INSERT INTO awcms_commerce_customers (tenant_id, name, phone)
      VALUES (${owner.tenantId}, 'Pembeli', '+6281300000001')
      RETURNING id
    `) as { id: string }[];
    const account = (await admin`
      INSERT INTO awcms_commerce_customer_accounts
        (tenant_id, customer_id, email_normalized, status, email_verified_at, history_from)
      VALUES (${owner.tenantId}, ${customer[0]!.id}, 'pembeli@example.test', 'active', now(), now() - interval '1 day')
      RETURNING id
    `) as { id: string }[];
    shopperToken = generateCustomerSessionToken();
    await admin`
      INSERT INTO awcms_commerce_customer_sessions
        (tenant_id, account_id, token_hash, expires_at)
      VALUES (${owner.tenantId}, ${account[0]!.id}, ${hashCustomerSessionToken(shopperToken)}, now() + interval '1 day')
    `;
  }, 300_000);

  afterAll(teardownHandlerDatabase);

  const inAddress = operations.filter(({ ids }) => ids.length > 0);
  const inFields = operations.filter(
    ({ queryIds, bodyIds }) => queryIds.length + bodyIds.length > 0
  );

  test("staff: in the address, the answer is the one for an unknown id", async () => {
    const staff = inAddress.filter((operation) => !isShopper(operation));
    expect(staff.length).toBeGreaterThan(130);
    expect(await findProblemsInAddresses(staff)).toEqual([]);
  }, 300_000);

  test("a signed-in shopper: in the address, the answer is the one for an unknown id", async () => {
    const shopper = inAddress.filter(isShopper);
    expect(shopper.length).toBeGreaterThanOrEqual(8);
    expect(await findProblemsInAddresses(shopper)).toEqual([]);
  }, 300_000);

  test("staff: in the query or in the body, the refusal names the field", async () => {
    const staff = inFields.filter((operation) => !isShopper(operation));
    expect(staff.length).toBeGreaterThan(60);
    expect(await findProblemsInFields(staff)).toEqual([]);
  }, 300_000);

  test("a shopper: in the query or in the body, the refusal names the field", async () => {
    const shopper = inFields.filter(
      (operation) => isShopper(operation) && operation.name !== WISHLIST_MERGE
    );
    expect(shopper.length).toBeGreaterThan(5);
    expect(await findProblemsInFields(shopper)).toEqual([]);
  }, 300_000);

  test("a shopper: the merge of a wishlist leaves out an id that is no product", async () => {
    const merge = operations.find(({ name }) => name === WISHLIST_MERGE)!;
    expect(merge.bodyIds).toEqual(["productIds[]"]);
    expect(await answer(merge, { body: "productIds[]" })).toStartWith("200 ");
  });
});
