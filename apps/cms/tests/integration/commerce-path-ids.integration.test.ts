/**
 * An id in the address that is no UUID gets the answer of an id that nobody has (Issue #755).
 *
 * PostgreSQL cannot read such a value as a `uuid` (`22P02`), so a route that hands it on throws: the caller gets the answer of a failure
 * on the server, and the operator an error in the log, for a mistake in an address. Every operation of the store with an id in its
 * address is called here through its real handler, once for each of its ids; the other ids of the address are well-formed and belong to
 * nothing.
 * `tests/commerce-path-ids.test.ts` covers in the source what another refusal hides here (a provider that is not configured, a file that
 * does not exist).
 *
 * The list of operations and the bodies come from the contract (`tests/support/commerce-path-ids.ts`).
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
  listPathIdOperations,
  readRequestFixtures,
  routeFilePath,
  type PathIdOperation
} from "../support/commerce-path-ids";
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
  "PATCH vouchers/{id}": { name: "Contoh" }
};

const operations = listPathIdOperations();
const requests = readRequestFixtures();
const isShopper = (operation: PathIdOperation) =>
  operation.file.startsWith("storefront/");

type Refusal = {
  error?: { code?: string; message?: string; details?: unknown };
};

let owner: Principal;
let shopperToken: string;

/** What the operation answers when `malformed` is the one id that is no UUID; without it, all ids are well-formed and belong to nothing. */
async function answer(
  operation: PathIdOperation,
  malformed?: string
): Promise<string> {
  const route = (await import(routeFilePath(operation.file))) as Record<
    string,
    Parameters<typeof invoke>[0]
  >;
  const params = Object.fromEntries(
    operation.params.map((name) => [
      name,
      name === malformed ? MALFORMED : (OTHER_PARAMS[name] ?? UNKNOWN_ID)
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
  try {
    const result = await invoke<Refusal>(route[operation.method]!, {
      method: operation.method,
      path: operation.name
        .split(" ")[1]!
        .replace(/\{(\w+)\}/g, (_, name: string) => params[name]!),
      params,
      headers: { ...caller, "idempotency-key": crypto.randomUUID() },
      body:
        BODIES[operation.name.replace("/api/v1/commerce/", "")] ??
        requests.get(operation.name),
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
  operation: PathIdOperation
): Promise<boolean> {
  if (given.startsWith("404 ")) return true;
  if (given.startsWith("server error")) return false;
  return (
    /^400 VALIDATION_ERROR .*must be a valid uuid/i.test(given) ||
    given === (await answer(operation))
  );
}

async function findProblems(list: PathIdOperation[]): Promise<string[]> {
  const problems: string[] = [];
  for (const operation of list) {
    for (const id of operation.ids) {
      const given = await answer(operation, id);
      if (!(await isRefusalOfTheId(given, operation))) {
        problems.push(`${operation.name} (${id}): ${given}`);
      }
    }
  }
  return problems;
}

describe.skipIf(!integrationEnabled)(
  "an id in the address that is no UUID",
  () => {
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

    test("staff: the answer is the one for an unknown id", async () => {
      const staff = operations.filter((operation) => !isShopper(operation));
      expect(staff.length).toBeGreaterThan(130);
      expect(await findProblems(staff)).toEqual([]);
    }, 300_000);

    test("a signed-in shopper: the answer is the one for an unknown id", async () => {
      const shopper = operations.filter(isShopper);
      expect(shopper.length).toBeGreaterThanOrEqual(8);
      expect(await findProblems(shopper)).toEqual([]);
    }, 300_000);
  }
);
