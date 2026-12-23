/**
 * A staff erasure request that is sent again under the same `Idempotency-Key`
 * (issue #699), through the REAL route handler.
 *
 * A refused erasure is recorded as evidence under its key (ADR-0055), so the
 * repeat finds a record. It has to be told the refusal again: a `202` would tell
 * the operator that a request is waiting for the second person when none is.
 *
 * WORLD 2 of `harness.ts`: the migrated `DATABASE_URL` database and a real login.
 */
import {
  afterAll,
  beforeAll,
  beforeEach,
  describe,
  expect,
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
import {
  bootstrapOwner,
  headers,
  stepUp,
  type Envelope,
  type Principal
} from "./booking-route-fixtures";
import { resetRateLimitForTests } from "../../src/lib/security/rate-limit";
import { POST as requestErasure } from "../../src/pages/api/v1/commerce/customers/[id]/subject-erasure";

const suite = integrationEnabled ? describe : describe.skip;

suite("commerce: a staff erasure request sent again under its key", () => {
  let owner: Principal;
  let customerId = "";

  beforeAll(async () => {
    expect(await ensureHandlerDatabaseReady()).toBe(true);
  });
  afterAll(async () => {
    await teardownHandlerDatabase();
  });
  beforeEach(async () => {
    resetRateLimitForTests();
    await resetHandlerDatabase();
    owner = await bootstrapOwner();
    await stepUp(owner);
    const customers = (await getHandlerAdminSql()`
      INSERT INTO awcms_commerce_customers (tenant_id, name, phone)
      VALUES (${owner.tenantId}, 'Siti Shopper', '+6281200000001')
      RETURNING id
    `) as { id: string }[];
    customerId = customers[0]!.id;
  });

  const ask = async (key: string) => {
    const { status, body } = await invoke<
      Envelope<{ replayed: boolean; request: { id: string; status: string } }>
    >(requestErasure, {
      method: "POST",
      path: `/api/v1/commerce/customers/${customerId}/subject-erasure`,
      headers: headers(owner, { "idempotency-key": key }),
      params: { id: customerId },
      body: {}
    });
    return { status, code: body.error?.code ?? null, data: body.data ?? null };
  };

  const recorded = async (): Promise<string[]> =>
    (
      (await getHandlerAdminSql()`
        SELECT status FROM awcms_commerce_customer_subject_requests
        WHERE customer_id = ${customerId} ORDER BY created_at, id
      `) as { status: string }[]
    ).map((row) => row.status);

  test("a refusal is answered again, and a new key asks again", async () => {
    const admin = getHandlerAdminSql();
    await admin`
      INSERT INTO awcms_commerce_orders
        (tenant_id, order_code, customer_id, status, payment_method,
         shipping_method, subtotal, total)
      VALUES (${owner.tenantId}, 'ORD-OPEN', ${customerId}, 'paid',
              'manual_bank', 'self_pickup', 100000, 100000)
    `;
    const refusal = { status: 409, code: "ERASURE_REFUSED" };
    expect(await ask("erasure-request-1")).toMatchObject(refusal);
    expect(await ask("erasure-request-1")).toMatchObject(refusal);
    expect(await recorded()).toEqual(["refused"]);

    await admin`
      UPDATE awcms_commerce_orders SET status = 'completed', completed_at = now()
      WHERE customer_id = ${customerId}
    `;
    expect((await ask("erasure-request-2")).status).toBe(202);
    expect(await recorded()).toEqual(["refused", "pending_approval"]);
  });

  test("an accepted request is answered again and stays one request", async () => {
    const first = await ask("erasure-request-1");
    const second = await ask("erasure-request-1");

    expect(first).toMatchObject({ status: 202, data: { replayed: false } });
    expect(second).toMatchObject({ status: 202, data: { replayed: true } });
    expect(second.data!.request.id).toBe(first.data!.request.id);
    expect(await recorded()).toEqual(["pending_approval"]);
  });
});
